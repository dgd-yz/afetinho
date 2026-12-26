import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { checkCpf, importStudents, resetPassword, setStudentActive, updateStudent } from "@/app/actions/admin";
import { TZ } from "@/lib/time";
import { Avatar, Card } from "@/components/ui";
import { ActionForm } from "../action-form";

export const metadata: Metadata = { title: "Painel · Alunos" };

const input = "mt-1 block w-full rounded-xl border-2 border-borda bg-white px-3 py-2 text-[15px] font-semibold focus:border-tangerina focus:outline-none";

function when(d: Date | null) {
  if (!d) return "nunca";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(d);
}

export default async function AlunosPage() {
  const [students, subs] = await Promise.all([
    db.select().from(schema.users).where(eq(schema.users.role, "student")).orderBy(asc(schema.users.name)),
    db.selectDistinct({ userId: schema.pushSubscriptions.userId }).from(schema.pushSubscriptions),
  ]);
  const push = new Set(subs.map((s) => s.userId));
  const active = students.filter((s) => s.active).length;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-[30px] font-extrabold">
        Alunos <span className="text-[20px] text-ameixa-2">({active} ativos)</span>
      </h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-[22px] font-bold">Importar lista</h2>
          <p className="mt-1 text-[14px] text-ameixa-2">
            Cole uma linha por aluno: <code className="rounded bg-creme-2 px-1">NOME;CPF</code> ou do jeito que vem do PDF (<code className="rounded bg-creme-2 px-1">NOME 000.000.000-00</code>). Quem já existe é atualizado, ninguém é duplicado. O CPF não fica guardado — só um código embaralhado.
          </p>
          <ActionForm action={importStudents} submit="Importar" className="mt-3 space-y-3">
            <label htmlFor="lista" className="sr-only">
              Lista de alunos
            </label>
            <textarea id="lista" name="lista" rows={8} placeholder={"FULANA DE TAL 000.000.000-00\nBELTRANO DA SILVA;00000000000"} className={`${input} font-mono text-[14px]`} required />
          </ActionForm>
        </Card>
        <Card>
          <h2 className="font-display text-[22px] font-bold">De quem é este CPF?</h2>
          <p className="mt-1 text-[14px] text-ameixa-2">Útil quando um aluno diz que não consegue entrar.</p>
          <ActionForm action={checkCpf} submit="Verificar" variant="branco" size="sm" className="mt-3 flex flex-wrap items-end gap-2">
            <div className="flex-1">
              <label htmlFor="cpf-check" className="text-[14px] font-bold">
                CPF
              </label>
              <input id="cpf-check" name="cpf" inputMode="numeric" autoComplete="off" className={input} />
            </div>
          </ActionForm>
          <div className="mt-4 rounded-2xl bg-sol-claro p-3 text-[14px]">
            <p className="font-bold">Como os alunos entram</p>
            <p>CPF + senha. No primeiro acesso a senha é o próprio CPF (só números). Se alguém trocou a senha e esqueceu, use “Senha = CPF”.</p>
          </div>
        </Card>
      </div>

      <Card className="!p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-[14px]">
            <caption className="sr-only">Lista de alunos</caption>
            <thead className="bg-creme-2 text-left">
              <tr>
                <th scope="col" className="p-3">Aluno</th>
                <th scope="col" className="p-3">CPF</th>
                <th scope="col" className="p-3">Último acesso</th>
                <th scope="col" className="p-3">App / lembrete</th>
                <th scope="col" className="p-3">Ações</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className={`border-t-2 border-borda align-top ${s.active ? "" : "opacity-60"}`}>
                  <td className="p-3">
                    <details>
                      <summary className="flex cursor-pointer list-none items-center gap-2">
                        <Avatar emoji={s.avatar} color={s.color} size={34} />
                        <span>
                          <span className="block font-bold">{s.name}</span>
                          <span className="block text-[12px] text-ameixa-2">
                            {s.nickname ? `“${s.nickname}”` : ""} {s.active ? "" : "· desativado"} · editar ✏️
                          </span>
                        </span>
                      </summary>
                      <ActionForm action={updateStudent} hidden={{ id: s.id }} submit="Salvar" size="sm" className="mt-2 space-y-2">
                        <input name="name" defaultValue={s.name} aria-label={`Nome de ${s.name}`} className={input} />
                        <input name="nickname" defaultValue={s.nickname ?? ""} aria-label={`Apelido de ${s.name}`} placeholder="Apelido" className={input} />
                      </ActionForm>
                    </details>
                  </td>
                  <td className="whitespace-nowrap p-3 font-mono text-[13px]">{s.cpfMasked}</td>
                  <td className="whitespace-nowrap p-3">{when(s.lastSeenAt)}</td>
                  <td className="whitespace-nowrap p-3">
                    {s.pwaInstalledAt ? "📲 sim" : "—"} · {push.has(s.id) ? "🔔 sim" : "🔕 não"}
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      <ActionForm
                        action={resetPassword}
                        hidden={{ id: s.id }}
                        submit="Senha = CPF"
                        variant="branco"
                        size="sm"
                        confirmText={`Voltar a senha de ${s.name} para o CPF?`}
                      />
                      <ActionForm
                        action={setStudentActive}
                        hidden={{ id: s.id, active: s.active ? "0" : "1" }}
                        submit={s.active ? "Desativar" : "Reativar"}
                        variant={s.active ? "perigo" : "menta"}
                        size="sm"
                        confirmText={s.active ? `Desativar ${s.name}? Ele(a) sai do sorteio e o ciclo é refeito sem ele(a).` : undefined}
                      />
                    </div>
                  </td>
                </tr>
              ))}
              {!students.length && (
                <tr>
                  <td colSpan={5} className="p-6 text-center font-bold text-ameixa-2">
                    Nenhum aluno ainda. Cole a lista acima para começar.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
