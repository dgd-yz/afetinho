import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { getGame, getReceiverOf } from "@/lib/game";
import { SorteioClient } from "./sorteio-client";

export const metadata: Metadata = { title: "O sorteio" };

export default async function SorteioPage() {
  const user = await requireStudent();
  const game = await getGame();
  if (game.status === "setup") redirect("/inicio");
  const r = await getReceiverOf(game.id, user.id);
  if (!r) redirect("/inicio");
  return <SorteioClient receiver={{ name: r.name, avatar: r.avatar, color: r.color }} />;
}
