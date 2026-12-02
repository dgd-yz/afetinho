import { LogOut } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getGame } from "@/lib/game";
import { logout } from "@/app/actions/auth";
import { Mascot } from "@/components/mascot";
import { AdminNav } from "./admin-nav";

const STATUS = { setup: "Preparando", active: "Em andamento", revealed: "Revelada" } as const;

export default async function PainelLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  const game = await getGame();
  return (
    <div className="min-h-dvh">
      <header className="border-b-2 border-borda bg-white no-print">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Mascot mood="proud" size={44} bob={false} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[20px] font-bold leading-tight">Painel do professor</p>
            <p className="text-[13px] text-ameixa-2">
              {game.name} · <span className="font-bold">{STATUS[game.status]}</span>
            </p>
          </div>
          <form action={logout}>
            <button type="submit" className="inline-flex h-11 items-center gap-2 rounded-xl px-3 font-bold text-ameixa-2 hover:bg-creme-2" aria-label="Sair do painel">
              <LogOut aria-hidden="true" size={20} /> <span className="hidden sm:inline">Sair</span>
            </button>
          </form>
        </div>
        <AdminNav />
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
