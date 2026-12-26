// Converte vídeos e áudios em segundo plano com ffmpeg:
// vídeo → MP4 H.264 (toca em Android e iPhone) + miniatura; áudio → M4A (AAC).
// A conversão também remove a localização e os outros metadados.
// Sem ffmpeg (ex.: no Windows em desenvolvimento), mantém o arquivo original, com tudo o que veio nele.
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "./db";
import { storagePath } from "./storage";

function run(cmd: string, args: string[], timeoutMs = 10 * 60_000): Promise<{ code: number | null; stderr: string; missing?: boolean }> {
  return new Promise((resolve) => {
    let stderr = "";
    let p;
    try {
      p = spawn(cmd, args, { stdio: ["ignore", "ignore", "pipe"] });
    } catch {
      return resolve({ code: null, stderr: "", missing: true });
    }
    const timer = setTimeout(() => p.kill("SIGKILL"), timeoutMs);
    p.stderr?.on("data", (d: Buffer) => {
      stderr = (stderr + d.toString()).slice(-4000);
    });
    p.on("error", (e: NodeJS.ErrnoException) => {
      clearTimeout(timer);
      resolve({ code: null, stderr: String(e), missing: e.code === "ENOENT" });
    });
    p.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stderr });
    });
  });
}

// O celular grava a localização (GPS) dentro do arquivo, e o ffmpeg copia isso se ninguém mandar parar.
const NO_METADATA = ["-map_metadata", "-1", "-map_chapters", "-1", "-dn"];

function parseDuration(stderr: string): number | null {
  const m = stderr.match(/Duration: (\d+):(\d+):(\d+)/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
}

const g = globalThis as unknown as { __afetoMediaBusy?: boolean };

export async function processPendingMedia() {
  if (g.__afetoMediaBusy) return;
  g.__afetoMediaBusy = true;
  try {
    for (let i = 0; i < 5; i++) {
      const [a] = await db
        .select()
        .from(schema.attachments)
        .where(eq(schema.attachments.status, "processing"))
        .orderBy(asc(schema.attachments.createdAt))
        .limit(1);
      if (!a) return;
      await processOne(a);
    }
  } catch (e) {
    console.error("[mídia] erro", e);
  } finally {
    g.__afetoMediaBusy = false;
  }
}

async function processOne(a: typeof schema.attachments.$inferSelect) {
  const input = storagePath(a.path);
  const set = (v: Partial<typeof schema.attachments.$inferInsert>) =>
    db.update(schema.attachments).set(v).where(eq(schema.attachments.id, a.id));

  if (a.kind === "video") {
    const outRel = `media/${a.id}.mp4`;
    const thumbRel = `media/${a.id}.jpg`;
    const r = await run("ffmpeg", [
      "-y", "-i", input, "-t", "62",
      "-vf", "scale=w='if(gte(iw,ih),min(1280,iw),-2)':h='if(gte(iw,ih),-2,min(1280,ih))'",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "26", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "96k", ...NO_METADATA, "-movflags", "+faststart",
      storagePath(outRel),
    ]);
    if (r.missing) return set({ status: "ready" });
    if (r.code !== 0) {
      console.error("[mídia] vídeo falhou", a.id, r.stderr);
      return set({ status: "failed" });
    }
    await run("ffmpeg", ["-y", "-ss", "0.5", "-i", storagePath(outRel), "-frames:v", "1", "-vf", "scale=480:-2", storagePath(thumbRel)]);
    const st = await fs.stat(storagePath(outRel));
    await fs.rm(input, { force: true });
    return set({
      status: "ready",
      path: outRel,
      mime: "video/mp4",
      size: st.size,
      durationSec: parseDuration(r.stderr),
      thumbPath: (await fs.stat(storagePath(thumbRel)).catch(() => null)) ? thumbRel : null,
    });
  }

  if (a.kind === "audio") {
    const outRel = `media/${a.id}.m4a`;
    const r = await run("ffmpeg", ["-y", "-i", input, "-t", "62", "-vn", "-c:a", "aac", "-b:a", "96k", ...NO_METADATA, "-movflags", "+faststart", storagePath(outRel)]);
    if (r.missing) return set({ status: "ready" });
    if (r.code !== 0) {
      console.error("[mídia] áudio falhou", a.id, r.stderr);
      return set({ status: "failed" });
    }
    const st = await fs.stat(storagePath(outRel));
    await fs.rm(input, { force: true });
    return set({ status: "ready", path: outRel, mime: "audio/mp4", size: st.size, durationSec: parseDuration(r.stderr) });
  }

  await set({ status: "ready" });
}
