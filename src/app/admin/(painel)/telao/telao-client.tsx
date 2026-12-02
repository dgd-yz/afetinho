"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";
import { Avatar } from "@/components/ui";
import { Mascot } from "@/components/mascot";
import { fireConfetti } from "@/components/confetti";
import { firstName } from "@/lib/rules";

type Person = { name: string; avatar: string; color: string };
export type TelaoPair = { receiver: Person; giver: Person; letters: number };

export function Telao({ pairs }: { pairs: TelaoPair[] }) {
  const ref = useRef<HTMLDivElement>(null);
  // passo par = pergunta, ímpar = resposta; último passo = encerramento
  const [step, setStep] = useState(-1);
  const [full, setFull] = useState(false);
  const total = pairs.length * 2;
  const idx = Math.floor(step / 2);
  const revealed = step % 2 === 1;
  const pair = step >= 0 && step < total ? pairs[idx] : null;

  const next = useCallback(() => setStep((s) => Math.min(s + 1, total)), [total]);
  const prev = useCallback(() => setStep((s) => Math.max(s - 1, -1)), []);

  useEffect(() => {
    if (revealed) fireConfetti(true);
    if (step === total) fireConfetti(true);
  }, [revealed, step, total]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
      if (e.key === " " || e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        prev();
      }
    };
    const onFs = () => setFull(!!document.fullscreenElement);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [next, prev]);

  function toggleFull() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void ref.current?.requestFullscreen?.();
  }

  return (
    <div
      ref={ref}
      className="relative flex min-h-[70vh] flex-col overflow-hidden rounded-3xl bg-gradient-to-br from-tangerina via-coral to-lilas text-white [&:fullscreen]:rounded-none"
    >
      <div className="flex items-center justify-between p-4">
        <span className="rounded-full bg-white/20 px-3 py-1 text-[15px] font-bold" aria-live="polite">
          {step < 0 ? "Pronto?" : step >= total ? "Fim 💛" : `${idx + 1} de ${pairs.length}`}
        </span>
        <button type="button" onClick={toggleFull} className="flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 font-bold hover:bg-white/30">
          {full ? <Minimize2 aria-hidden="true" size={18} /> : <Maximize2 aria-hidden="true" size={18} />}
          {full ? "Sair da tela cheia" : "Tela cheia"}
        </button>
      </div>

      {/* Clicar no palco também avança (atalho de mouse); os botões abaixo e o teclado são o caminho acessível. */}
      <div onClick={next} aria-live="polite" className="flex flex-1 cursor-pointer select-none flex-col items-center justify-center px-6 pb-10 text-center">
        <AnimatePresence mode="wait">
          {step < 0 && (
            <motion.div key="intro" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center">
              <Mascot mood="excited" size={180} />
              <h2 className="mt-6 font-display text-[clamp(40px,7vw,96px)] font-extrabold leading-none drop-shadow">Dia da Revelação!</h2>
              <p className="mt-4 text-[clamp(18px,2.4vw,32px)] font-bold opacity-90">Toque ou aperte espaço para começar</p>
            </motion.div>
          )}

          {pair && (
            <motion.div key={idx} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -40 }} className="flex w-full max-w-5xl flex-col items-center">
              <div className="flex items-center gap-4">
                <Avatar emoji={pair.receiver.avatar} color={pair.receiver.color} size={96} />
                <p className="text-left font-display text-[clamp(26px,4vw,56px)] font-extrabold leading-tight">
                  O amigo do afeto de
                  <br />
                  <span className="text-sol-claro">{pair.receiver.name}</span> era…
                </p>
              </div>
              <div className="mt-10 flex min-h-[260px] items-center justify-center">
                {!revealed ? (
                  <motion.div animate={{ rotate: [0, -6, 6, -6, 6, 0] }} transition={{ repeat: Infinity, duration: 1.1, repeatDelay: 0.4 }} className="text-[clamp(120px,16vw,220px)]" aria-hidden="true">
                    🎁
                  </motion.div>
                ) : (
                  <motion.div initial={{ scale: 0.3, rotate: -10, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 14 }} className="flex flex-col items-center">
                    <Avatar emoji={pair.giver.avatar} color={pair.giver.color} size={170} className="ring-8 ring-white/60" />
                    <p className="mt-5 font-display text-[clamp(44px,7vw,104px)] font-extrabold leading-none drop-shadow-lg">{pair.giver.name}</p>
                    <p className="mt-3 text-[clamp(18px,2.4vw,30px)] font-bold opacity-90">
                      {pair.letters > 0 ? `${pair.letters} cartinha${pair.letters > 1 ? "s" : ""} de carinho 💌` : `Um abraço de ${firstName(pair.giver.name)} 🤗`}
                    </p>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}

          {step >= total && (
            <motion.div key="fim" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center">
              <Mascot mood="proud" size={180} />
              <h2 className="mt-6 font-display text-[clamp(40px,7vw,96px)] font-extrabold leading-none drop-shadow">Obrigado, turma! 💛</h2>
              <p className="mt-4 text-[clamp(18px,2.4vw,32px)] font-bold opacity-90">Abram o app para ler todas as cartinhas.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex justify-between p-4">
        <button type="button" onClick={prev} disabled={step < 0} className="flex items-center gap-1 rounded-full bg-white/20 px-4 py-2 font-bold hover:bg-white/30 disabled:opacity-40">
          <ChevronLeft aria-hidden="true" size={20} /> Voltar
        </button>
        <button type="button" onClick={next} disabled={step >= total} className="flex items-center gap-1 rounded-full bg-white px-5 py-2 font-bold text-coral-esc hover:bg-white/90 disabled:opacity-40">
          {revealed || step < 0 ? "Próximo" : "Revelar"} <ChevronRight aria-hidden="true" size={20} />
        </button>
      </div>
    </div>
  );
}
