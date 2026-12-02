import type { Metadata } from "next";
import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { requireStudent } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { activeStudents, loadStudentState } from "@/lib/game";
import { firstName } from "@/lib/rules";
import { Mascot, SpeechBubble } from "@/components/mascot";
import { Avatar } from "@/components/ui";

export const metadata: Metadata = { title: "Cartinhas Coringa" };

export default async function CoringaPage() {
  const user = await requireStudent();
  const s = await loadStudentState(user);
  const [students, sentTo] = await Promise.all([
    activeStudents(),
    db
      .select({ to: schema.messages.recipientId })
      .from(schema.messages)
      .where(and(eq(schema.messages.gameId, s.game.id), eq(schema.messages.senderId, user.id), eq(schema.messages.kind, "extra"))),
  ]);
  const sent = new Set(sentTo.map((x) => x.to));
  const open = s.game.status === "active" && s.todayStr >= s.game.startDate;
  const classmates = students.filter((x) => x.id !== user.id);

  return (
    <main className="py-4">
      <h1 className="font-display text-[30px] font-extrabold">Cartinhas Coringa 🃏</h1>
      <div className="mt-3 flex items-center gap-3">
        <Mascot mood="wink" size={72} />
        <SpeechBubble className="flex-1">
          Você tem <b>{s.extrasLeft}</b> de {s.game.extraLimit} cartinhas extras para mandar pra <b>qualquer pessoa</b> da turma. Ela só descobre quem mandou na revelação!
        </SpeechBubble>
      </div>

      <div className="mt-4 flex justify-center gap-3" aria-hidden="true">
        {Array.from({ length: s.game.extraLimit }, (_, i) => (
          <span
            key={i}
            className={`flex h-20 w-14 items-center justify-center rounded-xl border-b-4 text-[28px] ${i < s.extrasLeft ? "rotate-[-4deg] border-coral-esc bg-coral text-white" : "border-borda bg-creme-2 grayscale"}`}
          >
            ✨
          </span>
        ))}
      </div>

      {!open ? (
        <p className="mt-6 rounded-2xl bg-sol-claro p-4 text-center font-bold">As Coringas liberam quando a brincadeira começar.</p>
      ) : s.extrasLeft === 0 ? (
        <p className="mt-6 rounded-2xl bg-sol-claro p-4 text-center font-bold">Você usou todas as suas Coringas. Mandou bem! 🎉</p>
      ) : (
        <section aria-labelledby="escolha" className="mt-6">
          <h2 id="escolha" className="font-display text-[20px] font-bold">
            Pra quem vai?
          </h2>
          <ul className="mt-3 grid grid-cols-3 gap-3">
            {classmates.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/escrever?para=${c.id}`}
                  className="flex h-full flex-col items-center gap-1 rounded-2xl border-2 border-b-4 border-borda bg-white p-2 text-center transition-transform active:translate-y-[2px]"
                >
                  <Avatar emoji={c.avatar} color={c.color} size={52} />
                  <span className="line-clamp-2 text-[13px] font-bold leading-tight">{c.nickname ?? firstName(c.name)}</span>
                  {sent.has(c.id) && <span className="rounded-full bg-sol-claro px-2 text-[11px] font-bold">já mandou</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
