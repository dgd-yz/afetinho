import type { Metadata } from "next";
import { requireStudent } from "@/lib/auth";
import { loadStudentState } from "@/lib/game";
import { Mascot, SpeechBubble } from "@/components/mascot";
import { ButtonLink, Card } from "@/components/ui";
import { EnvelopeStack } from "./envelope-stack";

export const metadata: Metadata = { title: "Caixinha" };

export default async function CaixinhaPage() {
  const user = await requireStudent();
  const s = await loadStudentState(user);
  const revealed = s.phase === "revealed";
  const showCount = s.game.settings.showInboxCount;
  return (
    <main className="py-4">
      <h1 className="font-display text-[30px] font-extrabold">Sua caixinha</h1>
      {revealed ? (
        <div className="mt-6 flex flex-col items-center text-center">
          <Mascot mood="excited" size={120} />
          <p className="mt-3 font-display text-[22px] font-bold">Suas cartinhas foram liberadas!</p>
          <ButtonLink href="/revelacao" variant="coral" size="lg" className="mt-5 w-full">
            Abrir minhas cartinhas 🎁
          </ButtonLink>
        </div>
      ) : (
        <>
          <p className="mt-1 text-[15px] text-ameixa-2">As cartinhas que você recebe ficam lacradas aqui até o Dia da Revelação.</p>
          <EnvelopeStack count={showCount ? s.receivedCount : null} />
          <Card className="mt-6">
            <h2 className="font-display text-[20px] font-bold">Que você enviou</h2>
            <p className="mt-1 text-[15px] text-ameixa-2">
              Você já lacrou <b className="text-ameixa">{s.sentCount}</b> {s.sentCount === 1 ? "cartinha" : "cartinhas"}. Lacradas são lacradas: nem você consegue reler 🤐
            </p>
          </Card>
          <div className="mt-6 flex items-center gap-3">
            <Mascot mood="wink" size={70} />
            <SpeechBubble className="flex-1">Curioso(a)? Eu também! Mas só abre no Dia da Revelação 😏</SpeechBubble>
          </div>
        </>
      )}
    </main>
  );
}
