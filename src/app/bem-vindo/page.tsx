import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { getGame, getReceiverOf } from "@/lib/game";
import { firstName } from "@/lib/rules";
import { Onboarding } from "./onboarding";

export const metadata: Metadata = { title: "Bem-vindo(a)" };

export default async function BemVindoPage() {
  const user = await requireStudent();
  if (user.onboardedAt) redirect("/inicio");
  const game = await getGame();
  const receiver = game.status === "active" ? await getReceiverOf(game.id, user.id) : null;
  return (
    <Onboarding
      firstName={user.nickname ?? firstName(user.name)}
      initial={{ avatar: user.avatar, color: user.color, nickname: user.nickname ?? firstName(user.name) }}
      receiver={receiver ? { name: receiver.name, avatar: receiver.avatar, color: receiver.color } : null}
      vapidKey={process.env.VAPID_PUBLIC_KEY ?? null}
      extraLimit={game.extraLimit}
    />
  );
}
