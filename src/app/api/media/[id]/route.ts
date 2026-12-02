// Entrega anexos SÓ para quem pode ver:
// professor sempre; dono antes de enviar; destinatário/autor depois da revelação.
import fs from "node:fs";
import fsp from "node:fs/promises";
import { Readable } from "node:stream";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { storagePath } from "@/lib/storage";

export async function GET(req: Request, ctx: RouteContext<"/api/media/[id]">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });

  const [a] = await db.select().from(schema.attachments).where(eq(schema.attachments.id, id)).limit(1);
  if (!a || a.status === "failed") return new Response(null, { status: 404 });

  let allowed = user.role === "admin";
  if (!allowed && !a.messageId) allowed = a.ownerId === user.id;
  if (!allowed && a.messageId) {
    const [m] = await db
      .select({ m: schema.messages, status: schema.games.status })
      .from(schema.messages)
      .innerJoin(schema.games, eq(schema.messages.gameId, schema.games.id))
      .where(eq(schema.messages.id, a.messageId))
      .limit(1);
    allowed = !!m && m.status === "revealed" && !m.m.hidden && (m.m.recipientId === user.id || m.m.senderId === user.id);
  }
  if (!allowed) return new Response(null, { status: 403 });

  const wantThumb = new URL(req.url).searchParams.get("thumb") === "1" && a.thumbPath;
  const rel = wantThumb ? a.thumbPath! : a.path;
  const mime = wantThumb ? "image/jpeg" : a.mime;
  const file = storagePath(rel);
  const stat = await fsp.stat(file).catch(() => null);
  if (!stat) return new Response(null, { status: 404 });

  const headers = new Headers({
    "Content-Type": mime,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=3600",
    "X-Content-Type-Options": "nosniff",
  });

  // Range é obrigatório para vídeo tocar no iPhone
  const range = req.headers.get("range");
  if (range) {
    const m = range.match(/bytes=(\d*)-(\d*)/);
    if (m) {
      let start = m[1] ? Number(m[1]) : 0;
      let end = m[2] ? Number(m[2]) : stat.size - 1;
      if (!m[1] && m[2]) {
        start = Math.max(0, stat.size - Number(m[2]));
        end = stat.size - 1;
      }
      end = Math.min(end, stat.size - 1);
      if (start > end || start >= stat.size) {
        return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${stat.size}` } });
      }
      headers.set("Content-Range", `bytes ${start}-${end}/${stat.size}`);
      headers.set("Content-Length", String(end - start + 1));
      const stream = Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream;
      return new Response(stream, { status: 206, headers });
    }
  }
  headers.set("Content-Length", String(stat.size));
  return new Response(Readable.toWeb(fs.createReadStream(file)) as ReadableStream, { status: 200, headers });
}
