import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { requireStudent } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { loadStudentState } from "@/lib/game";
import { promptFor } from "@/lib/content";
import { firstName } from "@/lib/rules";
import { dayLabel } from "@/lib/time";
import { Mascot } from "@/components/mascot";
import { ButtonLink } from "@/components/ui";
import { Composer } from "./composer";

export const metadata: Metadata = { title: "Escrever cartinha" };

function Closed({ text }: { text: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-5 text-center">
      <Mascot mood="worried" size={120} />
      <h1 className="font-display text-[26px] font-bold">{text}</h1>
      <ButtonLink href="/inicio" variant="tangerina" size="lg">
        Voltar ao início
      </ButtonLink>
    </main>
  );
}

export default async function EscreverPage({ searchParams }: PageProps<"/escrever">) {
  const sp = await searchParams;
  const dia = typeof sp.dia === "string" ? sp.dia : undefined;
  const para = typeof sp.para === "string" ? sp.para : undefined;
  const user = await requireStudent();
  const s = await loadStudentState(user);

  if (para) {
    if (s.game.status !== "active" || s.todayStr < s.game.startDate) return <Closed text="As Cartinhas Coringa abrem quando a brincadeira começar." />;
    if (s.extrasLeft <= 0) return <Closed text="Você já usou todas as suas Cartinhas Coringa 🃏" />;
    if (!/^[0-9a-f-]{36}$/i.test(para) || para === user.id) return <Closed text="Colega não encontrado." />;
    const [r] = await db
      .select()
      .from(schema.users)
      .where(and(eq(schema.users.id, para), eq(schema.users.role, "student"), eq(schema.users.active, true)))
      .limit(1);
    if (!r) return <Closed text="Colega não encontrado." />;
    return (
      <Composer
        kind="extra"
        draftKey={`extra:${r.id}`}
        heading="Cartinha Coringa"
        subheading={`Sobram ${s.extrasLeft} de ${s.game.extraLimit}`}
        recipient={{ name: r.nickname ?? firstName(r.name), fullName: r.name, avatar: r.avatar, color: r.color, id: r.id }}
        prompt={promptFor(s.todayStr)}
        late={false}
      />
    );
  }

  const d = s.trail.find((x) => x.day === (dia ?? s.todayStr));
  if (!d || !s.receiver) return <Closed text="Esse dia não existe na brincadeira." />;
  if (!d.canWrite) {
    const written = ["done", "recovered", "paper", "bonus-done"].includes(d.state);
    return <Closed text={written ? "Você já lacrou a cartinha desse dia ✅" : "Esse dia não está aberto para cartinhas agora."} />;
  }
  return (
    <Composer
      kind="daily"
      day={d.day}
      draftKey={`daily:${d.day}`}
      heading={d.isToday ? "Cartinha de hoje" : `Cartinha de ${dayLabel(d.day)}`}
      subheading={d.isToday ? dayLabel(d.day) : d.required ? "Recuperando um dia em aberto" : "Dia bônus"}
      recipient={{ name: s.receiver.nickname ?? firstName(s.receiver.name), fullName: s.receiver.name, avatar: s.receiver.avatar, color: s.receiver.color, id: s.receiver.id }}
      prompt={promptFor(d.day)}
      late={!d.isToday}
    />
  );
}
