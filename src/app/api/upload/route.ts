// Upload de anexos (foto, vídeo, áudio, rabisco, foto do papel).
// O corpo da requisição é o próprio arquivo; ?kind= diz o tipo esperado.
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { and, count, eq, gt, isNull } from "drizzle-orm";
import sharp from "sharp";
import { getCurrentUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { sniff, storagePath } from "@/lib/storage";

const LIMITS = {
  image: 25 * 1024 * 1024,
  doodle: 8 * 1024 * 1024,
  paper: 25 * 1024 * 1024,
  video: 95 * 1024 * 1024, // Cloudflare (plano grátis) recusa envios acima de 100 MB
  audio: 30 * 1024 * 1024,
} as const;
type Kind = keyof typeof LIMITS;

function err(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return err(401, "Faça login de novo.");
  const kind = new URL(req.url).searchParams.get("kind") as Kind | null;
  if (!kind || !(kind in LIMITS)) return err(400, "Tipo de anexo inválido.");
  if (kind === "paper" && user.role !== "admin") return err(403, "Só o professor registra cartinhas de papel.");
  const limit = LIMITS[kind];
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > limit) return err(413, `Arquivo grande demais (máx. ${Math.round(limit / 1024 / 1024)} MB).`);
  if (!req.body) return err(400, "Arquivo vazio.");

  // evita abuso: no máximo 40 anexos soltos (ainda não enviados) nas últimas 24h
  const [recent] = await db
    .select({ n: count() })
    .from(schema.attachments)
    .where(
      and(
        eq(schema.attachments.ownerId, user.id),
        isNull(schema.attachments.messageId),
        gt(schema.attachments.createdAt, new Date(Date.now() - 86_400_000)),
      ),
    );
  if ((recent?.n ?? 0) >= 40 && user.role !== "admin") return err(429, "Muitos anexos de uma vez. Envie a cartinha antes de anexar mais.");

  const id = randomUUID();
  const tmp = storagePath(`tmp/${id}`);
  let size = 0;
  const counter = new Transform({
    transform(chunk: Buffer, _enc, cb) {
      size += chunk.length;
      if (size > limit) return cb(new Error("LIMIT"));
      cb(null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(req.body as import("node:stream/web").ReadableStream), counter, fs.createWriteStream(tmp));
  } catch (e) {
    await fsp.rm(tmp, { force: true });
    if ((e as Error).message === "LIMIT") return err(413, `Arquivo grande demais (máx. ${Math.round(limit / 1024 / 1024)} MB).`);
    return err(400, "O envio foi interrompido. Tente de novo.");
  }
  if (size === 0) {
    await fsp.rm(tmp, { force: true });
    return err(400, "Arquivo vazio.");
  }

  const head = Buffer.alloc(64);
  const fh = await fsp.open(tmp, "r");
  await fh.read(head, 0, 64, 0);
  await fh.close();
  const type = sniff(head);
  const wantsImage = kind === "image" || kind === "doodle" || kind === "paper";
  if (!type || (wantsImage && type.family !== "image") || (!wantsImage && type.family !== "av")) {
    await fsp.rm(tmp, { force: true });
    return err(415, wantsImage ? "Esse arquivo não parece uma imagem." : kind === "video" ? "Esse arquivo não parece um vídeo." : "Esse arquivo não parece um áudio.");
  }

  try {
    if (wantsImage) {
      // reprocessa: gira certo, reduz, remove localização/EXIF e salva em WebP
      const rel = `media/${id}.webp`;
      const info = await sharp(tmp, { failOn: "none" })
        .rotate()
        .resize({ width: kind === "doodle" ? 1200 : 1600, height: 1600, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(storagePath(rel));
      await fsp.rm(tmp, { force: true });
      const [row] = await db
        .insert(schema.attachments)
        .values({ id, ownerId: user.id, kind, status: "ready", path: rel, mime: "image/webp", size: info.size })
        .returning();
      return Response.json({ id: row.id, kind, status: row.status });
    }
    const rel = `media/${id}.orig.${type.ext}`;
    await fsp.rename(tmp, storagePath(rel));
    const [row] = await db
      .insert(schema.attachments)
      .values({ id, ownerId: user.id, kind, status: "processing", path: rel, mime: type.mime, size })
      .returning();
    return Response.json({ id: row.id, kind, status: row.status });
  } catch (e) {
    console.error("[upload] falhou", e);
    await fsp.rm(tmp, { force: true });
    return err(415, "Não consegui abrir esse arquivo. Tente outro formato (JPG, PNG, MP4).");
  }
}
