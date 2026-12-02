"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight, Loader2 } from "lucide-react";
import { finishOnboarding, markDrawSeen, saveProfile } from "@/app/actions/student";
import { AVATARS, AVATAR_COLORS } from "@/lib/content";
import { Mascot, SpeechBubble } from "@/components/mascot";
import { Avatar, Button, FieldError } from "@/components/ui";
import { GiftReveal } from "@/components/gift-reveal";
import { InstallCard } from "@/components/install-card";
import { PushToggle } from "@/components/push-toggle";

type Props = {
  firstName: string;
  initial: { avatar: string; color: string; nickname: string };
  receiver: { name: string; avatar: string; color: string } | null;
  vapidKey: string | null;
  extraLimit: number;
};

const RULES = [
  { emoji: "✉️", title: "Uma cartinha por dia", text: "Todo dia de aula você escreve uma cartinha para o seu amigo do afeto. Pode ser pelo app ou no papel." },
  { emoji: "🤫", title: "Segredo absoluto", text: "Depois de lacrada, nem você consegue ler de novo. Ninguém lê nada até o Dia da Revelação." },
  { emoji: "🔥", title: "Ofensiva", text: "Escreva todo dia no prazo para a chama crescer. Esqueceu um dia? Dá pra recuperar depois." },
  { emoji: "🃏", title: "Cartinhas Coringa", text: "Você tem {n} cartinhas extras para mandar para QUALQUER colega da turma." },
  { emoji: "💛", title: "Clima de afeto", text: "É sobre amizade: elogios, incentivo, piadas do bem. O professor pode ler as cartinhas para cuidar da turma." },
];

export function Onboarding({ firstName, initial, receiver, vapidKey, extraLimit }: Props) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [avatar, setAvatar] = useState(initial.avatar);
  const [color, setColor] = useState(initial.color);
  const [nickname, setNickname] = useState(initial.nickname);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const total = 4;

  function next() {
    setError(null);
    if (step === 0) {
      start(async () => {
        const r = await saveProfile({ avatar, color, nickname });
        if (r.error) setError(r.error);
        else setStep(1);
      });
      return;
    }
    if (step < total - 1) setStep(step + 1);
    else
      start(async () => {
        await finishOnboarding();
        router.push("/inicio");
      });
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-safe">
      <div className="flex items-center gap-2 pt-5" aria-label={`Passo ${step + 1} de ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <div key={i} className="h-3 flex-1 overflow-hidden rounded-full bg-creme-2">
            <motion.div className="h-full rounded-full bg-tangerina" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.4 }} />
          </div>
        ))}
      </div>

      <div className="flex-1 py-6">
        {step === 0 && (
          <section aria-labelledby="t0">
            <div className="flex items-center gap-3">
              <Mascot mood="excited" size={84} />
              <SpeechBubble>
                Oi, {firstName}! Eu sou o <b>Afetinho</b> 💌 Bora montar seu perfil?
              </SpeechBubble>
            </div>
            <h1 id="t0" className="mt-6 font-display text-[26px] font-extrabold leading-tight">
              Escolha seu bichinho
            </h1>
            <div className="mt-4 flex justify-center">
              <Avatar emoji={avatar} color={color} size={96} />
            </div>
            <fieldset className="mt-4">
              <legend className="sr-only">Avatar</legend>
              <div className="grid grid-cols-6 gap-2">
                {AVATARS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAvatar(a)}
                    aria-pressed={avatar === a}
                    aria-label={`Avatar ${a}`}
                    className={`aspect-square rounded-2xl border-2 text-[28px] transition-transform active:scale-90 ${avatar === a ? "border-tangerina bg-sol-claro" : "border-borda bg-white"}`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="mt-4">
              <legend className="font-display text-[18px] font-bold">Cor de fundo</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    aria-pressed={color === c}
                    aria-label={`Cor ${c}`}
                    className={`h-11 w-11 rounded-full border-4 ${color === c ? "border-ameixa" : "border-white"}`}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </fieldset>
            <label htmlFor="apelido" className="mt-5 block font-display text-[18px] font-bold">
              Como a turma te chama?
            </label>
            <input
              id="apelido"
              value={nickname}
              maxLength={24}
              onChange={(e) => setNickname(e.target.value)}
              className="mt-1.5 block w-full rounded-2xl border-2 border-borda bg-white px-4 py-3 text-[18px] font-bold focus:border-tangerina focus:outline-none"
            />
          </section>
        )}

        {step === 1 && (
          <section aria-labelledby="t1">
            <div className="flex items-center gap-3">
              <Mascot mood="wink" size={84} />
              <SpeechBubble>Bem simples! Olha as regrinhas:</SpeechBubble>
            </div>
            <h1 id="t1" className="sr-only">
              Regras
            </h1>
            <ul className="mt-5 space-y-3">
              {RULES.map((r, i) => (
                <motion.li
                  key={r.title}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="flex gap-3 rounded-3xl border-2 border-borda bg-white p-4"
                >
                  <span className="text-[30px] leading-none" aria-hidden="true">
                    {r.emoji}
                  </span>
                  <div>
                    <h2 className="font-display text-[19px] font-bold leading-tight">{r.title}</h2>
                    <p className="mt-1 text-[15px] text-ameixa-2">{r.text.replace("{n}", String(extraLimit))}</p>
                  </div>
                </motion.li>
              ))}
            </ul>
          </section>
        )}

        {step === 2 && (
          <section aria-labelledby="t2" className="flex flex-col items-center pt-4">
            <h1 id="t2" className="mb-6 text-center font-display text-[28px] font-extrabold">
              O sorteio!
            </h1>
            {receiver ? (
              <GiftReveal name={receiver.name} avatar={receiver.avatar} color={receiver.color} onRevealed={() => void markDrawSeen()} />
            ) : (
              <div className="flex flex-col items-center text-center">
                <Mascot mood="sleepy" size={130} />
                <p className="mt-4 max-w-xs text-[17px] font-semibold">
                  O professor ainda não fez o sorteio. Assim que fizer, você descobre quem tirou aqui no app 🎁
                </p>
              </div>
            )}
          </section>
        )}

        {step === 3 && (
          <section aria-labelledby="t3" className="space-y-5">
            <div className="flex items-center gap-3">
              <Mascot mood="excited" size={84} />
              <SpeechBubble>Último passo! Me deixa te lembrar de escrever (só nos dias de aula, prometo).</SpeechBubble>
            </div>
            <h1 id="t3" className="sr-only">
              Instalar e ativar lembretes
            </h1>
            <InstallCard showWhenInstalled />
            <div className="rounded-3xl border-2 border-borda bg-white p-4">
              <h2 className="mb-3 font-display text-[20px] font-bold">Lembretes diários 🔔</h2>
              <PushToggle vapidKey={vapidKey} />
            </div>
          </section>
        )}
      </div>

      <div className="sticky bottom-0 bg-creme pb-6 pt-2 pb-safe">
        <FieldError>{error}</FieldError>
        <div className="mt-2 flex gap-3">
          {step > 0 && (
            <Button variant="branco" size="lg" onClick={() => setStep(step - 1)} disabled={pending}>
              Voltar
            </Button>
          )}
          <Button variant={step === total - 1 ? "coral" : "tangerina"} size="lg" className="flex-1" onClick={next} disabled={pending}>
            {pending ? <Loader2 aria-hidden="true" className="animate-spin" size={22} /> : null}
            {step === total - 1 ? "Bora começar!" : "Continuar"}
            {!pending && step < total - 1 && <ArrowRight aria-hidden="true" size={22} />}
          </Button>
        </div>
      </div>
    </main>
  );
}
