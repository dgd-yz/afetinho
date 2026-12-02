"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { giftById, stickerById } from "@/lib/content";
import { AnimatedEmoji } from "./emoji";
import { Avatar } from "./ui";
import { vibrate } from "./confetti";

export type AttachmentView = { id: string; kind: "image" | "video" | "audio" | "doodle" | "paper"; status: string; hasThumb: boolean };

export type LetterData = {
  id: string;
  body: string;
  paper: string;
  stickers: string[];
  gift: string | null;
  seal: string | null;
  channel: "site" | "paper";
  attachments: AttachmentView[];
};

export function GiftBox({ giftId, interactive = true }: { giftId: string; interactive?: boolean }) {
  const g = giftById(giftId);
  const [open, setOpen] = useState(!interactive);
  if (!g) return null;
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          vibrate(40);
        }}
        className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-coral bg-[#fff0ef] p-3 text-left"
        aria-label="Abrir presentinho"
      >
        <span className="animate-shake text-[40px] leading-none" aria-hidden="true">
          🎁
        </span>
        <span className="font-display text-[18px] font-bold text-coral-esc">Tem um presentinho! Toque para abrir</span>
      </button>
    );
  }
  return (
    <motion.div
      initial={interactive ? { scale: 0.6, opacity: 0 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 15 }}
      className="flex items-center gap-3 rounded-2xl bg-sol-claro p-3"
    >
      <span className="text-[44px] leading-none" aria-hidden="true">
        {g.char}
      </span>
      <span>
        <span className="block font-display text-[18px] font-bold leading-tight">{g.name}</span>
        <span className="block text-[14px] text-ameixa-2">{g.desc}</span>
      </span>
    </motion.div>
  );
}

export function AttachmentList({ items }: { items: AttachmentView[] }) {
  if (!items.length) return null;
  return (
    <div className="mt-4 space-y-3">
      {items.map((a) => {
        const src = `/api/media/${a.id}`;
        if (a.status === "processing") {
          return (
            <p key={a.id} className="rounded-2xl bg-creme-2 p-3 text-[14px] font-semibold text-ameixa-2">
              ⏳ {a.kind === "video" ? "Vídeo" : "Áudio"} sendo preparado… volte em instantes.
            </p>
          );
        }
        if (a.kind === "video") {
          return <video key={a.id} src={src} poster={a.hasThumb ? `${src}?thumb=1` : undefined} controls playsInline preload="metadata" className="w-full rounded-2xl bg-black" />;
        }
        if (a.kind === "audio") {
          return (
            <div key={a.id} className="rounded-2xl bg-white/70 p-2">
              <p className="mb-1 px-1 text-[13px] font-bold text-ameixa-2">🎙️ Recadinho de voz</p>
              <audio src={src} controls preload="metadata" className="w-full" />
            </div>
          );
        }
        return (
          <figure key={a.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={a.kind === "doodle" ? "Rabisco desenhado para você" : a.kind === "paper" ? "Foto da cartinha escrita no papel" : "Foto anexada"} loading="lazy" className="w-full rounded-2xl border-2 border-white bg-white" />
            {a.kind === "paper" && <figcaption className="mt-1 text-[13px] font-bold text-ameixa-2">📝 Cartinha escrita no papel</figcaption>}
          </figure>
        );
      })}
    </div>
  );
}

export function LetterView({
  letter,
  title,
  from,
  giftInteractive = true,
}: {
  letter: LetterData;
  title?: string;
  from?: { name: string; avatar: string; color: string } | null;
  giftInteractive?: boolean;
}) {
  return (
    <article className={`paper paper-${letter.paper} relative p-5 shadow-[0_4px_0_rgb(59_31_43/0.10)]`}>
      {letter.seal && (
        <span className="absolute -right-2 -top-3 flex h-12 w-12 rotate-12 items-center justify-center rounded-full border-4 border-[#d49a00] bg-sol text-[22px]" aria-hidden="true">
          {letter.seal}
        </span>
      )}
      {(title || from) && (
        <header className="mb-2 flex items-center gap-2 font-sans">
          {from && <Avatar emoji={from.avatar} color={from.color} size={32} />}
          <span className="text-[14px] font-extrabold uppercase tracking-wide text-ameixa-2">{from ? `De: ${from.name}` : title}</span>
        </header>
      )}
      {letter.channel === "paper" && (
        <p className="mb-2 inline-block -rotate-2 rounded-lg border-2 border-coral px-2 font-sans text-[13px] font-extrabold uppercase text-coral-esc">escrita no papel</p>
      )}
      <p className="whitespace-pre-wrap">{letter.body}</p>
      {letter.stickers.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-3">
          {letter.stickers.map((id, i) => {
            const s = stickerById(id);
            if (!s) return null;
            return (
              <span key={id} className="flex flex-col items-center" style={{ transform: `rotate(${[-6, 4, -2][i % 3]}deg)` }}>
                <AnimatedEmoji code={s.code} char={s.char} size={72} label={s.label} />
                <span className="rounded-full bg-white px-2 font-sans text-[12px] font-extrabold">{s.label}</span>
              </span>
            );
          })}
        </div>
      )}
      {letter.gift && (
        <div className="mt-4 font-sans">
          <GiftBox giftId={letter.gift} interactive={giftInteractive} />
        </div>
      )}
      <div className="font-sans">
        <AttachmentList items={letter.attachments} />
      </div>
    </article>
  );
}
