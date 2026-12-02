"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { vibrate } from "@/components/confetti";

/** Pilha de envelopes lacrados. Tocar faz tremer — e nada abre 😏 */
export function EnvelopeStack({ count }: { count: number | null }) {
  const [shakes, setShakes] = useState(0);
  const shown = Math.min(count ?? 3, 7);
  return (
    <div className="mt-6 flex flex-col items-center">
      <motion.button
        type="button"
        key={shakes}
        animate={shakes ? { rotate: [0, -6, 6, -4, 4, 0] } : undefined}
        transition={{ duration: 0.5 }}
        onClick={() => {
          setShakes((n) => n + 1);
          vibrate(20);
        }}
        aria-label={count === null ? "Envelopes lacrados" : `${count} ${count === 1 ? "cartinha lacrada" : "cartinhas lacradas"}`}
        className="relative h-56 w-64"
      >
        {Array.from({ length: Math.max(shown, 1) }, (_, i) => (
          <svg
            key={i}
            viewBox="0 0 200 130"
            className="absolute left-1/2 w-52 -translate-x-1/2"
            style={{ bottom: i * 14, transform: `translateX(-50%) rotate(${[-4, 3, -2, 5, -3, 2, -5][i]}deg)`, opacity: count === 0 ? 0.35 : 1 }}
            aria-hidden="true"
          >
            <rect x="4" y="4" width="192" height="122" rx="14" fill={i % 2 ? "#ffb27a" : "#ff8a3d"} stroke="#c95a17" strokeWidth="4" />
            <path d="M8 10 L100 74 L192 10" fill="none" stroke="#c95a17" strokeWidth="4" strokeLinejoin="round" />
            <circle cx="100" cy="74" r="13" fill="#ffc93c" stroke="#d49a00" strokeWidth="3" />
          </svg>
        ))}
      </motion.button>
      {count !== null && (
        <p className="mt-2 text-center font-display text-[24px] font-bold">
          {count === 0 ? "Ainda nenhuma por aqui… mas elas vêm!" : `${count} ${count === 1 ? "cartinha esperando" : "cartinhas esperando"} 🎁`}
        </p>
      )}
      {shakes > 0 && (
        <p className="mt-1 text-[15px] font-bold text-coral-esc" aria-live="polite">
          {["Tá lacrado! 🔒", "Não adianta sacudir 😂", "Paciência, jovem padawan…", "Só no Dia da Revelação!"][shakes % 4]}
        </p>
      )}
    </div>
  );
}
