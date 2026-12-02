import * as webpushNs from "web-push";
import { eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "./db";

// web-push é CommonJS: dependendo do empacotador, ele chega como `default` ou como o próprio objeto.
const webpush: typeof webpushNs = (webpushNs as unknown as { default?: typeof webpushNs }).default ?? webpushNs;

let configured = false;

export function pushConfigured(): boolean {
  if (configured) return true;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:voce@example.com", pub, priv);
  configured = true;
  return true;
}

export type PushPayload = { title: string; body: string; url?: string; tag?: string };

/** Envia para todos os aparelhos dos usuários. Retorna quantos alunos receberam ao menos uma. */
export async function sendPush(userIds: string[], payloadFor: (userId: string) => PushPayload): Promise<number> {
  if (!userIds.length || !pushConfigured()) return 0;
  const subs = await db.select().from(schema.pushSubscriptions).where(inArray(schema.pushSubscriptions.userId, userIds));
  const reached = new Set<string>();
  await Promise.all(
    subs.map(async (s) => {
      const payload = payloadFor(s.userId);
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ ...payload, url: payload.url ?? "/inicio" }),
          { TTL: 60 * 60 * 6, urgency: "high" },
        );
        reached.add(s.userId);
        await db.update(schema.pushSubscriptions).set({ lastOkAt: new Date(), failures: 0 }).where(eq(schema.pushSubscriptions.id, s.id));
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await db.delete(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.id, s.id));
        } else {
          await db
            .update(schema.pushSubscriptions)
            .set({ failures: sql`${schema.pushSubscriptions.failures} + 1` })
            .where(eq(schema.pushSubscriptions.id, s.id));
        }
      }
    }),
  );
  return reached.size;
}
