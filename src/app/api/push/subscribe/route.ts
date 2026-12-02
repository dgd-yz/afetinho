import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";

const Body = z.object({
  endpoint: z.url().max(2000),
  keys: z.object({ p256dh: z.string().min(10).max(300), auth: z.string().min(4).max(100) }),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("inscrição inválida", { status: 400 });
  const { endpoint, keys } = parsed.data;
  if (!/^https:\/\//.test(endpoint)) return new Response("endpoint inválido", { status: 400 });
  await db
    .insert(schema.pushSubscriptions)
    .values({ userId: user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth, userAgent: req.headers.get("user-agent")?.slice(0, 300) })
    .onConflictDoUpdate({
      target: schema.pushSubscriptions.endpoint,
      set: { userId: user.id, p256dh: keys.p256dh, auth: keys.auth, failures: 0 },
    });
  return new Response(null, { status: 204 });
}
