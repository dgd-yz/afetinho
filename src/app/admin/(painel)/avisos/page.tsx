import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { activeStudents, getGame } from "@/lib/game";
import { pushConfigured } from "@/lib/push";
import { sendBroadcast } from "@/app/actions/admin";
import { Card } from "@/components/ui";
import { PushToggle } from "@/components/push-toggle";
import { ActionForm } from "../action-form";

export const metadata: Metadata = { title: "Painel · Avisos" };

const input = "mt-1 block w-full rounded-xl border-2 border-borda bg-white px-3 py-2.5 text-[16px] font-semibold focus:border-tangerina focus:outline-none";

export default async function AvisosPage() {
  const [game, students, subs, log] = await Promise.all([
    getGame(),
    activeStudents(),
    db.selectDistinct({ userId: schema.pushSubscriptions.userId }).from(schema.pushSubscriptions),
    db.select().from(schema.notificationLog).orderBy(desc(schema.notificationLog.createdAt)).limit(15),
  ]);
  const withPush = new Set(subs.map((s) => s.userId));
  const missing = students.filter((s) => !withPush.has(s.id));

  return (
    <div className="space-y-6">
      <h1 className="font-display text-[30px] font-extrabold">Avisos e lembretes</h1>
      {!pushConfigured() && (
        <p role="alert" className="rounded-2xl bg-coral/10 p-4 font-bold text-coral-esc">
          As chaves VAPID não estão configuradas no servidor — notificações desligadas. Veja o guia de deploy.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-[22px] font-bold">Lembretes automáticos</h2>
          <p className="mt-1 text-[15px]">
            Dias de aula, às <b>{game.settings.reminderTimes.join(", ") || "—"}</b>, só para quem ainda não escreveu. As mensagens nunca citam o nome do amigo (a tela de bloqueio pode ser vista por outros). Horários editáveis em Brincadeira.
          </p>
          <h3 className="mt-4 font-display text-[17px] font-bold">Últimos envios</h3>
          <ul className="mt-2 space-y-1 text-[14px]">
            {log.map((l) => (
              <li key={l.slot}>
                {l.slot} · <b>{l.sentCount}</b> aluno(s)
              </li>
            ))}
            {!log.length && <li className="text-ameixa-2">Nenhum ainda.</li>}
          </ul>
        </Card>

        <Card>
          <h2 className="font-display text-[22px] font-bold">Mandar um aviso agora</h2>
          <ActionForm action={sendBroadcast} submit="Enviar aviso 📣" className="mt-3 space-y-3">
            <div>
              <label htmlFor="title" className="text-[14px] font-bold">
                Título
              </label>
              <input id="title" name="title" maxLength={80} defaultValue="Recado do professor 💛" className={input} required />
            </div>
            <div>
              <label htmlFor="body" className="text-[14px] font-bold">
                Mensagem
              </label>
              <textarea id="body" name="body" maxLength={200} rows={3} className={input} required />
            </div>
            <fieldset className="flex flex-wrap gap-4 text-[15px]">
              <legend className="text-[14px] font-bold">Para</legend>
              <label className="flex items-center gap-2">
                <input type="radio" name="target" value="todos" defaultChecked className="h-5 w-5 accent-tangerina" /> Toda a turma
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="target" value="pendentes" className="h-5 w-5 accent-tangerina" /> Só quem não escreveu hoje
              </label>
            </fieldset>
          </ActionForm>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-[22px] font-bold">Sem lembrete ativo ({missing.length})</h2>
          <p className="text-[14px] text-ameixa-2">Ajude esses alunos em sala: instalar o app e tocar em “Ativar lembretes”. Imprima o cartaz com QR code.</p>
          <ul className="mt-3 columns-1 text-[15px] sm:columns-2">
            {missing.map((s) => (
              <li key={s.id} className="font-semibold">
                {s.name}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-display text-[22px] font-bold">Receber no meu celular</h2>
          <p className="mb-3 text-[14px] text-ameixa-2">Ative aqui para testar como os alunos recebem as notificações.</p>
          <PushToggle vapidKey={process.env.VAPID_PUBLIC_KEY ?? null} />
        </Card>
      </div>
    </div>
  );
}
