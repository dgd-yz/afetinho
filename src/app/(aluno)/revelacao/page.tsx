import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { getGame, getGiverOf } from "@/lib/game";
import { receivedBy, sentBy } from "@/lib/letters";
import { RevealExperience } from "./reveal-experience";

export const metadata: Metadata = { title: "Dia da Revelação" };

export default async function RevelacaoPage() {
  const user = await requireStudent();
  const game = await getGame();
  if (game.status !== "revealed") redirect("/caixinha");
  const [giver, received, sent] = await Promise.all([getGiverOf(game.id, user.id), receivedBy(game.id, user.id), sentBy(game.id, user.id)]);
  return (
    <RevealExperience
      giver={giver ? { id: giver.id, name: giver.name, avatar: giver.avatar, color: giver.color } : null}
      received={received}
      sent={sent}
    />
  );
}
