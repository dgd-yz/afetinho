import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Gift, History, PenLine, Sparkles } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { hasPush, leaderboard, loadStudentState } from "@/lib/game";
import { firstName } from "@/lib/rules";
import { dayLabel, ddmm, weekdayName } from "@/lib/time";
import { Mascot, SpeechBubble, type MascotMood } from "@/components/mascot";
import { Avatar, ButtonLink, Card, Pill } from "@/components/ui";
import { Trail } from "@/components/trail";
import { InstallCard } from "@/components/install-card";
import { PushToggle } from "@/components/push-toggle";

export const metadata: Metadata = { title: "Início" };

export default async function InicioPage() {
  const user = await requireStudent();
  const s = await loadStudentState(user);
  if (s.phase !== "setup" && s.receiver && !user.drawSeenAt) redirect("/sorteio");

  const me = user.nickname ?? firstName(user.name);
  const amigo = s.receiver ? (s.receiver.nickname ?? firstName(s.receiver.name)) : "seu amigo";
  const [push, top] = await Promise.all([
    hasPush(user.id),
    s.game.settings.showLeaderboard && (s.phase === "open" || s.phase === "after") ? leaderboard(s.game) : Promise.resolve([]),
  ]);
  const todayTrail = s.trail.find((d) => d.isToday);
  const canWriteToday = !!todayTrail?.canWrite;
  const firstOpen = s.open[0];

  let mood: MascotMood = "happy";
  let speech: React.ReactNode;
  if (s.phase === "setup") {
    mood = "sleepy";
    speech = "Psiu… o professor ainda está preparando o sorteio. Logo, logo começa!";
  } else if (s.phase === "before") {
    mood = "excited";
    speech = (
      <>
        Você já sabe quem tirou! A brincadeira começa <b>{dayLabel(s.game.startDate)}</b>. Vai separando as ideias 💡
      </>
    );
  } else if (s.phase === "revealed") {
    mood = "excited";
    speech = "CHEGOU O GRANDE DIA! Suas cartinhas foram liberadas 🎉";
  } else if (s.phase === "after") {
    mood = "proud";
    speech = s.open.length ? `A escrita acabou, mas ainda dá pra recuperar ${s.open.length} ${s.open.length === 1 ? "dia" : "dias"} antes da revelação!` : "A escrita acabou! Agora é esperar o Dia da Revelação 🎁";
  } else if (!s.todayRequired) {
    mood = s.todayDone ? "proud" : "sleepy";
    speech = s.todayDone ? "Cartinha bônus lacrada! Você é demais 😎" : "Hoje é dia de folga! Escrever é bônus, se você quiser 😉";
  } else if (s.todayDone) {
    mood = "proud";
    speech = s.open.length ? `Cartinha de hoje lacrada! Ah, e ainda tem ${s.open.length} ${s.open.length === 1 ? "dia" : "dias"} pra recuperar.` : "Cartinha de hoje lacrada! Volta amanhã 😎";
  } else if (s.streak.atRisk) {
    mood = "worried";
    speech = (
      <>
        Sua ofensiva de <b>{s.streak.streak}</b> {s.streak.streak === 1 ? "dia" : "dias"} tá em perigo! Escreve pra <b>{amigo}</b> 🔥
      </>
    );
  } else {
    mood = "happy";
    speech = (
      <>
        Ei! A cartinha de hoje pra <b>{amigo}</b> ainda tá em branco 👀
      </>
    );
  }

  return (
    <main>
      <header className="flex items-center justify-between gap-3 py-4">
        <Link href="/perfil" className="flex min-w-0 items-center gap-2 rounded-full pr-2" aria-label="Meu perfil">
          <Avatar emoji={user.avatar} color={user.color} size={44} />
          <span className="truncate font-display text-[20px] font-bold">Oi, {me}!</span>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <Pill className={s.streak.streak > 0 ? "bg-sol-claro text-[#7a4a00]" : "bg-creme-2 text-ameixa-2"} title="Ofensiva: dias seguidos no prazo">
            <span className={s.streak.streak > 0 ? "inline-block animate-flicker" : "grayscale"} aria-hidden="true">
              🔥
            </span>
            <span className="sr-only">Ofensiva:</span> {s.streak.streak}
          </Pill>
          {s.streak.shields > 0 && (
            <Pill className="bg-[#e3f6f4] text-menta-esc" title="Escudo: protege a ofensiva de uma falta">
              <span aria-hidden="true">🛡️</span>
              <span className="sr-only">Escudos:</span> {s.streak.shields}
            </Pill>
          )}
          <Link href="/coringa" className="rounded-full" aria-label={`Cartinhas Coringa restantes: ${s.extrasLeft}`}>
            <Pill className="bg-[#ffe1df] text-coral-esc">
              <Sparkles aria-hidden="true" size={16} strokeWidth={3} /> {s.extrasLeft}
            </Pill>
          </Link>
        </div>
      </header>

      <div className="flex items-center gap-3">
        <Mascot mood={mood} size={84} />
        <SpeechBubble className="flex-1">{speech}</SpeechBubble>
      </div>

      <div className="mt-5 space-y-3">
        {s.phase === "revealed" && (
          <ButtonLink href="/revelacao" variant="coral" size="lg" className="w-full">
            <Gift aria-hidden="true" size={24} /> Abrir minhas cartinhas
          </ButtonLink>
        )}
        {canWriteToday && !s.todayDone && (
          <ButtonLink href={`/escrever?dia=${s.todayStr}`} variant="coral" size="lg" className="w-full">
            <PenLine aria-hidden="true" size={24} /> {s.todayRequired ? "Escrever cartinha de hoje" : "Escrever cartinha bônus"}
          </ButtonLink>
        )}
        {firstOpen && s.game.status === "active" && s.receiver && (
          <ButtonLink href={`/escrever?dia=${firstOpen}`} variant={canWriteToday && !s.todayDone ? "branco" : "tangerina"} size="md" className="w-full">
            <History aria-hidden="true" size={20} /> Recuperar {weekdayName(firstOpen)}, {ddmm(firstOpen)}
          </ButtonLink>
        )}
      </div>

      {s.phase === "before" && s.receiver && (
        <Card className="mt-5 flex items-center gap-3">
          <Avatar emoji={s.receiver.avatar} color={s.receiver.color} size={56} />
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-ameixa-2">Seu amigo do afeto</p>
            <p className="truncate font-display text-[22px] font-bold">{s.receiver.name}</p>
          </div>
        </Card>
      )}

      {s.classToday && (
        <Card className="mt-5">
          <div className="flex items-center justify-between text-[15px] font-bold">
            <span>🤝 Meta da turma hoje</span>
            <span>
              {s.classToday.done}/{s.classToday.total}
            </span>
          </div>
          <div
            className="mt-2 h-4 overflow-hidden rounded-full bg-creme-2"
            role="progressbar"
            aria-label="Alunos que já escreveram hoje"
            aria-valuemin={0}
            aria-valuemax={s.classToday.total}
            aria-valuenow={s.classToday.done}
          >
            <div className="h-full rounded-full bg-sol transition-[width] duration-700" style={{ width: `${(s.classToday.done / Math.max(1, s.classToday.total)) * 100}%` }} />
          </div>
          {s.classToday.done === s.classToday.total && s.classToday.total > 0 && (
            <p className="mt-2 font-display text-[17px] font-bold text-coral-esc">Turma em chamas! 100% hoje 🔥🔥🔥</p>
          )}
        </Card>
      )}

      {(s.phase === "open" || s.phase === "after" || s.phase === "revealed" || s.phase === "before") && s.trail.length > 0 && (
        <section aria-labelledby="trilha" className="mt-6">
          <h2 id="trilha" className="font-display text-[22px] font-bold">
            Trilha do Afeto
          </h2>
          <p className="text-[14px] text-ameixa-2">Último dia de cartinha: {dayLabel(s.game.endDate)}</p>
          <Trail days={s.trail} mood={mood} revealed={s.phase === "revealed"} />
        </section>
      )}

      {top.length > 0 && (
        <Card className="mt-4">
          <h2 className="font-display text-[20px] font-bold">Top ofensivas 🔥</h2>
          <ol className="mt-2 space-y-2">
            {top.map((t, i) => (
              <li key={t.user.id} className="flex items-center gap-3">
                <span className="w-5 text-center font-display text-[18px] font-bold text-ameixa-2">{i + 1}</span>
                <Avatar emoji={t.user.avatar} color={t.user.color} size={34} />
                <span className="min-w-0 flex-1 truncate font-bold">{t.user.nickname ?? firstName(t.user.name)}</span>
                <span className="font-display text-[18px] font-bold">🔥 {t.streak}</span>
              </li>
            ))}
          </ol>
        </Card>
      )}

      {s.phase !== "revealed" && (
        <div className="mt-5 space-y-4">
          <InstallCard />
          {!push && (
            <Card>
              <h2 className="mb-3 font-display text-[20px] font-bold">Ative os lembretes 🔔</h2>
              <PushToggle vapidKey={process.env.VAPID_PUBLIC_KEY ?? null} compact />
            </Card>
          )}
        </div>
      )}
    </main>
  );
}
