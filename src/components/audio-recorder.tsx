"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, RotateCcw } from "lucide-react";
import { Button } from "./ui";

const MAX_SEC = 60;

function pickMime() {
  if (typeof MediaRecorder === "undefined") return null;
  for (const t of ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"]) {
    if (MediaRecorder.isTypeSupported?.(t)) return t;
  }
  return "";
}

export function AudioRecorder({ onDone, busy }: { onDone: (blob: Blob) => void; busy?: boolean }) {
  const [state, setState] = useState<"idle" | "recording" | "preview" | "error">("idle");
  const [secs, setSecs] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stream = useRef<MediaStream | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      stream.current?.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  async function start() {
    setErr(null);
    const mime = pickMime();
    if (mime === null || !navigator.mediaDevices?.getUserMedia) {
      setState("error");
      setErr("Este navegador não grava áudio. Tente pelo app instalado ou pelo Chrome.");
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      stream.current = s;
      const r = new MediaRecorder(s, mime ? { mimeType: mime, audioBitsPerSecond: 64000 } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        s.getTracks().forEach((t) => t.stop());
        const b = new Blob(chunks, { type: r.mimeType || mime || "audio/webm" });
        setBlob(b);
        setUrl(URL.createObjectURL(b));
        setState("preview");
      };
      rec.current = r;
      r.start(250);
      setSecs(0);
      setState("recording");
      let elapsed = 0;
      timer.current = setInterval(() => {
        elapsed += 1;
        setSecs(elapsed);
        if (elapsed >= MAX_SEC) stop();
      }, 1000);
    } catch {
      setState("error");
      setErr("Não tenho permissão para usar o microfone. Libere nas configurações do navegador.");
    }
  }

  function stop() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    if (rec.current?.state === "recording") rec.current.stop();
  }

  const mm = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;

  return (
    <div className="flex flex-col items-center gap-4 py-2" aria-live="polite">
      {state === "recording" ? (
        <>
          <div className="flex h-28 w-28 animate-pulse-ring items-center justify-center rounded-full bg-coral text-white">
            <Mic aria-hidden="true" size={48} />
          </div>
          <p className="font-display text-[28px] font-bold">
            {mm} <span className="text-[16px] text-ameixa-2">/ 1:00</span>
          </p>
          <Button variant="coral" size="lg" onClick={stop}>
            <Square aria-hidden="true" size={20} /> Parar
          </Button>
        </>
      ) : state === "preview" && url ? (
        <>
          <audio src={url} controls className="w-full" />
          <div className="flex w-full gap-3">
            <Button variant="branco" size="md" onClick={start} disabled={busy}>
              <RotateCcw aria-hidden="true" size={18} /> Gravar de novo
            </Button>
            <Button variant="tangerina" size="md" className="flex-1" onClick={() => blob && onDone(blob)} disabled={busy}>
              Usar áudio
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-center text-[15px] text-ameixa-2">Mande um recadinho de voz de até 1 minuto. Fale baixinho pra ninguém descobrir 🤫</p>
          <Button variant="coral" size="lg" onClick={start}>
            <Mic aria-hidden="true" size={22} /> Começar a gravar
          </Button>
          {err && (
            <p role="alert" className="text-center text-[15px] font-semibold text-coral-esc">
              {err}
            </p>
          )}
        </>
      )}
    </div>
  );
}
