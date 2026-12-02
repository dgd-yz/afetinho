import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { activeStudents, getGame, messageCount } from "@/lib/game";
import { dayLabel } from "@/lib/time";
import {
  addDayOff,
  addRestriction,
  doDraw,
  removeDayOff,
  removeRestriction,
  revealGame,
  saveGameSettings,
  startGame,
  unrevealGame,
  wipeMessages,
} from "@/app/actions/admin";
import { Card } from "@/components/ui";
import { ActionForm } from "../action-form";

export const metadata: Metadata = { title: "Painel · Brincadeira" };

const input = "mt-1 block w-full rounded-xl border-2 border-borda bg-white px-3 py-2.5 text-[16px] font-semibold focus:border-tangerina focus:outline-none";
const label = "text-[14px] font-bold";

export default async function BrincadeiraPage() {
  const game = await getGame();
  const [students, offDays, restrictions, pairs, msgs] = await Promise.all([
    activeStudents(),
    db.select().from(schema.daysOff).where(eq(schema.daysOff.gameId, game.id)).orderBy(asc(schema.daysOff.day)),
    db.select().from(schema.drawRestrictions).where(eq(schema.drawRestrictions.gameId, game.id)),
    db.select().from(schema.assignments).where(eq(schema.assignments.gameId, game.id)),
    messageCount(game.id),
  ]);
  const name = new Map(students.map((s) => [s.id, s.name]));
  const allUsers = await db.select({ id: schema.users.id, name: schema.users.name }).from(schema.users);
  const anyName = new Map(allUsers.map((u) => [u.id, u.name]));
  // pares na ordem do ciclo
  const next = new Map(pairs.map((p) => [p.giverId, p.receiverId]));
  const cycle: Array<[string, string]> = [];
  if (pairs.length) {
    let cur = pairs[0].giverId;
    for (let i = 0; i < pairs.length && next.has(cur); i++) {
      cycle.push([cur, next.get(cur)!]);
      cur = next.get(cur)!;
      if (cur === pairs[0].giverId) break;
    }
  }
  const s = game.settings;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-[30px] font-extrabold">Brincadeira</h1>

      <ol className="grid gap-3 md:grid-cols-4" aria-label="Etapas">
        {[
          { t: "Alunos importados", ok: students.length >= 3, d: `${students.length} ativos` },
          { t: "Sorteio feito", ok: pairs.length > 0, d: pairs.length ? `${pairs.length} pares` : "pendente" },
          { t: "Brincadeira iniciada", ok: game.status !== "setup", d: game.status === "setup" ? "pendente" : "alunos já veem quem tiraram" },
          { t: "Revelada", ok: game.status === "revealed", d: game.status === "revealed" ? "cartinhas liberadas" : "quando você quiser" },
        ].map((x, i) => (
          <li key={x.t} className={`rounded-2xl border-2 p-3 ${x.ok ? "border-menta bg-menta/10" : "border-borda bg-white"}`}>
            <p className="text-[13px] font-bold text-ameixa-2">Etapa {i + 1}</p>
            <p className="font-display text-[18px] font-bold leading-tight">
              {x.ok ? "✅ " : ""}
              {x.t}
            </p>
            <p className="text-[13px] text-ameixa-2">{x.d}</p>
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-[22px] font-bold">Datas e regras</h2>
          <ActionForm action={saveGameSettings} submit="Salvar" className="mt-3 space-y-3">
            <div>
              <label htmlFor="name" className={label}>
                Nome da brincadeira
              </label>
              <input id="name" name="name" defaultValue={game.name} className={input} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="startDate" className={label}>
                  Primeiro dia
                </label>
                <input id="startDate" name="startDate" type="date" defaultValue={game.startDate} className={input} required />
              </div>
              <div>
                <label htmlFor="endDate" className={label}>
                  Último dia de cartinha
                </label>
                <input id="endDate" name="endDate" type="date" defaultValue={game.endDate} className={input} required />
              </div>
            </div>
            <p className="text-[13px] text-ameixa-2">
              Hoje: de {dayLabel(game.startDate)} até {dayLabel(game.endDate)}. Você pode revelar antes a qualquer momento.
            </p>
            <div className="grid grid-cols-3 gap-3">
              {(["r1", "r2", "r3"] as const).map((k, i) => (
                <div key={k}>
                  <label htmlFor={k} className={label}>
                    Lembrete {i + 1}
                  </label>
                  <input id={k} name={k} type="time" defaultValue={s.reminderTimes[i] ?? ""} className={input} />
                </div>
              ))}
            </div>
            <div>
              <label htmlFor="extraLimit" className={label}>
                Cartinhas Coringa por aluno
              </label>
              <input id="extraLimit" name="extraLimit" type="number" min={0} max={5} defaultValue={game.extraLimit} className={`${input} max-w-28`} />
            </div>
            <fieldset className="space-y-2">
              <legend className={label}>Opções</legend>
              <Check name="showInboxCount" checked={s.showInboxCount} text="Mostrar ao aluno quantas cartinhas ele já recebeu (envelopes lacrados)" />
              <Check name="showLeaderboard" checked={s.showLeaderboard} text="Mostrar Top ofensivas na tela inicial" />
              <Check name="allowWeekend" checked={s.allowWeekend} text="Permitir cartinha bônus no fim de semana / dia sem aula" />
            </fieldset>
          </ActionForm>
        </Card>

        <Card>
          <h2 className="font-display text-[22px] font-bold">Dias sem aula</h2>
          <p className="text-[14px] text-ameixa-2">Esses dias não contam como falta nem quebram a ofensiva.</p>
          <ActionForm action={addDayOff} submit="Adicionar" size="sm" className="mt-3 flex flex-wrap items-end gap-2">
            <div>
              <label htmlFor="day" className={label}>
                Data
              </label>
              <input id="day" name="day" type="date" className={input} required />
            </div>
            <div className="flex-1">
              <label htmlFor="reason" className={label}>
                Motivo (opcional)
              </label>
              <input id="reason" name="reason" placeholder="Feriado, conselho de classe…" className={input} />
            </div>
          </ActionForm>
          <ul className="mt-3 space-y-2">
            {offDays.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-2 rounded-xl bg-creme-2 px-3 py-2">
                <span className="font-bold">
                  {dayLabel(d.day)} {d.reason && <span className="font-normal text-ameixa-2">· {d.reason}</span>}
                </span>
                <ActionForm action={removeDayOff} hidden={{ id: d.id }} submit="Remover" variant="branco" size="sm" />
              </li>
            ))}
            {!offDays.length && <li className="text-[14px] text-ameixa-2">Nenhum.</li>}
          </ul>
        </Card>
      </div>

      <Card>
        <h2 className="font-display text-[22px] font-bold">Sorteio</h2>
        <p className="text-[14px] text-ameixa-2">
          Ciclo único: ninguém tira a si mesmo e não existe “um tirou o outro”. Use restrições para pares que não podem se tirar (ex.: irmãos).
        </p>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="font-display text-[18px] font-bold">Restrições</h3>
            <ActionForm action={addRestriction} submit="Adicionar restrição" size="sm" className="mt-2 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <select name="a" aria-label="Pessoa A" className={input} required defaultValue="">
                  <option value="" disabled>
                    Pessoa A
                  </option>
                  {students.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
                <select name="b" aria-label="Pessoa B" className={input} required defaultValue="">
                  <option value="" disabled>
                    Pessoa B
                  </option>
                  {students.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </div>
            </ActionForm>
            <ul className="mt-3 space-y-2">
              {restrictions.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-creme-2 px-3 py-2 text-[14px] font-bold">
                  <span>
                    {anyName.get(r.aId)} ✕ {anyName.get(r.bId)}
                  </span>
                  <ActionForm action={removeRestriction} hidden={{ id: r.id }} submit="Remover" variant="branco" size="sm" />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-display text-[18px] font-bold">Fazer o sorteio</h3>
            {game.status === "revealed" ? (
              <p className="mt-2 text-[14px]">A brincadeira já foi revelada.</p>
            ) : msgs > 0 ? (
              <p className="mt-2 text-[14px] text-ameixa-2">Já existem cartinhas escritas, então o sorteio está travado. Para tirar ou incluir um aluno, use desativar/reativar na aba Alunos — o ciclo se ajusta sozinho.</p>
            ) : (
              <ActionForm
                action={doDraw}
                submit={pairs.length ? "Refazer sorteio 🎲" : "Sortear agora 🎲"}
                variant="sol"
                size="lg"
                className="mt-2"
                confirmText={pairs.length ? "Refazer o sorteio? Todos os pares atuais serão trocados." : undefined}
              />
            )}
            {cycle.length > 0 && (
              <details className="mt-4 rounded-2xl border-2 border-borda p-3">
                <summary className="cursor-pointer font-bold">Ver pares (spoiler! 🤫)</summary>
                <ol className="mt-2 space-y-1 text-[14px]">
                  {cycle.map(([g, r]) => (
                    <li key={g}>
                      <b>{name.get(g) ?? anyName.get(g)}</b> escreve para <b>{name.get(r) ?? anyName.get(r)}</b>
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className={game.status === "setup" ? "border-tangerina" : ""}>
          <h2 className="font-display text-[22px] font-bold">Iniciar a brincadeira</h2>
          <p className="text-[14px] text-ameixa-2">
            Ao iniciar, cada aluno descobre quem tirou (com animação) e recebe uma notificação. As cartinhas abrem a partir de {dayLabel(game.startDate)}. Dica: dá para iniciar uns dias antes para eles instalarem o app.
          </p>
          {game.status === "setup" ? (
            <ActionForm action={startGame} submit="Iniciar brincadeira 🚀" variant="coral" size="lg" className="mt-3" confirmText="Iniciar agora? Os alunos vão ver quem tiraram." />
          ) : (
            <p className="mt-3 font-bold text-menta-esc">✅ Iniciada</p>
          )}
        </Card>

        <Card className={game.status === "active" ? "border-coral" : ""}>
          <h2 className="font-display text-[22px] font-bold">Encerrar e revelar 🎉</h2>
          <p className="text-[14px] text-ameixa-2">Libera todas as cartinhas e mostra quem era o amigo do afeto de cada um. Ninguém escreve mais depois disso.</p>
          {game.status === "active" && (
            <ActionForm action={revealGame} submit="Revelar agora" variant="coral" size="lg" className="mt-3 space-y-2">
              <label htmlFor="confirm-revelar" className={label}>
                Digite REVELAR para confirmar
              </label>
              <input id="confirm-revelar" name="confirm" autoComplete="off" className={input} />
            </ActionForm>
          )}
          {game.status === "revealed" && (
            <div className="mt-3">
              <p className="font-bold text-menta-esc">✅ Revelada</p>
              <ActionForm action={unrevealGame} submit="Desfazer revelação" variant="branco" size="sm" className="mt-2" confirmText="Voltar a lacrar as cartinhas?" />
            </div>
          )}
          {game.status === "setup" && <p className="mt-3 text-[14px] font-bold">Disponível depois de iniciar.</p>}
        </Card>
      </div>

      <Card className="border-coral/40">
        <h2 className="font-display text-[20px] font-bold text-coral-esc">Zona de cuidado</h2>
        <p className="text-[14px] text-ameixa-2">Depois que tudo acabar, apague as cartinhas e anexos (fotos, vídeos e áudios) para proteger os dados dos alunos. Não dá para desfazer.</p>
        <ActionForm action={wipeMessages} submit="Apagar todas as cartinhas" variant="perigo" size="sm" className="mt-3 flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="confirm-apagar" className={label}>
              Digite APAGAR
            </label>
            <input id="confirm-apagar" name="confirm" autoComplete="off" className={input} />
          </div>
        </ActionForm>
      </Card>
    </div>
  );
}

function Check({ name, checked, text }: { name: string; checked: boolean; text: string }) {
  return (
    <label className="flex items-start gap-2 text-[15px]">
      <input type="checkbox" name={name} defaultChecked={checked} className="mt-1 h-5 w-5 accent-tangerina" />
      <span>{text}</span>
    </label>
  );
}
