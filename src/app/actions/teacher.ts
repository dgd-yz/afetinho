"use server";

// Cartinha do professor: uma por aluno, lacrada até o Dia da Revelação como as outras.
// Só CRIA cartinhas novas (kind "teacher"); nunca altera nem apaga cartinhas ou dados dos alunos.
import { revalidatePath } from "next/cache";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { GIFTS, PAPERS, SEALS, STICKERS } from "@/lib/content";
import { getGame } from "@/lib/game";

// arquivos "use server" só podem exportar funções assíncronas
const TEACHER_MAX = 2000;

async function admin() {
  const u = await getCurrentUser();
  if (!u || u.role !== "admin") throw new Error("Faça login de novo no painel.");
  return u;
}

const TeacherLetter = z.object({
  recipientId: z.uuid(),
  body: z.string().max(TEACHER_MAX),
  paper: z.string(),
  stickers: z.array(z.string()).max(3),
  gift: z.string().nullable(),
  seal: z.string().nullable(),
  attachmentIds: z.array(z.uuid()).max(6),
});

export type TeacherSendResult = { ok: true } | { ok: false; error: string };

export async function sendTeacherLetter(input: z.input<typeof TeacherLetter>): Promise<TeacherSendResult> {
  const me = await admin();
  const parsed = TeacherLetter.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Algo deu errado com a cartinha. Recarregue a página." };
  const L = parsed.data;
  const body = L.body.replace(/\r\n/g, "\n").trim();
  if (body.length < 10) return { ok: false, error: "Escreva pelo menos uma frase (10 letras)." };
  if (!PAPERS.some((p) => p.id === L.paper)) return { ok: false, error: "Papel de carta inválido." };
  if (L.stickers.some((s) => !STICKERS.some((x) => x.id === s))) return { ok: false, error: "Figurinha inválida." };
  if (L.gift && !GIFTS.some((g) => g.id === L.gift)) return { ok: false, error: "Presentinho inválido." };
  if (L.seal && !SEALS.includes(L.seal)) return { ok: false, error: "Selo inválido." };

  const game = await getGame();
  if (game.status === "setup") return { ok: false, error: "A brincadeira ainda não começou." };

  const [rec] = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(and(eq(schema.users.id, L.recipientId), eq(schema.users.role, "student"), eq(schema.users.active, true)));
  if (!rec) return { ok: false, error: "Aluno não encontrado." };

  let atts: (typeof schema.attachments.$inferSelect)[] = [];
  if (L.attachmentIds.length) {
    atts = await db
      .select()
      .from(schema.attachments)
      .where(and(inArray(schema.attachments.id, L.attachmentIds), eq(schema.attachments.ownerId, me.id), isNull(schema.attachments.messageId)));
    if (atts.length !== L.attachmentIds.length) return { ok: false, error: "Algum anexo sumiu. Remova e anexe de novo." };
    const by = (k: string) => atts.filter((a) => a.kind === k).length;
    if (by("image") > 3 || by("video") > 1 || by("audio") > 1 || by("doodle") > 1 || by("paper") > 0) {
      return { ok: false, error: "Limite: até 3 fotos, 1 vídeo, 1 áudio e 1 rabisco por cartinha." };
    }
  }

  const sent = await db.transaction(async (tx) => {
    // uma cartinha do professor por aluno
    const [already] = await tx
      .select({ id: schema.messages.id })
      .from(schema.messages)
      .where(and(eq(schema.messages.gameId, game.id), eq(schema.messages.kind, "teacher"), eq(schema.messages.recipientId, rec.id)))
      .limit(1);
    if (already) return false;
    const [msg] = await tx
      .insert(schema.messages)
      .values({
        gameId: game.id,
        kind: "teacher",
        senderId: me.id,
        recipientId: rec.id,
        day: null,
        body,
        paper: L.paper,
        stickers: L.stickers,
        gift: L.gift,
        seal: L.seal,
        channel: "site",
      })
      .returning({ id: schema.messages.id });
    if (atts.length) {
      await tx.update(schema.attachments).set({ messageId: msg.id }).where(inArray(schema.attachments.id, atts.map((a) => a.id)));
    }
    return true;
  });
  if (!sent) return { ok: false, error: "Você já mandou uma cartinha para esse aluno ✅" };
  return { ok: true };
}

/** Nome que aparece como remetente ("De: …") nas cartinhas do professor. */
export async function setTeacherName(_: unknown, fd: FormData): Promise<{ error?: string; ok?: string } | null> {
  const me = await admin();
  const name = String(fd.get("name") ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (name.length < 2) return { error: "Escreva como você quer assinar." };
  await db.update(schema.users).set({ name }).where(and(eq(schema.users.id, me.id), eq(schema.users.role, "admin")));
  revalidatePath("/admin", "layout");
  return { ok: "Assinatura salva." };
}
