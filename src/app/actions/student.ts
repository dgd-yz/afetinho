"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { AVATARS, AVATAR_COLORS, GIFTS, PAPERS, REACTIONS, SEALS, STICKERS } from "@/lib/content";
import { getGame, getOffDays, getReceiverOf, loadStudentState } from "@/lib/game";
import { moderate } from "@/lib/moderation";
import { buildDays, canWriteDay } from "@/lib/rules";
import { today } from "@/lib/time";

async function student() {
  const u = await getCurrentUser();
  if (!u || u.role !== "student") throw new Error("Faça login de novo.");
  return u;
}

const Profile = z.object({
  avatar: z.string().refine((a) => AVATARS.includes(a)),
  color: z.string().refine((c) => AVATAR_COLORS.includes(c)),
  nickname: z.string().trim().max(24).optional(),
});

export async function saveProfile(input: z.input<typeof Profile>) {
  const u = await student();
  const p = Profile.safeParse(input);
  if (!p.success) return { error: "Escolha um avatar e uma cor da lista." };
  const nick = p.data.nickname?.replace(/\s+/g, " ").trim() || null;
  if (nick && moderate(nick).blocked) return { error: "Escolha outro apelido 😉" };
  await db.update(schema.users).set({ avatar: p.data.avatar, color: p.data.color, nickname: nick }).where(eq(schema.users.id, u.id));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function finishOnboarding() {
  const u = await student();
  await db.update(schema.users).set({ onboardedAt: new Date() }).where(eq(schema.users.id, u.id));
  return { ok: true };
}

export async function markDrawSeen() {
  const u = await student();
  await db.update(schema.users).set({ drawSeenAt: new Date() }).where(eq(schema.users.id, u.id));
  return { ok: true };
}

const Letter = z.object({
  kind: z.enum(["daily", "extra"]),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  recipientId: z.uuid().optional(),
  body: z.string().max(1000),
  paper: z.string(),
  stickers: z.array(z.string()).max(3),
  gift: z.string().nullable(),
  seal: z.string().nullable(),
  attachmentIds: z.array(z.uuid()).max(6),
});

export type SendResult =
  | { ok: true; streak: number; atRiskBefore: boolean; kind: "daily" | "extra" }
  | { ok: false; error: string };

export async function sendLetter(input: z.input<typeof Letter>): Promise<SendResult> {
  const u = await student();
  const parsed = Letter.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Algo deu errado com a cartinha. Recarregue a página." };
  const L = parsed.data;
  const body = L.body.replace(/\r\n/g, "\n").trim();
  if (body.length < 10) return { ok: false, error: "Escreva pelo menos uma frase (10 letras) 😉" };
  if (!PAPERS.some((p) => p.id === L.paper)) return { ok: false, error: "Papel de carta inválido." };
  if (L.stickers.some((s) => !STICKERS.some((x) => x.id === s))) return { ok: false, error: "Figurinha inválida." };
  if (L.gift && !GIFTS.some((g) => g.id === L.gift)) return { ok: false, error: "Presentinho inválido." };
  if (L.seal && !SEALS.includes(L.seal)) return { ok: false, error: "Selo inválido." };
  const mod = moderate(body);
  if (mod.blocked) {
    return { ok: false, error: "Opa! Tem palavra pesada aí. Bora manter o clima de afeto? Reescreve com carinho 💛" };
  }

  const game = await getGame();
  if (game.status !== "active") return { ok: false, error: "A brincadeira não está aberta para cartinhas agora." };
  const todayStr = today();
  if (todayStr < game.startDate) return { ok: false, error: "A brincadeira ainda não começou. Segura a ansiedade! 😄" };

  let recipientId: string;
  let day: string | null = null;
  if (L.kind === "daily") {
    if (!L.day) return { ok: false, error: "Dia inválido." };
    const receiver = await getReceiverOf(game.id, u.id);
    if (!receiver) return { ok: false, error: "Você ainda não tem um amigo do afeto sorteado." };
    const days = buildDays(game, await getOffDays(game.id), todayStr);
    const d = days.find((x) => x.day === L.day);
    const [exists] = await db
      .select({ n: count() })
      .from(schema.messages)
      .where(and(eq(schema.messages.gameId, game.id), eq(schema.messages.senderId, u.id), eq(schema.messages.day, L.day)));
    if (!canWriteDay(game, d, (exists?.n ?? 0) > 0)) {
      return { ok: false, error: (exists?.n ?? 0) > 0 ? "Você já lacrou a cartinha desse dia ✅" : "Esse dia não está aberto para cartinhas." };
    }
    recipientId = receiver.id;
    day = L.day;
  } else {
    if (!L.recipientId || L.recipientId === u.id) return { ok: false, error: "Escolha um colega da turma." };
    const [rec] = await db
      .select()
      .from(schema.users)
      .where(and(eq(schema.users.id, L.recipientId), eq(schema.users.role, "student"), eq(schema.users.active, true)));
    if (!rec) return { ok: false, error: "Colega não encontrado." };
    const [used] = await db
      .select({ n: count() })
      .from(schema.messages)
      .where(and(eq(schema.messages.gameId, game.id), eq(schema.messages.senderId, u.id), eq(schema.messages.kind, "extra")));
    if ((used?.n ?? 0) >= game.extraLimit) return { ok: false, error: "Você já usou todas as suas Cartinhas Coringa." };
    recipientId = rec.id;
  }

  // anexos: precisam ser seus e ainda não usados
  let atts: (typeof schema.attachments.$inferSelect)[] = [];
  if (L.attachmentIds.length) {
    atts = await db
      .select()
      .from(schema.attachments)
      .where(and(inArray(schema.attachments.id, L.attachmentIds), eq(schema.attachments.ownerId, u.id), isNull(schema.attachments.messageId)));
    if (atts.length !== L.attachmentIds.length) return { ok: false, error: "Algum anexo sumiu. Remova e anexe de novo." };
    const by = (k: string) => atts.filter((a) => a.kind === k).length;
    if (by("image") > 3 || by("video") > 1 || by("audio") > 1 || by("doodle") > 1) {
      return { ok: false, error: "Limite: até 3 fotos, 1 vídeo, 1 áudio e 1 rabisco por cartinha." };
    }
  }

  const before = await loadStudentState(u);
  try {
    await db.transaction(async (tx) => {
      const [msg] = await tx
        .insert(schema.messages)
        .values({
          gameId: game.id,
          kind: L.kind,
          senderId: u.id,
          recipientId,
          day,
          body,
          paper: L.paper,
          stickers: L.stickers,
          gift: L.gift,
          seal: L.seal,
          channel: "site",
          late: day !== null && day < todayStr,
          flagged: mod.flagged,
        })
        .returning({ id: schema.messages.id });
      if (atts.length) {
        await tx.update(schema.attachments).set({ messageId: msg.id }).where(inArray(schema.attachments.id, atts.map((a) => a.id)));
      }
    });
  } catch (e) {
    if (String(e).includes("messages_daily_uq")) return { ok: false, error: "Você já lacrou a cartinha desse dia ✅" };
    throw e;
  }
  const after = await loadStudentState(u);
  // Sem revalidatePath aqui: recarregar /escrever trocaria a tela de comemoração por "já lacrou".
  // As outras páginas são dinâmicas e já vêm atualizadas na próxima navegação.
  return { ok: true, streak: after.streak.streak, atRiskBefore: before.streak.atRisk, kind: L.kind };
}

export async function setReaction(messageId: string, emoji: string) {
  const u = await student();
  if (!REACTIONS.includes(emoji)) return { error: "Reação inválida." };
  const game = await getGame();
  if (game.status !== "revealed") return { error: "Só depois da revelação." };
  await db
    .update(schema.messages)
    .set({ reaction: emoji })
    .where(and(eq(schema.messages.id, messageId), eq(schema.messages.recipientId, u.id), eq(schema.messages.gameId, game.id)));
  return { ok: true };
}

export async function changePassword(_: unknown, fd: FormData): Promise<{ error?: string; ok?: string } | null> {
  const u = await student();
  const nova = String(fd.get("nova") ?? "");
  const conf = String(fd.get("confirmar") ?? "");
  if (nova.length < 6) return { error: "A nova senha precisa ter pelo menos 6 caracteres." };
  if (nova !== conf) return { error: "As duas senhas não são iguais." };
  const bcrypt = await import("bcryptjs");
  await db.update(schema.users).set({ passwordHash: await bcrypt.hash(nova, 10) }).where(eq(schema.users.id, u.id));
  return { ok: "Senha trocada! Use a nova senha no próximo login." };
}
