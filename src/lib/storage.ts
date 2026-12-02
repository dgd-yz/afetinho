import path from "node:path";
import fs from "node:fs/promises";

export const STORAGE_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.STORAGE_DIR ?? "./storage");

export function storagePath(rel: string): string {
  const p = path.resolve(/*turbopackIgnore: true*/ STORAGE_DIR, rel);
  if (!p.startsWith(STORAGE_DIR + path.sep)) throw new Error("caminho inválido");
  return p;
}

export async function ensureStorage() {
  await fs.mkdir(path.join(/*turbopackIgnore: true*/ STORAGE_DIR, "tmp"), { recursive: true });
  await fs.mkdir(path.join(/*turbopackIgnore: true*/ STORAGE_DIR, "media"), { recursive: true });
}

export type Sniffed = { mime: string; ext: string; family: "image" | "av" };

/** Descobre o tipo real do arquivo pelos primeiros bytes (não confia na extensão). */
export function sniff(b: Buffer): Sniffed | null {
  const ascii = (s: number, e: number) => b.subarray(s, e).toString("latin1");
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg", family: "image" };
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return { mime: "image/png", ext: "png", family: "image" };
  if (ascii(0, 4) === "GIF8") return { mime: "image/gif", ext: "gif", family: "image" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { mime: "image/webp", ext: "webp", family: "image" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WAVE") return { mime: "audio/wav", ext: "wav", family: "av" };
  if (ascii(4, 8) === "ftyp") {
    const brand = ascii(8, 12);
    if (["heic", "heix", "mif1", "msf1", "hevc"].includes(brand)) return { mime: "image/heic", ext: "heic", family: "image" };
    if (brand === "qt  ") return { mime: "video/quicktime", ext: "mov", family: "av" };
    if (brand.startsWith("M4A")) return { mime: "audio/mp4", ext: "m4a", family: "av" };
    return { mime: "video/mp4", ext: "mp4", family: "av" };
  }
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { mime: "video/webm", ext: "webm", family: "av" };
  if (ascii(0, 4) === "OggS") return { mime: "audio/ogg", ext: "ogg", family: "av" };
  if (ascii(0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return { mime: "audio/mpeg", ext: "mp3", family: "av" };
  return null;
}
