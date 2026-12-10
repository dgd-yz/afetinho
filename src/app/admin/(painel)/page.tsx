import type { Metadata } from "next";
import Link from "next/link";
import { and, count, eq, ne } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { activeStudents, allStreaks, getGame, getOffDays, phaseOf } from "@/lib/game";
import { buildDays, dayState, type DayState } from "@/lib/rules";
import { ddmm, dayLabel, today, weekdayShort } from "@/lib/time";
import { nudge } from "@/app/actions/admin";
import { Avatar, Card } from "@/components/ui";
import { ActionForm } from "./action-form";

export const metadata: Metadata = { title: "Painel · Hoje" };

const CELL: Record<DayState, { icon: string; cls: string; label: string }> = {
  done: { icon: "✓", cls: "bg-sol text-ameixa", label: "escreveu no dia" },
  paper: { icon: "📝", cls: "bg-sol text-ameixa", label: "papel" },
  recovered: { icon: "⏰", cls: "bg-sol-claro text-ameixa", label: "recuperada" },
  open: { icon: "✗", cls: "bg-coral/15 text-coral-esc", label: "em aberto" },
  today: { icon: "…", cls: "bg-white text-ameixa-2 border-2 border-dashed border-coral/50", label: "pendente hoje" },
  future: { icon: "", cls: "bg-creme-2", label: "futuro" },
  bonus: { icon: "–", cls: "bg-white text-ameixa-2/50", label: "dia bônus" },
  "bonus-done": { icon: "★", cls: "bg-menta/30 text-ameixa", label: "bônus escrito" },
};

export default async function AdminHome() {
  const game = await getGame();
  const t = today();
  const phase = phaseOf(game, t);
  const [students, streaks, off, subs, received, extras] = await Promise.all([
    activeStudents(),
    allStreaks(game),
    getOffDays(game.id),
    db.selectDistinct({ userId: schema.pushSubscriptions.userId }).from(schema.pushSubscriptions),
    db
      .select({ id: schema.messages.recipientId, n: count() })
      .from(schema.messages)
      // só cartinhas dos colegas: as do professor não entram nos números da turma
      .where(and(eq(schema.messages.gameId, game.id), eq(schema.messages.hidden, false), ne(schema.messages.kind, "teacher")))
      .groupBy(schema.messages.recipientId),
    db
      .select({ id: schema.messages.senderId, n: count() })
      .from(schema.messages)
      .where(and(eq(schema.messages.gameId, game.id), eq(schema.messages.kind, "extra")))
      .groupBy(schema.messages.senderId),
  ]);
  const days = buildDays(game, off, t);
  const todayInfo = days.find((d) => d.day === t);
  const pushSet = new Set(subs.map((s) => s.userId));
  const recMap = new Map(received.map((r) => [r.id, r.n]));
  const extMap = new Map(extras.map((r) => [r.id, r.n]));
  const wroteToday = students.filter((s) => streaks.get(s.id)?.byDay.has(t));
  const pending = students.filter((s) => !streaks.get(s.id)?.byDay.has(t));
  const installed = students.filter((s) => s.pwaInstalledAt).length;
  const totalLetters = received.reduce((a, r) => a + r.n, 0);
  const thermo = [...students].sort((a, b) => (recMap.get(a.id) ?? 0) - (recMap.get(b.id) ?? 0));
  const maxRec = Math.max(1, ...thermo.map((s) => recMap.get(s.id) ?? 0));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-[30px] font-extrabold leading-tight">Hoje · {dayLabel(t)}</h1>
          <p className="text-[15px] text-ameixa-2">
            {phase === "setup" && "A brincadeira ainda não começou. Configure em Brincadeira."}
            {phase === "before" && `Começa ${dayLabel(game.startDate)}.`}
            {phase === "open" && (todayInfo?.required ? "Dia de cartinha!" : "Hoje é dia bônus (fim de semana ou sem aula).")}
            {phase === "after" && "A escrita terminou. Quando quiser, revele em Brincadeira."}
            {phase === "revealed" && "Revelada! 🎉"}
          </p>
        </div>
        <a href="/api/admin/export" className="rounded-xl border-2 border-borda bg-white px-3 py-2 text-[14px] font-bold hover:bg-creme-2">
          Baixar planilha (CSV)
        </a>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Escreveram hoje" value={`${wroteToday.length}/${students.length}`} />
        <Kpi label="Cartinhas no total" value={String(totalLetters)} />
        <Kpi label="App instalado" value={`${installed}/${students.length}`} />
        <Kpi label="Lembretes ativos" value={`${students.filter((s) => pushSet.has(s.id)).length}/${students.length}`} />
      </div>

      {(phase === "open" || phase === "after") && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-[22px] font-bold">Ainda não escreveram hoje ({pending.length})</h2>
            {pending.length > 0 && <ActionForm action={nudge} hidden={{ id: "todos" }} submit="Cutucar todos 👉" variant="sol" size="sm" />}
          </div>
          {pending.length === 0 ? (
            <p className="mt-2 font-bold text-menta-esc">Turma inteira em dia! 🔥</p>
          ) : (
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {pending.map((s) => (
                <li key={s.id} className="flex items-center gap-2 rounded-2xl border-2 border-borda p-2">
                  <Avatar emoji={s.avatar} color={s.color} size={36} />
                  <span className="min-w-0 flex-1 truncate font-bold">{s.name}</span>
                  {pushSet.has(s.id) ? (
                    <ActionForm action={nudge} hidden={{ id: s.id }} submit="Cutucar" variant="branco" size="sm" ariaLabel={`Cutucar ${s.name}`} />
                  ) : (
                    <span className="text-[12px] font-bold text-ameixa-2">sem notificação</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {days.length > 0 && (
        <Card className="!p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 p-4 pb-2">
            <h2 className="font-display text-[22px] font-bold">Mapa de cartinhas</h2>
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] font-bold text-ameixa-2">
              {(["done", "paper", "recovered", "open", "bonus-done"] as DayState[]).map((k) => (
                <span key={k}>
                  <span className={`mr-1 inline-flex h-5 w-5 items-center justify-center rounded ${CELL[k].cls}`}>{CELL[k].icon}</span>
                  {CELL[k].label}
                </span>
              ))}
            </p>
          </div>
          <div className="overflow-x-auto pb-3">
            <table className="w-full border-separate border-spacing-1 px-3 text-[14px]">
              <caption className="sr-only">Situação de cada aluno em cada dia</caption>
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 z-10 bg-white px-2 text-left">
                    Aluno
                  </th>
                  {days.map((d) => (
                    <th key={d.day} scope="col" className={`min-w-11 px-1 text-center text-[12px] ${d.isToday ? "text-coral-esc" : "text-ameixa-2"}`}>
                      {weekdayShort(d.day)}
                      <br />
                      {ddmm(d.day)}
                    </th>
                  ))}
                  <th scope="col" className="px-2 text-center text-[12px]">🔥</th>
                  <th scope="col" className="px-2 text-center text-[12px]">🃏</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const st = streaks.get(s.id);
                  return (
                    <tr key={s.id}>
                      <th scope="row" className="sticky left-0 z-10 max-w-44 truncate bg-white px-2 text-left font-bold">
                        {s.name}
                      </th>
                      {days.map((d) => {
                        const state = dayState(d, st?.byDay.get(d.day));
                        const c = CELL[state];
                        return (
                          <td key={d.day} className={`h-9 rounded-lg text-center font-bold ${c.cls}`} title={`${s.name} · ${dayLabel(d.day)}: ${c.label}`}>
                            <span aria-hidden="true">{c.icon}</span>
                            <span className="sr-only">{c.label}</span>
                          </td>
                        );
                      })}
                      <td className="text-center font-bold">{st?.streak ?? 0}</td>
                      <td className="text-center font-bold">{extMap.get(s.id) ?? 0}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card>
        <h2 className="font-display text-[22px] font-bold">Termômetro do afeto</h2>
        <p className="text-[14px] text-ameixa-2">Quantas cartinhas cada um está recebendo. Quem está no topo da lista recebeu menos — vale incentivar Coringas pra essa pessoa 💛</p>
        <ul className="mt-3 grid gap-x-6 gap-y-2 md:grid-cols-2">
          {thermo.map((s) => {
            const n = recMap.get(s.id) ?? 0;
            return (
              <li key={s.id} className="flex items-center gap-2">
                <span className="w-40 truncate text-[14px] font-bold">{s.name}</span>
                <span className="h-3 flex-1 overflow-hidden rounded-full bg-creme-2">
                  <span className={`block h-full rounded-full ${n === 0 ? "bg-coral" : "bg-sol"}`} style={{ width: `${Math.max(4, (n / maxRec) * 100)}%` }} />
                </span>
                <span className="w-6 text-right font-bold">{n}</span>
              </li>
            );
          })}
        </ul>
      </Card>

      {students.length === 0 && (
        <Card>
          <p className="font-bold">
            Nenhum aluno cadastrado ainda.{" "}
            <Link href="/admin/alunos" className="underline">
              Importar a lista de alunos
            </Link>
          </p>
        </Card>
      )}
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border-2 border-borda bg-white p-4">
      <p className="text-[13px] font-bold text-ameixa-2">{label}</p>
      <p className="font-display text-[30px] font-extrabold leading-tight">{value}</p>
    </div>
  );
}
