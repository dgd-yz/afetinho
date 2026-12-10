"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Hoje" },
  { href: "/admin/brincadeira", label: "Brincadeira" },
  { href: "/admin/alunos", label: "Alunos" },
  { href: "/admin/papel", label: "Papel" },
  { href: "/admin/cartinhas", label: "Cartinhas" },
  { href: "/admin/escrever", label: "Escrever 💌" },
  { href: "/admin/avisos", label: "Avisos" },
  { href: "/admin/telao", label: "Telão" },
  { href: "/admin/cartaz", label: "Cartaz QR" },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Seções do painel" className="no-scrollbar mx-auto max-w-6xl overflow-x-auto px-2">
      <ul className="flex gap-1 pb-2">
        {ITEMS.map((i) => {
          const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={`block whitespace-nowrap rounded-xl px-3 py-2 text-[15px] font-bold ${active ? "bg-sol-claro text-ameixa" : "text-ameixa-2 hover:bg-creme-2"}`}
              >
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
