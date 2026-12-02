import { randomInt } from "node:crypto";
import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "./db";
import type { Game, User } from "./db/schema";
import {
  buildDays,
  canWriteDay,
  computeStreak,
  dayState,
  drawCycle,
  openDays,
  type DayInfo,
  type DayState,
  type MsgLite,
  type StreakInfo,
} from "./rules";
import { addDays, localParts, nextMonday, today } from "./time";
import { ACHIEVEMENTS, type Stats } from "./content";

export async function getGame(): Promise<Game> {
  const rows = await db.select().from(schema.games).orderBy(desc(schema.games.createdAt)).limit(1);
  if (rows[0]) return rows[0];
  const start = nextMonday(today());
  const [g] = await db
    .insert(schema.games)
    .values({ name: "Amigo do Afeto", startDate: start, endDate: addDays(start, 3) })
    .returning();
  return g;
}

export async function getOffDays(gameId: string): Promise<Set<string>> {
  const rows = await db.select({ day: schema.daysOff.day }).from(schema.daysOff).where(eq(schema.daysOff.gameId, gameId));
  return new Set(rows.map((r) => r.day));
}

export async function activeStudents(): Promise<User[]> {
  return db
    .select()
    .from(schema.users)
    .where(and(eq(schema.users.role, "student"), eq(schema.users.active, true)))
    .orderBy(asc(schema.users.name));
}

export async function getReceiverOf(gameId: string, userId: string): Promise<User | null> {
  const rows = await db
    .select({ u: schema.users })
    .from(schema.assignments)
    .innerJoin(schema.users, eq(schema.assignments.receiverId, schema.users.id))
    .where(and(eq(schema.assignments.gameId, gameId), eq(schema.assignments.giverId, userId)))
    .limit(1);
  return rows[0]?.u ?? null;
}

export async function getGiverOf(gameId: string, userId: string): Promise<User | null> {
  const rows = await db
    .select({ u: schema.users })
    .from(schema.assignments)
    .innerJoin(schema.users, eq(schema.assignments.giverId, schema.users.id))
    .where(and(eq(schema.assignments.gameId, gameId), eq(schema.assignments.receiverId, userId)))
    .limit(1);
  return rows[0]?.u ?? null;
}

type DailyRow = { id: string; senderId: string; day: string | null; channel: "site" | "paper"; createdAt: Date };

async function dailyRows(gameId: string, senderId?: string): Promise<DailyRow[]> {
  return db
    .select({
      id: schema.messages.id,
      senderId: schema.messages.senderId,
      day: schema.messages.day,
      channel: schema.messages.channel,
      createdAt: schema.messages.createdAt,
    })
    .from(schema.messages)
    .where(
      and(
        eq(schema.messages.gameId, gameId),
        eq(schema.messages.kind, "daily"),
        senderId ? eq(schema.messages.senderId, senderId) : undefined,
      ),
    );
}

function byDayMap(rows: DailyRow[]): Map<string, MsgLite> {
  const m = new Map<string, MsgLite>();
  for (const r of rows) if (r.day) m.set(r.day, { day: r.day, channel: r.channel, createdAt: r.createdAt });
  return m;
}

export type Phase = "setup" | "before" | "open" | "after" | "revealed";

export function phaseOf(game: Game, todayStr: string): Phase {
  if (game.status === "setup") return "setup";
  if (game.status === "revealed") return "revealed";
  if (todayStr < game.startDate) return "before";
  if (todayStr > game.endDate) return "after";
  return "open";
}

export type TrailDay = DayInfo & { state: DayState; canWrite: boolean };

export type StudentState = {
  game: Game;
  todayStr: string;
  phase: Phase;
  trail: TrailDay[];
  streak: StreakInfo;
  open: string[];
  receiver: User | null;
  extrasUsed: number;
  extrasLeft: number;
  sentCount: number;
  receivedCount: number;
  classToday: { done: number; total: number } | null;
  todayDone: boolean;
  todayRequired: boolean;
};

export async function loadStudentState(user: User): Promise<StudentState> {
  const game = await getGame();
  const todayStr = today();
  const [off, rows, receiver, extrasRow, receivedRow] = await Promise.all([
    getOffDays(game.id),
    dailyRows(game.id, user.id),
    game.status === "setup" ? Promise.resolve(null) : getReceiverOf(game.id, user.id),
    db
      .select({ n: count() })
      .from(schema.messages)
      .where(and(eq(schema.messages.gameId, game.id), eq(schema.messages.senderId, user.id), eq(schema.messages.kind, "extra"))),
    db
      .select({ n: count() })
      .from(schema.messages)
      .where(and(eq(schema.messages.gameId, game.id), eq(schema.messages.recipientId, user.id), eq(schema.messages.hidden, false))),
  ]);
  const days = buildDays(game, off, todayStr);
  const by = byDayMap(rows);
  const trail = days.map((d) => ({ ...d, state: dayState(d, by.get(d.day)), canWrite: canWriteDay(game, d, by.has(d.day)) && !!receiver }));
  const extrasUsed = extrasRow[0]?.n ?? 0;
  const t = days.find((d) => d.day === todayStr);
  const phase = phaseOf(game, todayStr);
  return {
    game,
    todayStr,
    phase,
    trail,
    streak: computeStreak(days, by, todayStr),
    open: openDays(days, by, todayStr),
    receiver,
    extrasUsed,
    extrasLeft: Math.max(0, game.extraLimit - extrasUsed),
    sentCount: rows.length + extrasUsed,
    receivedCount: receivedRow[0]?.n ?? 0,
    classToday: t?.required && phase === "open" ? await classProgress(game.id, todayStr) : null,
    todayDone: by.has(todayStr),
    todayRequired: !!t?.required,
  };
}

export async function classProgress(gameId: string, day: string) {
  const [total] = await db
    .select({ n: count() })
    .from(schema.users)
    .where(and(eq(schema.users.role, "student"), eq(schema.users.active, true)));
  const [done] = await db
    .select({ n: sql<number>`count(distinct ${schema.messages.senderId})::int` })
    .from(schema.messages)
    .innerJoin(schema.users, eq(schema.messages.senderId, schema.users.id))
    .where(
      and(
        eq(schema.messages.gameId, gameId),
        eq(schema.messages.kind, "daily"),
        eq(schema.messages.day, day),
        eq(schema.users.active, true),
      ),
    );
  return { done: done?.n ?? 0, total: total?.n ?? 0 };
}

/** Ofensiva de todos os alunos de uma vez (painel, ranking e lembretes). */
export async function allStreaks(game: Game): Promise<Map<string, StreakInfo & { byDay: Map<string, MsgLite> }>> {
  const todayStr = today();
  const [off, rows, students] = await Promise.all([getOffDays(game.id), dailyRows(game.id), activeStudents()]);
  const days = buildDays(game, off, todayStr);
  const grouped = new Map<string, DailyRow[]>();
  for (const r of rows) grouped.set(r.senderId, [...(grouped.get(r.senderId) ?? []), r]);
  const out = new Map<string, StreakInfo & { byDay: Map<string, MsgLite> }>();
  for (const s of students) {
    const by = byDayMap(grouped.get(s.id) ?? []);
    out.set(s.id, { ...computeStreak(days, by, todayStr), byDay: by });
  }
  return out;
}

export async function leaderboard(game: Game, limit = 5) {
  const [streaks, students] = await Promise.all([allStreaks(game), activeStudents()]);
  return students
    .map((s) => ({ user: s, streak: streaks.get(s.id)?.streak ?? 0 }))
    .filter((x) => x.streak > 0)
    .sort((a, b) => b.streak - a.streak || a.user.name.localeCompare(b.user.name))
    .slice(0, limit);
}

export async function hasPush(userId: string): Promise<boolean> {
  const [r] = await db.select({ n: count() }).from(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.userId, userId));
  return (r?.n ?? 0) > 0;
}

export async function achievementsFor(user: User, state: StudentState) {
  const sent = await db
    .select({ id: schema.messages.id, gift: schema.messages.gift, createdAt: schema.messages.createdAt, day: schema.messages.day })
    .from(schema.messages)
    .where(and(eq(schema.messages.gameId, state.game.id), eq(schema.messages.senderId, user.id), eq(schema.messages.channel, "site")));
  const kinds = sent.length
    ? await db
        .selectDistinct({ kind: schema.attachments.kind })
        .from(schema.attachments)
        .where(inArray(schema.attachments.messageId, sent.map((s) => s.id)))
    : [];
  const k = new Set(kinds.map((x) => x.kind));
  const required = state.trail.filter((d) => d.required && d.day < state.todayStr);
  const weekendDays = new Set(state.trail.filter((d) => !d.required).map((d) => d.day));
  const stats: Stats = {
    sent: state.sentCount,
    extras: state.extrasUsed,
    bestStreak: state.streak.best,
    photo: k.has("image"),
    video: k.has("video"),
    audio: k.has("audio"),
    doodle: k.has("doodle"),
    gift: sent.some((s) => !!s.gift),
    early: sent.some((s) => localParts(s.createdAt).hour < 8),
    weekend: sent.some((s) => !!s.day && weekendDays.has(s.day)),
    complete: required.length >= 2 && state.open.length === 0,
    connected: await hasPush(user.id),
  };
  return ACHIEVEMENTS.map((a) => ({ code: a.code, emoji: a.emoji, title: a.title, desc: a.desc, earned: a.test(stats) }));
}

// ---------- Sorteio ----------

export async function runDraw(game: Game): Promise<{ ok: true } | { ok: false; error: string }> {
  const students = await activeStudents();
  if (students.length < 3) return { ok: false, error: "É preciso ter pelo menos 3 alunos ativos." };
  const restr = await db.select().from(schema.drawRestrictions).where(eq(schema.drawRestrictions.gameId, game.id));
  const pairs = drawCycle(
    students.map((s) => s.id),
    restr.map((r) => [r.aId, r.bId] as [string, string]),
    (n) => randomInt(n),
  );
  if (!pairs) return { ok: false, error: "Não consegui sortear respeitando as restrições. Tente remover alguma." };
  await db.transaction(async (tx) => {
    await tx.delete(schema.assignments).where(eq(schema.assignments.gameId, game.id));
    await tx.insert(schema.assignments).values(pairs.map((p) => ({ ...p, gameId: game.id })));
    await tx.update(schema.games).set({ drawnAt: new Date() }).where(eq(schema.games.id, game.id));
    await tx.update(schema.users).set({ drawSeenAt: null }).where(eq(schema.users.role, "student"));
  });
  return { ok: true };
}

/** Aluno saiu: quem escrevia para ele passa a escrever para quem ele escrevia. */
export async function removeFromCycle(gameId: string, userId: string) {
  await db.transaction(async (tx) => {
    const [out] = await tx
      .select()
      .from(schema.assignments)
      .where(and(eq(schema.assignments.gameId, gameId), eq(schema.assignments.giverId, userId)));
    const [inn] = await tx
      .select()
      .from(schema.assignments)
      .where(and(eq(schema.assignments.gameId, gameId), eq(schema.assignments.receiverId, userId)));
    if (!out || !inn) return;
    await tx.delete(schema.assignments).where(eq(schema.assignments.id, out.id));
    await tx.delete(schema.assignments).where(eq(schema.assignments.id, inn.id));
    if (inn.giverId !== out.receiverId) {
      await tx.insert(schema.assignments).values({ gameId, giverId: inn.giverId, receiverId: out.receiverId });
    }
  });
}

/** Aluno novo depois do sorteio: entra entre dois colegas aleatórios do ciclo. */
export async function insertIntoCycle(gameId: string, userId: string) {
  await db.transaction(async (tx) => {
    const existing = await tx.select().from(schema.assignments).where(eq(schema.assignments.gameId, gameId));
    if (existing.some((a) => a.giverId === userId) || existing.length < 2) return;
    const pick = existing[randomInt(existing.length)];
    await tx.delete(schema.assignments).where(eq(schema.assignments.id, pick.id));
    await tx.insert(schema.assignments).values([
      { gameId, giverId: pick.giverId, receiverId: userId },
      { gameId, giverId: userId, receiverId: pick.receiverId },
    ]);
  });
}

export async function gameHasAssignments(gameId: string) {
  const [r] = await db.select({ n: count() }).from(schema.assignments).where(eq(schema.assignments.gameId, gameId));
  return (r?.n ?? 0) > 0;
}

export async function messageCount(gameId: string) {
  const [r] = await db.select({ n: count() }).from(schema.messages).where(eq(schema.messages.gameId, gameId));
  return r?.n ?? 0;
}

