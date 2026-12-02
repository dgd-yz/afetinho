import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { activeStudents, getGame, getOffDays } from "@/lib/game";
import { buildDays } from "@/lib/rules";
import { dayLabel, today } from "@/lib/time";
import { removePaper } from "@/app/actions/admin";
import { Avatar, Card } from "@/components/ui";
import { ActionForm } from "../action-form";
import { PaperRegister } from "./paper-register";

export const metadata: Metadata = { title: "Painel · Papel" };

export default async function PapelPage({ searchParams }: PageProps<"/admin/papel">) {
  const sp = await searchParams;
  const game = await getGame();
  const t = today();
  const days = buildDays(game, await getOffDays(game.id), t).filter((d) => !d.future);
  const chosen = typeof sp.dia === "string" && days.some((d) => d.day === sp.dia) ? sp.dia : (days.at(-1)?.day ?? null);

  if (game.status !== "active" || !chosen) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-[30px] font-extrabold">Cartinhas de papel</h1>
        <Card>
          <p className="font-bold">
            {game.status === "setup" ? "Disponível quando a brincadeira começar." : game.status === "revealed" ? "A brincadeira já foi revelada." : "Ainda não chegou nenhum dia da brincadeira."}
          </p>
        </Card>
      </div>
    );
  }

  const [students, msgs] = await Promise.all([
    activeStudents(),
    db
      .select({ id: schema.messages.id, senderId: schema.messages.senderId, channel: schema.messages.channel })
      .from(schema.messages)
      .where(and(eq(schema.messages.gameId, game.id), eq(schema.messages.kind, "daily"), eq(schema.messages.day, chosen))),
  ]);
  const by = new Map(msgs.map((m) => [m.senderId, m]));

  return (
    <div className="space-y-5">
      <h1 className="font-display text-[30px] font-extrabold">Cartinhas de papel</h1>
      <p className="text-[15px] text-ameixa-2">
        Recolheu cartinhas escritas à mão? Marque quem entregou. Se quiser, tire uma foto da cartinha — ela aparece para o amigo no Dia da Revelação.
      </p>
      <nav aria-label="Escolher dia" className="no-scrollbar flex gap-2 overflow-x-auto">
        {days.map((d) => (
          <a
            key={d.day}
            href={`/admin/papel?dia=${d.day}`}
            aria-current={d.day === chosen ? "date" : undefined}
            className={`whitespace-nowrap rounded-xl border-2 px-3 py-2 text-[14px] font-bold ${d.day === chosen ? "border-tangerina bg-sol-claro" : "border-borda bg-white"}`}
          >
            {dayLabel(d.day)}
          </a>
        ))}
      </nav>
      <ul className="grid gap-3 md:grid-cols-2">
        {students.map((s) => {
          const m = by.get(s.id);
          return (
            <li key={s.id} className="rounded-2xl border-2 border-borda bg-white p-3">
              <div className="flex items-center gap-2">
                <Avatar emoji={s.avatar} color={s.color} size={36} />
                <span className="min-w-0 flex-1 truncate font-bold">{s.name}</span>
                {m?.channel === "site" && <span className="rounded-full bg-sol px-2 py-1 text-[12px] font-bold">✓ pelo app</span>}
                {m?.channel === "paper" && (
                  <>
                    <span className="rounded-full bg-sol px-2 py-1 text-[12px] font-bold">📝 papel</span>
                    <ActionForm action={removePaper} hidden={{ id: m.id }} submit="Desfazer" variant="branco" size="sm" confirmText="Remover este registro de papel?" />
                  </>
                )}
              </div>
              {!m && <PaperRegister studentId={s.id} studentName={s.name} day={chosen} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
