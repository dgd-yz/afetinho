"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Avatar } from "./ui";
import { fireConfetti, vibrate } from "./confetti";

/** Caixa de presente que treme e, ao tocar, revela o nome do amigo do afeto. */
export function GiftReveal({
  name,
  avatar,
  color,
  intro = "Toque no presente para descobrir quem você tirou!",
  onRevealed,
}: {
  name: string;
  avatar: string;
  color: string;
  intro?: string;
  onRevealed?: () => void;
}) {
  const [open, setOpen] = useState(false);

  function reveal() {
    if (open) return;
    setOpen(true);
    vibrate([40, 60, 80]);
    setTimeout(() => fireConfetti(true), 350);
    onRevealed?.();
  }

  return (
    <div className="flex flex-col items-center text-center">
      <AnimatePresence mode="wait">
        {!open ? (
          <motion.div key="box" exit={{ scale: 1.4, opacity: 0, rotate: 8 }} transition={{ duration: 0.35 }} className="flex flex-col items-center">
            <p className="mb-6 max-w-xs text-[17px] font-semibold text-ameixa-2">{intro}</p>
            <button
              type="button"
              onClick={reveal}
              aria-label="Abrir o presente e ver quem você tirou"
              className="relative h-48 w-48 animate-shake rounded-3xl focus-visible:outline-offset-8"
            >
              <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
                <rect x="28" y="84" width="144" height="100" rx="14" fill="#f0504c" stroke="#b82c28" strokeWidth="5" />
                <rect x="88" y="84" width="24" height="100" fill="#ffc93c" />
                <rect x="18" y="60" width="164" height="34" rx="10" fill="#ff7a75" stroke="#b82c28" strokeWidth="5" />
                <rect x="88" y="60" width="24" height="34" fill="#ffc93c" />
                <path d="M100 60 C70 20 40 40 62 58 Z" fill="#ffc93c" stroke="#d49a00" strokeWidth="4" />
                <path d="M100 60 C130 20 160 40 138 58 Z" fill="#ffc93c" stroke="#d49a00" strokeWidth="4" />
                <circle cx="100" cy="60" r="10" fill="#ffc93c" stroke="#d49a00" strokeWidth="4" />
              </svg>
            </button>
            <p className="mt-5 font-display text-[18px] font-bold text-coral">Toque para abrir 🎁</p>
          </motion.div>
        ) : (
          <motion.div
            key="name"
            initial={{ scale: 0.3, opacity: 0, rotate: -10 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 14 }}
            className="flex flex-col items-center"
            role="status"
          >
            <p className="font-display text-[18px] font-bold text-ameixa-2">Seu amigo do afeto é…</p>
            <Avatar emoji={avatar} color={color} size={112} className="mt-4" />
            <p className="mt-4 font-display text-[34px] font-extrabold leading-tight">{name}</p>
            <p className="mt-3 max-w-xs rounded-2xl bg-sol-claro px-4 py-2 text-[15px] font-bold">🤫 Segredo absoluto! Não conta pra ninguém.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
