"use server";

import fs from "node:fs/promises";
import { revalidatePath } from "next/cache";
import { and, count, eq, inArray, isNull } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { cpfDigits, getCurrentUser, hashCpf, maskCpf } from "@/lib/auth";
import {
  activeStudents,
  allStreaks,
  gameHasAssignments,
  getGame,
  getOffDays,
  getReceiverOf,
  insertIntoCycle,
  messageCount,
  removeFromCycle,
  runDraw,
} from "@/lib/game";
import { buildDays, firstName, parseStudentList, prettyName } from "@/lib/rules";
import { sendPush } from "@/lib/push";
import { storagePath } from "@/lib/storage";
import { today } from "@/lib/time";

export type FormState = { error?: string; ok?: string } | null;

async function admin() {
  const u = await getCurrentUser();
  if (!u || u.role !== "admin") throw new Error("Acesso negado");
  return u;
}

function done(ok: string): FormState {
  revalidatePath("/", "layout");
  return { ok };
}

// ---------------- Alunos ----------------

export async function importStudents(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const { ok, errors } = parseStudentList(String(fd.get("lista") ?? ""));
  if (!ok.length) return { error: "Não encontrei nenhuma linha no formato NOME + CPF." };
  const game = await getGame();
  const drawn = await gameHasAssignments(game.id);
  let created = 0;
  let updated = 0;
  for (const s of ok) {
    const h = hashCpf(s.cpf);
    const [existing] = await db.select().from(schema.users).where(eq(schema.users.cpfHash, h)).limit(1);
    if (existing) {
      await db.update(schema.users).set({ name: s.name, cpfMasked: maskCpf(s.cpf) }).where(eq(schema.users.id, existing.id));
      updated++;
    } else {
      const [u] = await db
        .insert(schema.users)
        .values({ role: "student", name: s.name, nickname: firstName(s.name), cpfHash: h, cpfMasked: maskCpf(s.cpf) })
        .returning();
      if (drawn) await insertIntoCycle(game.id, u.id);
      created++;
    }
  }
  const warn = errors.length ? ` ${errors.length} linha(s) ignorada(s): ${errors.slice(0, 3).join(" | ")}` : "";
  return done(`${created} aluno(s) novo(s), ${updated} atualizado(s).${warn}`);
}

export async function updateStudent(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const id = String(fd.get("id"));
  const name = prettyName(String(fd.get("name") ?? ""));
  const nickname = String(fd.get("nickname") ?? "").trim().slice(0, 24) || null;
  if (name.length < 3) return { error: "Nome muito curto." };
  await db.update(schema.users).set({ name, nickname }).where(and(eq(schema.users.id, id), eq(schema.users.role, "student")));
  return done("Aluno atualizado.");
}

export async function setStudentActive(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const id = String(fd.get("id"));
  const active = fd.get("active") === "1";
  const game = await getGame();
  await db.update(schema.users).set({ active }).where(and(eq(schema.users.id, id), eq(schema.users.role, "student")));
  if (await gameHasAssignments(game.id)) {
    if (active) await insertIntoCycle(game.id, id);
    else await removeFromCycle(game.id, id);
  }
  if (!active) await db.delete(schema.sessions).where(eq(schema.sessions.userId, id));
  return done(active ? "Reativado e incluído de volta no sorteio." : "Desativado. Quem escrevia para essa pessoa agora escreve para o amigo que ela tinha tirado.");
}

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const id = String(fd.get("id"));
  await db.update(schema.users).set({ passwordHash: null }).where(and(eq(schema.users.id, id), eq(schema.users.role, "student")));
  await db.delete(schema.sessions).where(eq(schema.sessions.userId, id));
  return done("Senha voltou a ser o CPF.");
}

export async function checkCpf(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const cpf = cpfDigits(String(fd.get("cpf") ?? ""));
  if (cpf.length !== 11) return { error: "Digite os 11 números." };
  const [u] = await db.select().from(schema.users).where(eq(schema.users.cpfHash, hashCpf(cpf))).limit(1);
  return u ? { ok: `Esse CPF é de ${u.name}${u.active ? "" : " (desativado)"}.` } : { error: "Nenhum aluno com esse CPF." };
}

// ---------------- Brincadeira ----------------

export async function saveGameSettings(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const game = await getGame();
  const startDate = String(fd.get("startDate") ?? "");
  const endDate = String(fd.get("endDate") ?? "");
  const re = /^\d{4}-\d{2}-\d{2}$/;
  if (!re.test(startDate) || !re.test(endDate)) return { error: "Datas inválidas." };
  if (endDate < startDate) return { error: "O último dia precisa ser depois do primeiro." };
  const extraLimit = Math.max(0, Math.min(5, Number(fd.get("extraLimit") ?? 2) || 0));
  const reminderTimes = ["r1", "r2", "r3"]
    .map((k) => String(fd.get(k) ?? "").trim())
    .filter((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t));
  await db
    .update(schema.games)
    .set({
      name: String(fd.get("name") ?? game.name).trim().slice(0, 80) || game.name,
      startDate,
      endDate,
      extraLimit,
      settings: {
        reminderTimes,
        showInboxCount: fd.get("showInboxCount") === "on",
        showLeaderboard: fd.get("showLeaderboard") === "on",
        allowWeekend: fd.get("allowWeekend") === "on",
      },
    })
    .where(eq(schema.games.id, game.id));
  return done("Configurações salvas.");
}

export async function addDayOff(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const game = await getGame();
  const day = String(fd.get("day") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return { error: "Data inválida." };
  await db
    .insert(schema.daysOff)
    .values({ gameId: game.id, day, reason: String(fd.get("reason") ?? "").slice(0, 60) || null })
    .onConflictDoNothing();
  return done("Dia sem aula adicionado.");
}

export async function removeDayOff(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  await db.delete(schema.daysOff).where(eq(schema.daysOff.id, String(fd.get("id"))));
  return done("Dia removido.");
}

export async function addRestriction(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const game = await getGame();
  const a = String(fd.get("a") ?? "");
  const b = String(fd.get("b") ?? "");
  if (!a || !b || a === b) return { error: "Escolha duas pessoas diferentes." };
  await db.insert(schema.drawRestrictions).values({ gameId: game.id, aId: a, bId: b });
  return done("Restrição adicionada. Refaça o sorteio para valer.");
}

export async function removeRestriction(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  await db.delete(schema.drawRestrictions).where(eq(schema.drawRestrictions.id, String(fd.get("id"))));
  return done("Restrição removida.");
}

export async function doDraw(): Promise<FormState> {
  await admin();
  const game = await getGame();
  if (game.status === "revealed") return { error: "A brincadeira já foi revelada." };
  if (game.status === "active" && (await messageCount(game.id)) > 0) {
    return { error: "Já existem cartinhas escritas. Não dá para refazer o sorteio agora (use desativar/reativar aluno para ajustes)." };
  }
  const r = await runDraw(game);
  if (!r.ok) return { error: r.error };
  return done("Sorteio feito! Ninguém tirou a si mesmo e não há pares mútuos.");
}

export async function startGame(): Promise<FormState> {
  await admin();
  const game = await getGame();
  if (game.status !== "setup") return { error: "A brincadeira já começou." };
  if (!(await gameHasAssignments(game.id))) return { error: "Faça o sorteio antes de iniciar." };
  await db.update(schema.games).set({ status: "active", startedAt: new Date() }).where(eq(schema.games.id, game.id));
  const students = await activeStudents();
  await sendPush(
    students.map((s) => s.id),
    () => ({ title: "O sorteio aconteceu! 🎁", body: "Abra o app para descobrir quem é o seu amigo do afeto.", url: "/sorteio" }),
  );
  return done("Brincadeira iniciada! Os alunos já podem ver quem tiraram.");
}

export async function revealGame(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  if (String(fd.get("confirm") ?? "").trim().toUpperCase() !== "REVELAR") return { error: "Digite REVELAR para confirmar." };
  const game = await getGame();
  if (game.status !== "active") return { error: "A brincadeira precisa estar em andamento." };
  await db.update(schema.games).set({ status: "revealed", revealedAt: new Date() }).where(eq(schema.games.id, game.id));
  const students = await activeStudents();
  await sendPush(
    students.map((s) => s.id),
    () => ({ title: "CHEGOU O DIA DA REVELAÇÃO! 🎉", body: "Suas cartinhas foram liberadas. Descubra quem era seu amigo do afeto!", url: "/revelacao" }),
  );
  return done("Revelado! Os alunos já podem abrir as cartinhas.");
}

export async function unrevealGame(): Promise<FormState> {
  await admin();
  const game = await getGame();
  if (game.status !== "revealed") return { error: "A brincadeira não está revelada." };
  await db.update(schema.games).set({ status: "active", revealedAt: null }).where(eq(schema.games.id, game.id));
  return done("Revelação desfeita. As cartinhas voltaram a ficar lacradas.");
}

export async function wipeMessages(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  if (String(fd.get("confirm") ?? "").trim().toUpperCase() !== "APAGAR") return { error: "Digite APAGAR para confirmar." };
  const game = await getGame();
  const msgs = await db.select({ id: schema.messages.id }).from(schema.messages).where(eq(schema.messages.gameId, game.id));
  const atts = msgs.length
    ? await db.select().from(schema.attachments).where(inArray(schema.attachments.messageId, msgs.map((m) => m.id)))
    : [];
  const orphans = await db.select().from(schema.attachments).where(isNull(schema.attachments.messageId));
  for (const a of [...atts, ...orphans]) {
    await fs.rm(storagePath(a.path), { force: true }).catch(() => {});
    if (a.thumbPath) await fs.rm(storagePath(a.thumbPath), { force: true }).catch(() => {});
  }
  if (orphans.length) await db.delete(schema.attachments).where(inArray(schema.attachments.id, orphans.map((o) => o.id)));
  await db.delete(schema.messages).where(eq(schema.messages.gameId, game.id));
  return done(`Apaguei ${msgs.length} cartinha(s) e ${atts.length + orphans.length} anexo(s).`);
}

// ---------------- Papel ----------------

export async function registerPaper(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const game = await getGame();
  if (game.status !== "active") return { error: "A brincadeira precisa estar em andamento." };
  const studentId = String(fd.get("studentId") ?? "");
  const day = String(fd.get("day") ?? "");
  const note = String(fd.get("note") ?? "").trim().slice(0, 1000);
  const attachmentId = String(fd.get("attachmentId") ?? "") || null;
  const days = buildDays(game, await getOffDays(game.id), today());
  const d = days.find((x) => x.day === day);
  if (!d || d.future) return { error: "Escolha um dia da brincadeira que já chegou." };
  const receiver = await getReceiverOf(game.id, studentId);
  if (!receiver) return { error: "Esse aluno não está no sorteio." };
  try {
    await db.transaction(async (tx) => {
      const [m] = await tx
        .insert(schema.messages)
        .values({
          gameId: game.id,
          kind: "daily",
          senderId: studentId,
          recipientId: receiver.id,
          day,
          body: note || "Cartinha escrita à mão e entregue no papel 💌",
          paper: "kraft",
          channel: "paper",
          late: false,
        })
        .returning({ id: schema.messages.id });
      if (attachmentId) {
        await tx
          .update(schema.attachments)
          .set({ messageId: m.id })
          .where(and(eq(schema.attachments.id, attachmentId), isNull(schema.attachments.messageId)));
      }
    });
  } catch (e) {
    if (String(e).includes("messages_daily_uq")) return { error: "Esse aluno já tem cartinha nesse dia." };
    throw e;
  }
  return done("Cartinha de papel registrada ✅");
}

export async function removePaper(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const id = String(fd.get("id"));
  await db.delete(schema.messages).where(and(eq(schema.messages.id, id), eq(schema.messages.channel, "paper")));
  return done("Registro de papel removido.");
}

// ---------------- Moderação ----------------

export async function setHidden(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const id = String(fd.get("id"));
  const hidden = fd.get("hidden") === "1";
  await db.update(schema.messages).set({ hidden }).where(eq(schema.messages.id, id));
  return done(hidden ? "Cartinha escondida (não aparece na revelação)." : "Cartinha visível de novo.");
}

// ---------------- Avisos ----------------

async function pendingToday(): Promise<string[]> {
  const game = await getGame();
  const [students, streaks] = await Promise.all([activeStudents(), allStreaks(game)]);
  const t = today();
  return students.filter((s) => !streaks.get(s.id)?.byDay.has(t)).map((s) => s.id);
}

export async function sendBroadcast(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const title = String(fd.get("title") ?? "").trim().slice(0, 80);
  const body = String(fd.get("body") ?? "").trim().slice(0, 200);
  const target = String(fd.get("target") ?? "todos");
  if (!title || !body) return { error: "Preencha título e mensagem." };
  const ids = target === "pendentes" ? await pendingToday() : (await activeStudents()).map((s) => s.id);
  const n = await sendPush(ids, () => ({ title, body, url: "/inicio", tag: "aviso" }));
  return done(`Aviso enviado para ${n} de ${ids.length} aluno(s) (os outros não ativaram as notificações).`);
}

export async function nudge(_: FormState, fd: FormData): Promise<FormState> {
  await admin();
  const id = String(fd.get("id") ?? "");
  const ids = id === "todos" ? await pendingToday() : [id];
  const n = await sendPush(ids, () => ({ title: "Psiu! 👀", body: "Sua cartinha de hoje ainda tá em branco. Bora escrever?", url: "/inicio", tag: "cutucada" }));
  if (!n) return { error: id === "todos" ? "Ninguém pendente com notificação ativa." : "Esse aluno não ativou as notificações." };
  return { ok: id === "todos" ? `Cutucada enviada para ${n} aluno(s).` : "Cutucada enviada!" };
}

export async function getCounts() {
  await admin();
  const game = await getGame();
  const [m] = await db.select({ n: count() }).from(schema.messages).where(eq(schema.messages.gameId, game.id));
  return m?.n ?? 0;
}
