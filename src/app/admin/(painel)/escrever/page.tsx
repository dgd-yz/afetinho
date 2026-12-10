import type { Metadata } from "next";
import Link from "next/link";
import { and, count, eq, ne } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { activeStudents, getGame } from "@/lib/game";
import { REACTION_ART } from "@/lib/content";
import { setTeacherName } from "@/app/actions/teacher";
import { ReactionArt } from "@/components/fluent";
import { Avatar, ButtonLink, Card } from "@/components/ui";
import { ActionForm } from "../action-form";

export const metadata: Metadata = { title: "Painel · Escrever" };

export default async function EscreverProfessorPage() {
  const me = await requireAdmin();
  const game = await getGame();
  const [students, peer, mine] = await Promise.all([
    activeStudents(),
    // só as cartinhas dos colegas (as suas não entram nesta conta)
    db
      .select({ id: schema.messages.recipientId, n: count() })
      .from(schema.messages)
      .where(and(eq(schema.messages.gameId, game.id), eq(schema.messages.hidden, false), ne(schema.messages.kind, "teacher")))
      .groupBy(schema.messages.recipientId),
    db
      .select({ to: schema.messages.recipientId, reaction: schema.messages.reaction })
      .from(schema.messages)
      .where(and(eq(schema.messages.gameId, game.id), eq(schema.messages.kind, "teacher"))),
  ]);
  const peerMap = new Map(peer.map((p) => [p.id, p.n]));
  const mineMap = new Map(mine.map((m) => [m.to, m.reaction]));
  const done = students.filter((s) => mineMap.has(s.id)).length;
  const noLetters = students.filter((s) => !peerMap.get(s.id)).length;
  const list = [...students].sort(
    (a, b) =>
      Number(mineMap.has(a.id)) - Number(mineMap.has(b.id)) ||
      (peerMap.get(a.id) ?? 0) - (peerMap.get(b.id) ?? 0) ||
      a.name.localeCompare(b.name, "pt-BR"),
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[30px] font-extrabold leading-tight">Escrever para a turma 💌</h1>
        <p className="mt-1 max-w-2xl text-[15px] text-ameixa-2">
          Uma cartinha sua para cada aluno, assinada por você. Ela fica lacrada na caixinha e abre no Dia da Revelação, depois das cartinhas dos colegas. Não mexe no
          sorteio, na ofensiva nem nas cartinhas dos alunos.
        </p>
      </div>

      {game.status === "setup" ? (
        <Card>
          <p className="font-bold">Disponível quando a brincadeira começar.</p>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            <Card>
              <p className="text-[14px] font-bold text-ameixa-2">Você já escreveu para</p>
              <p className="font-display text-[32px] font-extrabold leading-tight">
                {done} <span className="text-[20px] text-ameixa-2">de {students.length}</span>
              </p>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-creme-2" role="progressbar" aria-label="Cartinhas escritas" aria-valuenow={done} aria-valuemin={0} aria-valuemax={students.length}>
                <div className="h-full rounded-full bg-menta" style={{ width: `${students.length ? (done / students.length) * 100 : 0}%` }} />
              </div>
              {noLetters > 0 && (
                <p className="mt-2 text-[14px] font-bold text-coral-esc">
                  {noLetters} {noLetters === 1 ? "aluno ainda não recebeu" : "alunos ainda não receberam"} nenhuma cartinha dos colegas. Eles aparecem primeiro.
                </p>
              )}
            </Card>
            <Card>
              <ActionForm action={setTeacherName} submit="Salvar" variant="branco" size="sm" className="flex flex-wrap items-end gap-2 [&>span:last-child]:basis-full">
                <label className="min-w-0 flex-1 text-[14px] font-bold">
                  Assinar como
                  <input
                    name="name"
                    defaultValue={me.name}
                    maxLength={40}
                    autoComplete="off"
                    className="mt-1 block w-full rounded-xl border-2 border-borda bg-white px-3 py-2 text-[16px] font-semibold"
                  />
                </label>
              </ActionForm>
              <p className="mt-2 text-[13px] text-ameixa-2">É o nome que aparece em “De:” nas suas cartinhas. Ex.: Prof. Ana</p>
            </Card>
          </div>

          <ul className="grid gap-2 md:grid-cols-2" aria-label="Alunos">
            {list.map((s) => {
              const sent = mineMap.has(s.id);
              const reaction = mineMap.get(s.id);
              const n = peerMap.get(s.id) ?? 0;
              return (
                <li key={s.id} className={`flex items-center gap-3 rounded-2xl border-2 p-3 ${sent ? "border-menta/60 bg-menta/10" : "border-borda bg-white"}`}>
                  <Avatar emoji={s.avatar} color={s.color} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold leading-snug [overflow-wrap:anywhere]">{s.name}</p>
                    <p className={`text-[13px] font-semibold ${n === 0 ? "text-coral-esc" : "text-ameixa-2"}`}>
                      {n === 0 ? "Nenhuma cartinha dos colegas ainda" : `${n} ${n === 1 ? "cartinha" : "cartinhas"} dos colegas`}
                      {!s.onboardedAt && <span className="text-ameixa-2"> · ainda não entrou no app</span>}
                    </p>
                  </div>
                  {sent ? (
                    <span className="flex shrink-0 items-center gap-1.5">
                      {reaction && (
                        <>
                          <ReactionArt emoji={reaction} size={26} />
                          <span className="sr-only">Reagiu com {REACTION_ART[reaction]?.label ?? reaction}</span>
                        </>
                      )}
                      <Link
                        href={`/admin/cartinhas?aluno=${s.id}&filtro=professor`}
                        className="rounded-full bg-menta/25 px-3 py-1.5 text-[14px] font-bold text-menta-esc hover:bg-menta/40"
                        aria-label={`Enviada. Ver sua cartinha para ${s.name}`}
                      >
                        ✓ Enviada
                      </Link>
                    </span>
                  ) : (
                    <ButtonLink href={`/admin/carta/${s.id}`} variant="coral" size="sm" className="shrink-0" aria-label={`Escrever para ${s.name}`}>
                      Escrever
                    </ButtonLink>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
