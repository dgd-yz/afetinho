"use client";

import { useState } from "react";
import { markDrawSeen } from "@/app/actions/student";
import { GiftReveal } from "@/components/gift-reveal";
import { ButtonLink } from "@/components/ui";

export function SorteioClient({ receiver }: { receiver: { name: string; avatar: string; color: string } }) {
  const [done, setDone] = useState(false);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-5 py-10">
      <h1 className="mb-8 text-center font-display text-[30px] font-extrabold">O sorteio aconteceu! 🎉</h1>
      <GiftReveal
        {...receiver}
        onRevealed={() => {
          setDone(true);
          void markDrawSeen();
        }}
      />
      {done && (
        <ButtonLink href="/inicio" variant="coral" size="lg" className="mt-10 w-full animate-float-up" style={{ animationDelay: "900ms" }}>
          Bora escrever!
        </ButtonLink>
      )}
    </main>
  );
}
