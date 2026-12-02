import { and, eq, isNull } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  await db
    .update(schema.users)
    .set({ pwaInstalledAt: new Date() })
    .where(and(eq(schema.users.id, user.id), isNull(schema.users.pwaInstalledAt)));
  return new Response(null, { status: 204 });
}
