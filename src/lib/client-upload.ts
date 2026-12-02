"use client";

export type UploadKind = "image" | "video" | "audio" | "doodle" | "paper";

export function uploadFile(blob: Blob, kind: UploadKind, onProgress?: (p: number) => void): Promise<{ id: string; status: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/upload?kind=${kind}`);
    xhr.setRequestHeader("content-type", blob.type || "application/octet-stream");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total);
    };
    xhr.onload = () => {
      let json: { id?: string; status?: string; error?: string } = {};
      try {
        json = JSON.parse(xhr.responseText || "{}");
      } catch {}
      if (xhr.status < 300 && json.id) resolve({ id: json.id, status: json.status ?? "ready" });
      else if (xhr.status === 413 && !json.error) reject(new Error("Arquivo grande demais. Tente um mais curtinho."));
      else reject(new Error(json.error || "Não consegui enviar o arquivo. Tente de novo."));
    };
    xhr.onerror = () => reject(new Error("Parece que a internet caiu. Tente de novo."));
    xhr.send(blob);
  });
}

/** Reduz a foto no próprio celular antes de enviar (economiza dados móveis). */
export async function compressImage(file: Blob, max = 1600): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return out && out.size < file.size ? out : file;
  } catch {
    return file;
  }
}

export function videoDuration(file: Blob): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.muted = true;
    const done = (d: number | null) => {
      URL.revokeObjectURL(url);
      resolve(d);
    };
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? v.duration : null);
    v.onerror = () => done(null);
    setTimeout(() => done(null), 8000);
    v.src = url;
  });
}
