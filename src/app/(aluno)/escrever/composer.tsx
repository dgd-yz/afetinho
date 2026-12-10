"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Brush, Camera, Check, Gift, Lightbulb, Loader2, Mic, Smile, Video, X } from "lucide-react";
import { sendLetter } from "@/app/actions/student";
import { sendTeacherLetter } from "@/app/actions/teacher";
import { GIFTS, PAPERS, SEALS, STICKERS, giftById, stickerById } from "@/lib/content";
import { compressImage, uploadFile, videoDuration, type UploadKind } from "@/lib/client-upload";
import { Sticker } from "@/components/sticker";
import { GiftArt } from "@/components/fluent";
import { AudioRecorder } from "@/components/audio-recorder";
import { DoodlePad } from "@/components/doodle-pad";
import { Sheet } from "@/components/sheet";
import { Avatar, Button, ButtonLink, FieldError } from "@/components/ui";
import { Mascot } from "@/components/mascot";
import { fireConfetti, vibrate } from "@/components/confetti";

type Att = {
  localId: string;
  id?: string;
  kind: UploadKind;
  status: "uploading" | "ready" | "processing" | "error";
  progress: number;
  preview?: string;
  error?: string;
};

type Props = {
  /** "teacher": o professor escrevendo pelo painel (uma cartinha por aluno). */
  kind: "daily" | "extra" | "teacher";
  day?: string;
  draftKey: string;
  heading: string;
  subheading: string;
  recipient: { id: string; name: string; fullName: string; avatar: string; color: string };
  /** Desafio do dia; vazio esconde o botão de ideia. */
  prompt: string;
  late: boolean;
};

const MIN = 10;
const UNDO_SECONDS = 5;

export function Composer(props: Props) {
  const { kind, day, draftKey, heading, subheading, recipient, prompt } = props;
  const teacher = kind === "teacher";
  const MAX = teacher ? 2000 : 1000;
  const home = teacher ? "/admin/escrever" : "/inicio";
  const storageKey = `afeto:rascunho:${draftKey}`;
  const [body, setBody] = useState("");
  const [paper, setPaper] = useState("pautado");
  const [stickers, setStickers] = useState<string[]>([]);
  const [gift, setGift] = useState<string | null>(null);
  const [seal, setSeal] = useState<string>(SEALS[0]);
  const [atts, setAtts] = useState<Att[]>([]);
  const [sheet, setSheet] = useState<null | "stickers" | "gift" | "doodle" | "audio" | "seal">(null);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"write" | "sealing" | "done">("write");
  const [countdown, setCountdown] = useState(UNDO_SECONDS);
  const [result, setResult] = useState<{ streak: number } | null>(null);
  const [pending, start] = useTransition();
  const [showPrompt, setShowPrompt] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const loaded = useRef(false);

  // rascunho salvo no celular
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const d = JSON.parse(raw);
        /* eslint-disable react-hooks/set-state-in-effect -- restaura rascunho salvo */
        if (typeof d.body === "string") setBody(d.body.slice(0, MAX));
        if (PAPERS.some((p) => p.id === d.paper)) setPaper(d.paper);
        if (Array.isArray(d.stickers)) setStickers(d.stickers.filter((s: string) => stickerById(s)).slice(0, 3));
        if (d.gift && giftById(d.gift)) setGift(d.gift);
        /* eslint-enable react-hooks/set-state-in-effect */
      }
    } catch {}
    loaded.current = true;
  }, [storageKey, MAX]);

  useEffect(() => {
    if (!loaded.current || phase === "done") return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ body, paper, stickers, gift }));
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [body, paper, stickers, gift, storageKey, phase]);

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  const counts = useMemo(() => {
    const c = { image: 0, video: 0, audio: 0, doodle: 0 } as Record<string, number>;
    for (const a of atts) if (a.status !== "error") c[a.kind] = (c[a.kind] ?? 0) + 1;
    return c;
  }, [atts]);
  const uploading = atts.some((a) => a.status === "uploading");

  function patch(localId: string, p: Partial<Att>) {
    setAtts((list) => list.map((a) => (a.localId === localId ? { ...a, ...p } : a)));
  }

  async function addFile(blob: Blob, kind: UploadKind, preview?: string) {
    const localId = crypto.randomUUID();
    setAtts((l) => [...l, { localId, kind, status: "uploading", progress: 0, preview }]);
    try {
      const r = await uploadFile(blob, kind, (p) => patch(localId, { progress: p }));
      patch(localId, { id: r.id, status: r.status === "processing" ? "processing" : "ready", progress: 1 });
    } catch (e) {
      patch(localId, { status: "error", error: (e as Error).message });
    }
  }

  async function onPhotos(files: FileList | null) {
    if (!files) return;
    setError(null);
    const room = 3 - (counts.image ?? 0);
    const list = Array.from(files).slice(0, Math.max(0, room));
    if (files.length > room) setError("Máximo de 3 fotos por cartinha.");
    for (const f of list) {
      const small = await compressImage(f);
      void addFile(small, "image", URL.createObjectURL(small));
    }
  }

  async function onVideo(files: FileList | null) {
    const f = files?.[0];
    if (!f) return;
    setError(null);
    if (f.size > 95 * 1024 * 1024) return setError("Vídeo grande demais (máx. 95 MB). Grave um mais curtinho, uns 30 segundos.");
    const dur = await videoDuration(f);
    if (dur !== null && dur > 65) return setError("O vídeo pode ter no máximo 1 minuto.");
    void addFile(f, "video", URL.createObjectURL(f));
  }

  function toggleSticker(id: string) {
    setStickers((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 3 ? s : [...s, id]));
  }

  function startSeal() {
    setError(null);
    if (body.trim().length < MIN) return setError("Escreva pelo menos uma frase (10 letras) 😉");
    if (uploading) return setError("Espere os anexos terminarem de enviar.");
    if (atts.some((a) => a.status === "error")) return setError("Tem anexo com erro. Remova antes de lacrar.");
    setSheet("seal");
  }

  function confirmSeal() {
    setSheet(null);
    setPhase("sealing");
    setCountdown(UNDO_SECONDS);
    vibrate(30);
    let left = UNDO_SECONDS;
    timer.current = setInterval(() => {
      left -= 1;
      setCountdown(left);
      if (left <= 0) {
        if (timer.current) clearInterval(timer.current);
        actuallySend();
      }
    }, 1000);
  }

  function undo() {
    if (timer.current) clearInterval(timer.current);
    setPhase("write");
  }

  function actuallySend() {
    start(async () => {
      try {
        const attachmentIds = atts.filter((a) => a.id && a.status !== "error").map((a) => a.id!);
        let streak = 0;
        if (kind === "teacher") {
          const r = await sendTeacherLetter({ recipientId: recipient.id, body, paper, stickers, gift, seal, attachmentIds });
          if (!r.ok) {
            setPhase("write");
            setError(r.error);
            return;
          }
        } else {
          const r = await sendLetter({
            kind,
            day,
            recipientId: kind === "extra" ? recipient.id : undefined,
            body,
            paper,
            stickers,
            gift,
            seal,
            attachmentIds,
          });
          if (!r.ok) {
            setPhase("write");
            setError(r.error);
            return;
          }
          streak = r.streak;
        }
        try {
          localStorage.removeItem(storageKey);
        } catch {}
        setResult({ streak });
        setPhase("done");
        vibrate([50, 80, 120]);
        setTimeout(() => fireConfetti(true), 250);
      } catch {
        setPhase("write");
        setError("Não consegui enviar. Confira a internet e tente de novo — seu texto está salvo.");
      }
    });
  }

  if (phase === "done") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-5 py-10 text-center" aria-live="polite">
        <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14 }}>
          <Mascot mood="proud" size={150} />
        </motion.div>
        <h1 className="mt-4 font-display text-[34px] font-extrabold leading-tight">
          {kind === "extra" ? "Coringa enviada! 🃏" : teacher ? "Cartinha enviada! 💛" : "Cartinha lacrada! 💌"}
        </h1>
        <p className="mt-2 max-w-xs text-[17px] font-semibold text-ameixa-2">
          {kind === "extra"
            ? `${recipient.name} só vai descobrir no Dia da Revelação.`
            : teacher
              ? `Já está na caixinha de ${recipient.name}, lacrada até o Dia da Revelação.`
              : "Guardadinha a sete chaves até o Dia da Revelação."}
        </p>
        {kind === "daily" && result && result.streak > 0 && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.5, type: "spring", stiffness: 260, damping: 12 }}
            className="mt-8 flex flex-col items-center rounded-3xl border-2 border-sol-esc bg-sol-claro px-8 py-5"
          >
            <span className="animate-flicker text-[64px] leading-none" aria-hidden="true">
              🔥
            </span>
            <span className="font-display text-[44px] font-extrabold leading-none">{result.streak}</span>
            <span className="font-display text-[17px] font-bold">{result.streak === 1 ? "dia de ofensiva" : "dias de ofensiva"}</span>
          </motion.div>
        )}
        <ButtonLink href={home} variant="coral" size="lg" className="mt-10 w-full">
          {teacher ? "Escrever para outro aluno" : "Voltar ao início"}
        </ButtonLink>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-36 pt-safe">
      <header className="flex items-center gap-3 py-4">
        <Link href={home} aria-label={teacher ? "Voltar para a lista de alunos" : "Voltar ao início"} className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-ameixa border-2 border-borda">
          <ArrowLeft aria-hidden="true" size={22} />
        </Link>
        <div className="min-w-0">
          <h1 className="font-display text-[22px] font-bold leading-tight">{heading}</h1>
          <p className="text-[14px] text-ameixa-2">{subheading}</p>
        </div>
      </header>

      <div className="flex items-center gap-3 rounded-3xl border-2 border-borda bg-white p-3">
        <Avatar emoji={recipient.avatar} color={recipient.color} size={48} />
        <div className="min-w-0">
          <p className="text-[13px] font-bold uppercase tracking-wide text-ameixa-2">Para</p>
          <p className="truncate font-display text-[20px] font-bold">{recipient.fullName}</p>
        </div>
      </div>

      {prompt && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowPrompt((v) => !v)}
            aria-expanded={showPrompt}
            className="flex w-full items-center gap-2 rounded-2xl bg-sol-claro px-4 py-3 text-left text-[15px] font-bold"
          >
            <Lightbulb aria-hidden="true" size={20} className="shrink-0" /> Sem ideia? Veja o desafio do dia
          </button>
          {showPrompt && <p className="mt-2 rounded-2xl border-2 border-dashed border-sol-esc bg-white px-4 py-3 text-[16px] font-semibold">💡 {prompt}</p>}
        </div>
      )}

      {/* min-w-0: fieldset cresce até caber o conteúdo e empurraria a tela para o lado */}
      <fieldset className="mt-4 min-w-0">
        <legend className="mb-2 font-display text-[17px] font-bold">Papel de carta</legend>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {PAPERS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPaper(p.id)}
              aria-pressed={paper === p.id}
              className={`flex shrink-0 items-center gap-2 rounded-2xl border-2 px-3 py-2 text-[14px] font-bold ${paper === p.id ? "border-tangerina bg-white" : "border-borda bg-white/60"}`}
            >
              <span className={`paper paper-${p.id} inline-block h-6 w-6 !rounded-md !p-0`} aria-hidden="true" style={{ borderWidth: p.id === "postal" ? 3 : undefined }} />
              {p.name}
            </button>
          ))}
        </div>
      </fieldset>

      <div className={`paper paper-${paper} mt-4 p-4`}>
        <label htmlFor="carta" className="sr-only">
          Texto da cartinha
        </label>
        <textarea
          id="carta"
          value={body}
          onChange={(e) => setBody(e.target.value.slice(0, MAX))}
          placeholder={`Oi, ${recipient.name}! …`}
          rows={9}
          className="block min-h-[288px] w-full resize-none bg-transparent leading-[32px] placeholder:text-ameixa-2/60 focus:outline-none"
          style={{ fontFamily: "inherit", fontSize: "inherit" }}
        />
        {stickers.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {stickers.map((id) => {
              const s = stickerById(id)!;
              return (
                <button key={id} type="button" onClick={() => toggleSticker(id)} className="relative" aria-label={`Remover figurinha ${s.label}`}>
                  <Sticker id={s.id} size={64} live />
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ameixa text-white">
                    <X aria-hidden="true" size={12} strokeWidth={3} />
                  </span>
                </button>
              );
            })}
          </div>
        )}
        {gift && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2 font-sans text-[15px] font-bold">
            <GiftArt id={gift} size={32} />
            <span className="flex-1">{giftById(gift)?.name}</span>
            <button type="button" onClick={() => setGift(null)} aria-label="Remover presentinho" className="rounded-full p-1 hover:bg-creme-2">
              <X aria-hidden="true" size={18} />
            </button>
          </div>
        )}
        <p className={`mt-1 text-right font-sans text-[13px] font-bold ${body.length > MAX - 50 ? "text-coral-esc" : "text-ameixa-2"}`} aria-live="polite">
          {body.length}/{MAX}
        </p>
      </div>

      {atts.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-2" aria-label="Anexos">
          {atts.map((a) => (
            <li key={a.localId} className="relative aspect-square overflow-hidden rounded-2xl border-2 border-borda bg-white">
              {a.preview && (a.kind === "image" || a.kind === "doodle") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.preview} alt="" className="h-full w-full object-cover" />
              ) : a.preview && a.kind === "video" ? (
                <video src={a.preview} muted playsInline className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[36px]" aria-hidden="true">
                  {a.kind === "audio" ? "🎙️" : a.kind === "video" ? "🎬" : "🖼️"}
                </div>
              )}
              <span className="sr-only">{{ image: "Foto", video: "Vídeo", audio: "Áudio", doodle: "Rabisco", paper: "Papel" }[a.kind]}</span>
              {a.status === "uploading" && (
                <div className="absolute inset-x-2 bottom-2 h-2 overflow-hidden rounded-full bg-white/80" role="progressbar" aria-label="Enviando anexo" aria-valuenow={Math.round(a.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full bg-tangerina" style={{ width: `${a.progress * 100}%` }} />
                </div>
              )}
              {(a.status === "ready" || a.status === "processing") && (
                <span className="absolute bottom-1.5 left-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-menta text-ameixa">
                  <Check aria-label="Anexo enviado" size={16} strokeWidth={3} />
                </span>
              )}
              {a.status === "error" && <span className="absolute inset-x-1 bottom-1 rounded-lg bg-coral px-1 text-center text-[11px] font-bold text-white">{a.error ?? "Erro"}</span>}
              <button
                type="button"
                onClick={() => setAtts((l) => l.filter((x) => x.localId !== a.localId))}
                aria-label="Remover anexo"
                className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-ameixa/80 text-white"
              >
                <X aria-hidden="true" size={16} strokeWidth={3} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2" role="toolbar" aria-label="Enfeitar a cartinha">
        <ToolButton icon={<Smile aria-hidden="true" />} label="Figurinhas" badge={stickers.length || undefined} onClick={() => setSheet("stickers")} />
        <ToolButton icon={<Gift aria-hidden="true" />} label="Presentinho" badge={gift ? 1 : undefined} onClick={() => setSheet("gift")} />
        <ToolButton icon={<Camera aria-hidden="true" />} label="Foto" disabled={counts.image >= 3} onClick={() => photoInput.current?.click()} />
        <ToolButton icon={<Video aria-hidden="true" />} label="Vídeo" disabled={counts.video >= 1} onClick={() => videoInput.current?.click()} />
        <ToolButton icon={<Mic aria-hidden="true" />} label="Áudio" disabled={counts.audio >= 1} onClick={() => setSheet("audio")} />
        <ToolButton icon={<Brush aria-hidden="true" />} label="Rabisco" disabled={counts.doodle >= 1} onClick={() => setSheet("doodle")} />
      </div>
      <input ref={photoInput} type="file" accept="image/*" multiple hidden onChange={(e) => { void onPhotos(e.target.files); e.target.value = ""; }} />
      <input ref={videoInput} type="file" accept="video/*" hidden onChange={(e) => { void onVideo(e.target.files); e.target.value = ""; }} />

      <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-borda bg-creme/95 px-4 pt-3 backdrop-blur pb-safe">
        <div className="mx-auto max-w-md pb-3">
          <FieldError>{error}</FieldError>
          <Button variant="coral" size="lg" className="mt-2 w-full" onClick={startSeal} disabled={pending || uploading}>
            {uploading ? <Loader2 aria-hidden="true" className="animate-spin" size={22} /> : <span aria-hidden="true">💌</span>}
            {uploading ? "Enviando anexos…" : "Lacrar cartinha"}
          </Button>
        </div>
      </div>

      <Sheet open={sheet === "stickers"} onClose={() => setSheet(null)} title={`Figurinhas (${stickers.length}/3)`}>
        <div className="grid grid-cols-4 gap-2">
          {STICKERS.map((s) => {
            const on = stickers.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => toggleSticker(s.id)}
                aria-pressed={on}
                disabled={!on && stickers.length >= 3}
                className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-2 disabled:opacity-40 ${on ? "border-tangerina bg-sol-claro" : "border-borda bg-white"}`}
              >
                <Sticker id={s.id} size={56} live={on} />
                <span className="text-[12px] font-bold leading-tight">{s.label}</span>
              </button>
            );
          })}
        </div>
        <Button variant="tangerina" size="md" className="mt-4 w-full" onClick={() => setSheet(null)}>
          Pronto
        </Button>
      </Sheet>

      <Sheet open={sheet === "gift"} onClose={() => setSheet(null)} title="Escolha um presentinho">
        <p className="mb-3 text-[15px] text-ameixa-2">Um mimo virtual (e meio bobo) que seu amigo vai desembrulhar na revelação.</p>
        <div className="grid grid-cols-2 gap-2">
          {GIFTS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setGift(gift === g.id ? null : g.id);
                setSheet(null);
              }}
              aria-pressed={gift === g.id}
              className={`flex items-center gap-2 rounded-2xl border-2 p-3 text-left ${gift === g.id ? "border-tangerina bg-sol-claro" : "border-borda bg-white"}`}
            >
              <GiftArt id={g.id} size={40} />
              <span className="text-[14px] font-bold leading-tight">{g.name}</span>
            </button>
          ))}
        </div>
      </Sheet>

      <Sheet open={sheet === "doodle"} onClose={() => setSheet(null)} title="Faça um rabisco">
        {sheet === "doodle" && (
          <DoodlePad
            onDone={(blob) => {
              setSheet(null);
              void addFile(blob, "doodle", URL.createObjectURL(blob));
            }}
          />
        )}
      </Sheet>

      <Sheet open={sheet === "audio"} onClose={() => setSheet(null)} title="Recadinho de voz">
        {sheet === "audio" && (
          <AudioRecorder
            onDone={(blob) => {
              setSheet(null);
              void addFile(blob, "audio");
            }}
          />
        )}
      </Sheet>

      <Sheet open={sheet === "seal"} onClose={() => setSheet(null)} title="Escolha o selo do envelope">
        <p className="mb-3 text-[15px] text-ameixa-2">
          {teacher
            ? `Depois de lacrada, vai direto para a caixinha de ${recipient.name} e não dá mais para mudar. Tudo certo?`
            : "Depois de lacrada, nem você consegue ler de novo. Tudo certo?"}
        </p>
        <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Selo">
          {SEALS.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={seal === s}
              onClick={() => setSeal(s)}
              className={`flex aspect-square items-center justify-center rounded-full border-4 text-[34px] ${seal === s ? "border-sol-esc bg-sol" : "border-borda bg-white"}`}
            >
              {s}
            </button>
          ))}
        </div>
        <Button variant="coral" size="lg" className="mt-5 w-full" onClick={confirmSeal}>
          Lacrar e enviar
        </Button>
      </Sheet>

      <AnimatePresence>
        {phase === "sealing" && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-creme px-6 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Lacrando cartinha"
          >
            <SealingEnvelope seal={seal} />
            <p className="mt-8 font-display text-[24px] font-bold" aria-live="polite">
              {pending ? "Enviando…" : `Lacrando em ${Math.max(countdown, 0)}…`}
            </p>
            <Button variant="branco" size="lg" className="mt-6" onClick={undo} disabled={pending || countdown <= 0}>
              Desfazer
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function ToolButton({ icon, label, onClick, disabled, badge }: { icon: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; badge?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="relative flex flex-col items-center gap-1 rounded-2xl border-2 border-b-4 border-borda bg-white py-3 text-[13px] font-bold text-ameixa transition-transform active:translate-y-[2px] active:border-b-2 disabled:opacity-40"
    >
      <span className="[&>svg]:h-6 [&>svg]:w-6">{icon}</span>
      {label}
      {badge ? (
        <span className="absolute right-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-tangerina px-1 text-[12px] text-ameixa">{badge}</span>
      ) : null}
    </button>
  );
}

function SealingEnvelope({ seal }: { seal: string }) {
  return (
    <div className="relative h-48 w-64" aria-hidden="true">
      <motion.div
        className="paper paper-pautado absolute left-1/2 top-0 h-40 w-52 -translate-x-1/2 !p-0"
        initial={{ y: -40 }}
        animate={{ y: 60 }}
        transition={{ duration: 0.9, ease: "easeIn" }}
      />
      <svg viewBox="0 0 256 180" className="absolute bottom-0 left-0 h-40 w-64">
        <rect x="4" y="30" width="248" height="146" rx="18" fill="#ff8a3d" stroke="#c95a17" strokeWidth="5" />
        <path d="M8 168 L128 96 L248 168" fill="#ffb27a" stroke="#c95a17" strokeWidth="5" strokeLinejoin="round" />
      </svg>
      <motion.svg
        viewBox="0 0 256 100"
        className="absolute left-0 top-[52px] h-[62px] w-64 origin-top"
        initial={{ rotateX: 180 }}
        animate={{ rotateX: 0 }}
        transition={{ delay: 0.9, duration: 0.5 }}
      >
        <path d="M8 4 L128 92 L248 4 Z" fill="#ff9f5e" stroke="#c95a17" strokeWidth="5" strokeLinejoin="round" />
      </motion.svg>
      <motion.span
        className="absolute left-1/2 top-[110px] flex h-16 w-16 -translate-x-1/2 items-center justify-center rounded-full border-4 border-sol-esc bg-sol text-[30px]"
        initial={{ scale: 3, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 1.45, type: "spring", stiffness: 400, damping: 12 }}
      >
        {seal}
      </motion.span>
    </div>
  );
}
