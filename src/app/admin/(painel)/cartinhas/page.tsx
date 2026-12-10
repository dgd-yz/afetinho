import type { Metadata } from "next";
import { eq, or } from "drizzle-orm";
import { schema } from "@/lib/db";
import { activeStudents, getGame } from "@/lib/game";
import { loadLetters } from "@/lib/letters";
import { dayLabel } from "@/lib/time";
import { setHidden } from "@/app/actions/admin";
import { LetterView } from "@/components/letter-view";
import { Card } from "@/components/ui";
import { ActionForm } from "../action-form";

export const metadata: Metadata = { title: "Painel · Cartinhas" };

const sel = "rounded-xl border-2 border-borda bg-white px-3 py-2 text-[15px] font-semibold";

function hora(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Fortaleza", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export default async function CartinhasPage({ searchParams }: PageProps<"/admin/cartinhas">) {
  const sp = await searchParams;
  const aluno = typeof sp.aluno === "string" && /^[0-9a-f-]{36}$/.test(sp.aluno) ? sp.aluno : "";
  const filtro = typeof sp.filtro === "string" ? sp.filtro : "todas";
  const game = await getGame();
  const students = await activeStudents();
  let letters = await loadLetters([
    eq(schema.messages.gameId, game.id),
    aluno ? or(eq(schema.messages.senderId, aluno), eq(schema.messages.recipientId, aluno)) : undefined,
  ]);
  if (filtro === "sinalizadas") letters = letters.filter((l) => l.flagged);
  if (filtro === "escondidas") letters = letters.filter((l) => l.hidden);
  if (filtro === "coringa") letters = letters.filter((l) => l.kind === "extra");
  if (filtro === "professor") letters = letters.filter((l) => l.kind === "teacher");
  if (filtro === "papel") letters = letters.filter((l) => l.channel === "paper");
  letters.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-5">
      <h1 className="font-display text-[30px] font-extrabold">Cartinhas</h1>
      <p className="text-[15px] text-ameixa-2">
        Só você vê esta tela. Esconda qualquer cartinha que fuja do clima de afeto — ela não aparece na revelação. Cartinhas com palavras suspeitas chegam marcadas como ⚠️.
      </p>
      <form className="flex flex-wrap items-end gap-2" method="get">
        <label className="text-[14px] font-bold">
          Aluno
          <select name="aluno" defaultValue={aluno} className={`${sel} mt-1 block`}>
            <option value="">Todos</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-[14px] font-bold">
          Mostrar
          <select name="filtro" defaultValue={filtro} className={`${sel} mt-1 block`}>
            <option value="todas">Todas</option>
            <option value="sinalizadas">⚠️ Sinalizadas</option>
            <option value="escondidas">Escondidas</option>
            <option value="coringa">Coringas</option>
            <option value="professor">Do professor</option>
            <option value="papel">Papel</option>
          </select>
        </label>
        <button type="submit" className="rounded-xl border-2 border-b-4 border-borda bg-white px-4 py-2 font-bold">
          Filtrar
        </button>
      </form>
      <p className="font-bold">{letters.length} cartinha(s)</p>
      <div className="grid gap-5 lg:grid-cols-2">
        {letters.map((l) => (
          <Card key={l.id} className={l.hidden ? "opacity-60" : l.flagged ? "border-coral" : ""}>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-[14px]">
              <span className="font-bold">
                {l.sender.name} → {l.recipient.name}
              </span>
              <span className="rounded-full bg-creme-2 px-2 py-0.5 font-bold">{l.kind === "extra" ? "🃏 Coringa" : l.kind === "teacher" ? "💌 Do professor" : l.day ? dayLabel(l.day) : ""}</span>
              {l.late && <span className="rounded-full bg-sol-claro px-2 py-0.5 font-bold">recuperada</span>}
              {l.flagged && <span className="rounded-full bg-coral/15 px-2 py-0.5 font-bold text-coral-esc">⚠️ sinalizada</span>}
              {l.hidden && <span className="rounded-full bg-ameixa px-2 py-0.5 font-bold text-white">escondida</span>}
              <span className="text-ameixa-2">{hora(l.createdAt)}</span>
            </div>
            <LetterView letter={l} giftInteractive={false} />
            <div className="mt-3 flex justify-end">
              <ActionForm
                action={setHidden}
                hidden={{ id: l.id, hidden: l.hidden ? "0" : "1" }}
                submit={l.hidden ? "Mostrar de novo" : "Esconder"}
                variant={l.hidden ? "menta" : "perigo"}
                size="sm"
              />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
