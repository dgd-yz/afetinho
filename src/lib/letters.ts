import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "./db";
import type { AttachmentView, LetterData } from "@/components/letter-view";

export type LetterRow = LetterData & {
  kind: "daily" | "extra" | "teacher";
  day: string | null;
  createdAt: string;
  reaction: string | null;
  late: boolean;
  flagged: boolean;
  hidden: boolean;
  sender: { id: string; name: string; avatar: string; color: string };
  recipient: { id: string; name: string; avatar: string; color: string };
};

/** Carrega cartinhas com remetente, destinatário e anexos. */
export async function loadLetters(where: Parameters<typeof and>): Promise<LetterRow[]> {
  const rows = await db
    .select({ m: schema.messages })
    .from(schema.messages)
    .where(and(...where))
    .orderBy(asc(schema.messages.day), asc(schema.messages.createdAt));
  if (!rows.length) return [];
  const userIds = [...new Set(rows.flatMap((r) => [r.m.senderId, r.m.recipientId]))];
  const [users, atts] = await Promise.all([
    db.select().from(schema.users).where(inArray(schema.users.id, userIds)),
    db
      .select()
      .from(schema.attachments)
      .where(inArray(schema.attachments.messageId, rows.map((r) => r.m.id)))
      .orderBy(asc(schema.attachments.createdAt)),
  ]);
  const U = new Map(users.map((u) => [u.id, { id: u.id, name: u.name, avatar: u.avatar, color: u.color }]));
  const A = new Map<string, AttachmentView[]>();
  for (const a of atts) {
    if (!a.messageId || a.status === "failed") continue;
    A.set(a.messageId, [...(A.get(a.messageId) ?? []), { id: a.id, kind: a.kind, status: a.status, hasThumb: !!a.thumbPath }]);
  }
  return rows.map(({ m }) => ({
    id: m.id,
    kind: m.kind,
    day: m.day,
    body: m.body,
    paper: m.paper,
    stickers: m.stickers,
    gift: m.gift,
    seal: m.seal,
    channel: m.channel,
    reaction: m.reaction,
    late: m.late,
    flagged: m.flagged,
    hidden: m.hidden,
    createdAt: m.createdAt.toISOString(),
    attachments: A.get(m.id) ?? [],
    sender: U.get(m.senderId)!,
    recipient: U.get(m.recipientId)!,
  }));
}

export function receivedBy(gameId: string, userId: string) {
  return loadLetters([eq(schema.messages.gameId, gameId), eq(schema.messages.recipientId, userId), eq(schema.messages.hidden, false)]);
}

export function sentBy(gameId: string, userId: string) {
  return loadLetters([eq(schema.messages.gameId, gameId), eq(schema.messages.senderId, userId), eq(schema.messages.hidden, false)]);
}
