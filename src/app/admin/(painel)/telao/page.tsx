import type { Metadata } from "next";
import { and, count, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { activeStudents, getGame } from "@/lib/game";
import { Card } from "@/components/ui";
import { Telao, type TelaoPair } from "./telao-client";

export const metadata: Metadata = { title: "Painel · Telão" };

export default async function TelaoPage() {
  const game = await getGame();
  const [students, pairs, counts] = await Promise.all([
    activeStudents(),
    db.select().from(schema.assignments).where(eq(schema.assignments.gameId, game.id)),
    db
      .select({ s: schema.messages.senderId, r: schema.messages.recipientId, n: count() })
      .from(schema.messages)
      .where(and(eq(schema.messages.gameId, game.id), eq(schema.messages.hidden, false)))
      .groupBy(schema.messages.senderId, schema.messages.recipientId),
  ]);

  if (!pairs.length) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-[30px] font-extrabold">Telão da revelação</h1>
        <Card>
          <p className="font-bold">Faça o sorteio primeiro (aba Brincadeira).</p>
        </Card>
      </div>
    );
  }

  const U = new Map(students.map((s) => [s.id, s]));
  const giverOf = new Map(pairs.map((p) => [p.receiverId, p.giverId]));
  const n = new Map(counts.map((c) => [`${c.s}>${c.r}`, c.n]));

  // Segue a corrente do sorteio: quem foi revelado vira o próximo a descobrir o seu amigo.
  const ordered: TelaoPair[] = [];
  const seen = new Set<string>();
  for (const start of students.map((s) => s.id)) {
    let cur: string | undefined = start;
    while (cur && !seen.has(cur) && giverOf.has(cur)) {
      seen.add(cur);
      const g: string = giverOf.get(cur)!;
      const r = U.get(cur);
      const gv = U.get(g);
      if (r && gv) {
        ordered.push({
          receiver: { name: r.nickname || r.name, avatar: r.avatar, color: r.color },
          giver: { name: gv.nickname || gv.name, avatar: gv.avatar, color: gv.color },
          letters: n.get(`${g}>${cur}`) ?? 0,
        });
      }
      cur = g;
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="font-display text-[30px] font-extrabold">Telão da revelação</h1>
      {game.status !== "revealed" && (
        <p className="rounded-2xl bg-sol-claro p-4 text-[15px] font-semibold">
          A brincadeira ainda não foi revelada no app. Você pode usar o telão antes; os alunos só veem as cartinhas no celular quando você clicar em <b>Revelar</b> na aba Brincadeira.
        </p>
      )}
      <p className="text-[15px] text-ameixa-2">
        Ligue o projetor, toque em <b>Tela cheia</b> e avance com <kbd className="rounded bg-creme-2 px-1.5">espaço</kbd> ou clicando. A ordem segue a corrente do sorteio: quem é revelado descobre o seu amigo em seguida.
      </p>
      <Telao pairs={ordered} />
    </div>
  );
}
