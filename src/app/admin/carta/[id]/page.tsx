import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { getGame } from "@/lib/game";
import { firstName } from "@/lib/rules";
import { Mascot } from "@/components/mascot";
import { ButtonLink } from "@/components/ui";
import { Composer } from "@/app/(aluno)/escrever/composer";

export const metadata: Metadata = { title: "Painel · Escrever cartinha" };

function Closed({ text }: { text: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-5 text-center">
      <Mascot mood="wink" size={120} />
      <h1 className="font-display text-[26px] font-bold">{text}</h1>
      <ButtonLink href="/admin/escrever" variant="tangerina" size="lg">
        Voltar para a lista
      </ButtonLink>
    </main>
  );
}

// Fora do layout do painel de propósito: a tela de escrever ocupa o celular todo, igual à do aluno.
export default async function CartaDoProfessorPage({ params }: PageProps<"/admin/carta/[id]">) {
  const me = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return <Closed text="Aluno não encontrado." />;
  const game = await getGame();
  if (game.status === "setup") return <Closed text="Dá para escrever quando a brincadeira começar." />;
  const [r] = await db
    .select()
    .from(schema.users)
    .where(and(eq(schema.users.id, id), eq(schema.users.role, "student"), eq(schema.users.active, true)))
    .limit(1);
  if (!r) return <Closed text="Aluno não encontrado." />;
  const [already] = await db
    .select({ id: schema.messages.id })
    .from(schema.messages)
    .where(and(eq(schema.messages.gameId, game.id), eq(schema.messages.kind, "teacher"), eq(schema.messages.recipientId, r.id)))
    .limit(1);
  if (already) return <Closed text={`Você já mandou sua cartinha para ${r.nickname ?? firstName(r.name)} ✅`} />;

  return (
    <Composer
      kind="teacher"
      draftKey={`professor:${r.id}`}
      heading="Sua cartinha"
      subheading={`Assinada como ${me.name} · abre no Dia da Revelação`}
      recipient={{ name: r.nickname ?? firstName(r.name), fullName: r.name, avatar: r.avatar, color: r.color, id: r.id }}
      prompt=""
      late={false}
    />
  );
}
