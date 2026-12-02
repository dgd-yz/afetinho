// Roda uma vez quando o servidor sobe: aplica migrações, prepara pastas e liga os "robôs"
// (conversão de mídia e lembretes agendados).
import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "@/lib/db";
import { ensureStorage } from "@/lib/storage";
import { processPendingMedia } from "@/lib/media-worker";
import { tickReminders } from "@/lib/scheduler";

const g = globalThis as unknown as { __afetoBooted?: boolean };

export async function boot() {
  if (g.__afetoBooted) return;
  g.__afetoBooted = true;
  try {
    await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
    console.log("[boot] banco atualizado");
  } catch (e) {
    console.error("[boot] falha nas migrações", e);
    throw e;
  }
  await ensureStorage();
  setInterval(() => void processPendingMedia(), 5_000);
  setInterval(() => {
    tickReminders().catch((e) => console.error("[lembretes] erro", e));
  }, 60_000);
  console.log("[boot] robôs de mídia e lembretes ligados");
}
