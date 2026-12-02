"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Mail, Sparkles, UserRound } from "lucide-react";

const ITEMS = [
  { href: "/inicio", label: "Início", Icon: Home },
  { href: "/caixinha", label: "Caixinha", Icon: Mail },
  { href: "/coringa", label: "Coringa", Icon: Sparkles },
  { href: "/perfil", label: "Perfil", Icon: UserRound },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-borda bg-white/95 backdrop-blur pb-safe no-print">
      <ul className="mx-auto flex max-w-md justify-around px-2">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = path === href;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`mx-1 my-1.5 flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[12px] font-bold transition-colors ${
                  active ? "bg-sol-claro text-ameixa" : "text-ameixa-2 hover:bg-creme-2"
                }`}
              >
                <Icon aria-hidden="true" size={24} strokeWidth={active ? 2.6 : 2.1} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
