"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { setReaction } from "@/app/actions/student";
import { REACTIONS, REACTION_ART } from "@/lib/content";
import type { LetterRow } from "@/lib/letters";
import { dayLabel } from "@/lib/time";
import { LetterView } from "@/components/letter-view";
import { ReactionArt } from "@/components/fluent";
import { Avatar, Button } from "@/components/ui";
import { Mascot } from "@/components/mascot";
import { fireConfetti, vibrate } from "@/components/confetti";

type Person = { id: string; name: string; avatar: string; color: string };
type Stage = "intro" | "stories" | "who" | "extras" | "teacher" | "all";

const SEEN_KEY = "afeto:revelacao-vista";

export function RevealExperience({ giver, received, sent }: { giver: Person | null; received: LetterRow[]; sent: LetterRow[] }) {
  const dailies = received.filter((l) => l.kind === "daily" && l.sender.id === giver?.id);
  const extras = received.filter((l) => l.kind !== "teacher" && !(l.kind === "daily" && l.sender.id === giver?.id));
  // a cartinha do professor fecha a revelação
  const fromTeacher = received.filter((l) => l.kind === "teacher");
  const afterExtras: Stage = fromTeacher.length ? "teacher" : "all";
  const [stage, setStage] = useState<Stage>("intro");
  const [idx, setIdx] = useState(0);
  const [reactions, setReactions] = useState<Record<string, string | null>>(() => Object.fromEntries(received.map((l) => [l.id, l.reaction])));

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- quem já viu a revelação vai direto para a lista
      if (localStorage.getItem(SEEN_KEY)) setStage("all");
    } catch {}
  }, []);

  function finishStories() {
    setStage("who");
  }

  function go(n: number) {
    if (n < 0) return;
    if (n >= dailies.length) return finishStories();
    vibrate(15);
    setIdx(n);
  }

  if (stage === "intro") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
        <Mascot mood="excited" size={110} />
        <h1 className="mt-4 font-display text-[34px] font-extrabold leading-tight">Chegou o Dia da Revelação!</h1>
        <p className="mt-2 text-[18px] font-semibold text-ameixa-2">
          Sua caixinha tem <b className="text-coral-esc">{received.length}</b> {received.length === 1 ? "cartinha" : "cartinhas"} 💌
        </p>
        <button
          type="button"
          onClick={() => {
            vibrate([30, 40, 60]);
            fireConfetti();
            setStage(dailies.length ? "stories" : "who");
          }}
          className="mt-10 animate-shake text-[120px] leading-none"
          aria-label="Abrir minhas cartinhas"
        >
          🎁
        </button>
        <p className="mt-4 font-display text-[20px] font-bold text-coral">Toque para abrir</p>
      </main>
    );
  }

  if (stage === "stories") {
    const l = dailies[idx];
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-6 pt-safe">
        <div className="flex gap-1 pt-4" aria-hidden="true">
          {dailies.map((_, i) => (
            <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-borda">
              <span className={`block h-full rounded-full bg-coral transition-[width] duration-300 ${i <= idx ? "w-full" : "w-0"}`} />
            </span>
          ))}
        </div>
        <p className="mt-3 text-center font-display text-[18px] font-bold" aria-live="polite">
          Cartinha {idx + 1} de {dailies.length} · {l.day ? dayLabel(l.day) : ""}
        </p>
        <div className="relative mt-3 flex-1">
          <AnimatePresence mode="wait">
            <motion.div key={l.id} initial={{ x: 60, opacity: 0, rotate: 2 }} animate={{ x: 0, opacity: 1, rotate: 0 }} exit={{ x: -60, opacity: 0, rotate: -2 }} transition={{ type: "spring", stiffness: 260, damping: 24 }}>
              <LetterView letter={l} title="Do seu amigo do afeto 🤫" />
              <Reactions id={l.id} value={reactions[l.id]} onChange={(e) => setReactions((r) => ({ ...r, [l.id]: e }))} />
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mt-4 flex gap-3">
          <Button variant="branco" size="lg" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label="Cartinha anterior">
            <ChevronLeft aria-hidden="true" size={24} />
          </Button>
          <Button variant="coral" size="lg" className="flex-1" onClick={() => go(idx + 1)}>
            {idx === dailies.length - 1 ? "Quem escreveu?" : "Próxima"} <ChevronRight aria-hidden="true" size={24} />
          </Button>
        </div>
      </main>
    );
  }

  if (stage === "who") {
    return (
      <WhoReveal
        giver={giver}
        count={dailies.length}
        onNext={() => {
          try {
            localStorage.setItem(SEEN_KEY, "1");
          } catch {}
          setStage(extras.length ? "extras" : afterExtras);
        }}
      />
    );
  }

  if (stage === "extras") {
    return (
      <main className="mx-auto min-h-dvh max-w-md px-4 pb-10 pt-safe">
        <h1 className="pt-6 text-center font-display text-[28px] font-extrabold leading-tight">E teve mais gente mandando carinho! 🃏</h1>
        <p className="mt-1 text-center text-[16px] text-ameixa-2">{extras.every((l) => l.kind === "extra") ? "Cartinhas Coringa que você recebeu:" : "Outras cartinhas que você recebeu:"}</p>
        <div className="mt-5 space-y-5">
          {extras.map((l) => (
            <div key={l.id}>
              <LetterView letter={l} from={l.sender} />
              <Reactions id={l.id} value={reactions[l.id]} onChange={(e) => setReactions((r) => ({ ...r, [l.id]: e }))} />
            </div>
          ))}
        </div>
        <Button variant="coral" size="lg" className="mt-8 w-full" onClick={() => setStage(afterExtras)}>
          {fromTeacher.length ? "Tem mais uma! 💛" : "Ver tudo junto"}
        </Button>
      </main>
    );
  }

  if (stage === "teacher") {
    return (
      <main className="mx-auto min-h-dvh max-w-md px-4 pb-10 pt-safe">
        <div className="flex flex-col items-center pt-6 text-center">
          <Mascot mood="excited" size={90} />
          <h1 className="mt-2 font-display text-[28px] font-extrabold leading-tight">E pra fechar, uma cartinha especial 💛</h1>
          <p className="mt-1 text-[16px] text-ameixa-2">Quem escreveu foi {fromTeacher[0].sender.name}.</p>
        </div>
        <div className="mt-5 space-y-5">
          {fromTeacher.map((l) => (
            <div key={l.id}>
              <LetterView letter={l} from={l.sender} />
              <Reactions id={l.id} value={reactions[l.id]} onChange={(e) => setReactions((r) => ({ ...r, [l.id]: e }))} />
            </div>
          ))}
        </div>
        <Button variant="coral" size="lg" className="mt-8 w-full" onClick={() => setStage("all")}>
          Ver tudo junto
        </Button>
      </main>
    );
  }

  return <AllLetters received={received} sent={sent} giver={giver} reactions={reactions} setReactions={setReactions} onReplay={() => { setIdx(0); setStage("intro"); }} />;
}

function Reactions({ id, value, onChange }: { id: string; value: string | null | undefined; onChange: (e: string) => void }) {
  const [, start] = useTransition();
  return (
    <div className="mt-3 flex items-center justify-center gap-1.5" role="group" aria-label="Reagir à cartinha">
      {REACTIONS.map((e) => (
        <button
          key={e}
          type="button"
          aria-pressed={value === e}
          aria-label={`Reagir com ${REACTION_ART[e]?.label ?? e}`}
          onClick={() => {
            onChange(e);
            vibrate(15);
            start(async () => {
              await setReaction(id, e);
            });
          }}
          className={`flex h-12 w-12 items-center justify-center rounded-full border-2 transition-transform active:scale-90 ${value === e ? "scale-110 border-tangerina bg-sol-claro" : "border-borda bg-white"}`}
        >
          <ReactionArt emoji={e} size={30} className={value === e ? "animate-pop" : ""} />
        </button>
      ))}
    </div>
  );
}

function WhoReveal({ giver, count, onNext }: { giver: Person | null; count: number; onNext: () => void }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      setShown(true);
      vibrate([60, 40, 120]);
      fireConfetti(true);
    }, 2600);
    return () => clearTimeout(t);
  }, []);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <h1 className="font-display text-[28px] font-extrabold leading-tight">{count === 1 ? "Quem escreveu essa cartinha?" : count ? `Quem escreveu essas ${count} cartinhas?` : "Quem era seu amigo do afeto?"}</h1>
      <div className="relative mt-10 h-64 w-56 [perspective:900px]" aria-live="polite">
        <motion.div className="relative h-full w-full [transform-style:preserve-3d]" animate={{ rotateY: shown ? 180 : 0 }} transition={{ duration: 0.8, ease: "easeInOut" }}>
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl border-b-8 border-coral-esc bg-coral text-white [backface-visibility:hidden]">
            <span className="font-display text-[90px] font-extrabold leading-none">?</span>
            {!shown && (
              <span className="mt-2 flex gap-1" aria-label="Suspense…">
                {[0, 1, 2].map((i) => (
                  <motion.span key={i} className="block h-3 w-3 rounded-full bg-white" animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.15 }} />
                ))}
              </span>
            )}
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl border-b-8 border-sol-esc bg-sol px-3 [backface-visibility:hidden] [transform:rotateY(180deg)]">
            {giver ? (
              <>
                <Avatar emoji={giver.avatar} color={giver.color} size={100} />
                <span className="mt-3 font-display text-[26px] font-extrabold leading-tight">{giver.name}</span>
              </>
            ) : (
              <span className="font-display text-[22px] font-bold">Mistério total 🤷</span>
            )}
          </div>
        </motion.div>
      </div>
      {shown && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-8 w-full">
          <p className="text-[18px] font-semibold">{giver ? "Corre lá dar um abraço de agradecimento! 🤗" : ""}</p>
          <Button variant="coral" size="lg" className="mt-6 w-full" onClick={onNext}>
            Continuar
          </Button>
        </motion.div>
      )}
    </main>
  );
}

function AllLetters({
  received,
  sent,
  giver,
  reactions,
  setReactions,
  onReplay,
}: {
  received: LetterRow[];
  sent: LetterRow[];
  giver: Person | null;
  reactions: Record<string, string | null>;
  setReactions: React.Dispatch<React.SetStateAction<Record<string, string | null>>>;
  onReplay: () => void;
}) {
  const [tab, setTab] = useState<"recebidas" | "enviadas">("recebidas");
  const list = tab === "recebidas" ? received : sent;
  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-10 pt-safe">
      <header className="flex items-center gap-3 py-4">
        <Link href="/inicio" aria-label="Voltar ao início" className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-borda bg-white">
          <ArrowLeft aria-hidden="true" size={22} />
        </Link>
        <h1 className="flex-1 font-display text-[24px] font-extrabold">Minhas cartinhas</h1>
        <Button variant="branco" size="sm" onClick={onReplay} aria-label="Rever a revelação">
          <RotateCcw aria-hidden="true" size={18} />
        </Button>
      </header>
      {giver && (
        <div className="flex items-center gap-3 rounded-3xl border-2 border-sol-esc bg-sol-claro p-3">
          <Avatar emoji={giver.avatar} color={giver.color} size={48} />
          <p className="text-[15px] font-bold">
            Seu amigo do afeto era <span className="font-display text-[18px]">{giver.name}</span> 💛
          </p>
        </div>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-creme-2 p-1" role="tablist" aria-label="Cartinhas">
        {(["recebidas", "enviadas"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`rounded-xl py-2.5 font-display text-[17px] font-bold ${tab === t ? "bg-white shadow-[0_2px_0_rgb(59_31_43/0.1)]" : "text-ameixa-2"}`}
          >
            {t === "recebidas" ? `Recebidas (${received.length})` : `Que eu escrevi (${sent.length})`}
          </button>
        ))}
      </div>
      <div className="mt-5 space-y-6" role="tabpanel">
        {list.length === 0 && <p className="rounded-2xl bg-white p-4 text-center font-semibold text-ameixa-2">Nenhuma cartinha por aqui.</p>}
        {list.map((l) => (
          <div key={l.id}>
            <p className="mb-2 text-[13px] font-extrabold uppercase tracking-wide text-ameixa-2">
              {l.kind === "extra" ? "Cartinha Coringa" : l.kind === "teacher" ? "Cartinha especial 💛" : l.day ? dayLabel(l.day) : ""}
              {tab === "enviadas" && <> · para {l.recipient.name}</>}
            </p>
            <LetterView letter={l} from={tab === "recebidas" ? l.sender : null} giftInteractive={false} />
            {tab === "recebidas" ? (
              <Reactions id={l.id} value={reactions[l.id]} onChange={(e) => setReactions((r) => ({ ...r, [l.id]: e }))} />
            ) : (
              l.reaction && (
                <p className="mt-2 flex items-center justify-center gap-2 text-[15px] font-bold">
                  Reação recebida: <ReactionArt emoji={l.reaction} size={30} />
                  <span className="sr-only">{REACTION_ART[l.reaction]?.label ?? l.reaction}</span>
                </p>
              )
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
