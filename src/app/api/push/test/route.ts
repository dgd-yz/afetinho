import { getCurrentUser } from "@/lib/auth";
import { sendPush } from "@/lib/push";

const lastTest = new Map<string, number>();

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const last = lastTest.get(user.id) ?? 0;
  if (Date.now() - last < 20_000) return new Response("calma", { status: 429 });
  lastTest.set(user.id, Date.now());
  const n = await sendPush([user.id], () => ({
    title: "Teste do Afetinho 💛",
    body: "Se você está lendo isso, os lembretes estão funcionando!",
    url: user.role === "admin" ? "/admin" : "/inicio",
    tag: "teste",
  }));
  return n > 0 ? new Response(null, { status: 204 }) : new Response("sem inscrição", { status: 404 });
}
