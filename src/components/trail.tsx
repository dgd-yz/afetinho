import Link from "next/link";
import { Check, Gift, History, Lock, Minus, NotebookPen, PenLine, Bandage, Sofa } from "lucide-react";
import type { TrailDay } from "@/lib/game";
import { ddmm, weekdayName, weekdayShort } from "@/lib/time";
import { Mascot, type MascotMood } from "./mascot";

const OFFSETS = [0, 56, 84, 56, 0, -56, -84, -56];

const LABEL: Record<TrailDay["state"], string> = {
  done: "escrita no prazo",
  recovered: "recuperada",
  paper: "entregue no papel",
  today: "escrever cartinha de hoje",
  open: "em aberto — recuperar",
  future: "ainda não chegou",
  bonus: "dia bônus",
  "bonus-done": "cartinha bônus escrita",
};

/** Dia em aberto que não dá mais para escrever (ex.: depois da revelação). */
function isClosed(d: TrailDay) {
  return !d.canWrite && (d.state === "open" || d.state === "today");
}

function nodeStyle(d: TrailDay) {
  const small = !d.required;
  const size = small ? "h-14 w-14" : "h-[72px] w-[72px]";
  if (isClosed(d)) return `${size} bg-[#f1e8dc] text-[#9a8b7e]`;
  switch (d.state) {
    case "done":
    case "paper":
      return `${size} bg-sol text-ameixa border-b-[6px] border-sol-esc`;
    case "bonus-done":
      return `${size} bg-menta text-ameixa border-b-[5px] border-menta-esc`;
    case "recovered":
      return `${size} bg-sol-claro text-ameixa border-[3px] border-dashed border-sol-esc`;
    case "today":
      return `${size} bg-coral text-white border-b-[6px] border-coral-esc animate-pulse-ring`;
    case "open":
      return `${size} bg-[#eadfd2] text-ameixa border-b-[6px] border-[#c9b8a6]`;
    case "bonus":
      return `${size} bg-white text-ameixa-2 border-[3px] border-dashed border-borda`;
    default:
      return `${size} bg-[#f1e8dc] text-[#9a8b7e]`;
  }
}

function Icon({ d }: { d: TrailDay }) {
  const s = d.required ? 32 : 24;
  const p = { size: s, strokeWidth: 3, "aria-hidden": true } as const;
  if (isClosed(d)) return <Minus {...p} />;
  switch (d.state) {
    case "done":
    case "bonus-done":
      return <Check {...p} />;
    case "paper":
      return <NotebookPen {...p} />;
    case "recovered":
      return <Bandage {...p} />;
    case "today":
      return <PenLine {...p} />;
    case "open":
      return <History {...p} />;
    case "bonus":
      return <Sofa {...p} />;
    default:
      return <Lock {...p} />;
  }
}

export function Trail({ days, mood, revealed }: { days: TrailDay[]; mood: MascotMood; revealed: boolean }) {
  return (
    <ol className="relative flex flex-col items-center gap-5 py-4" aria-label="Trilha do Afeto: seus dias de cartinha">
      {days.map((d, i) => {
        const x = OFFSETS[i % OFFSETS.length];
        const label = `${weekdayName(d.day)}, ${ddmm(d.day)}: ${isClosed(d) ? "sem cartinha" : LABEL[d.state]}`;
        const inner = (
          <span className={`flex items-center justify-center rounded-full transition-transform ${nodeStyle(d)} ${d.canWrite ? "active:scale-95" : ""}`}>
            <Icon d={d} />
          </span>
        );
        const showMascot = d.isToday;
        return (
          <li key={d.day} className="relative" style={{ transform: `translateX(${x}px)` }}>
            <div className="flex flex-col items-center animate-pop" style={{ animationDelay: `${i * 60}ms` }}>
            {showMascot && (
              <span className={`absolute top-0 ${x >= 0 ? "right-full mr-3" : "left-full ml-3"}`}>
                <Mascot mood={mood} size={60} />
              </span>
            )}
            {d.canWrite ? (
              <Link href={`/escrever?dia=${d.day}`} aria-label={label} className="rounded-full">
                {inner}
              </Link>
            ) : (
              <span role="img" aria-label={label}>
                {inner}
              </span>
            )}
            <span className={`mt-1 text-[12px] font-bold ${d.isToday ? "text-coral-esc" : "text-ameixa-2"}`} aria-hidden="true">
              {d.isToday ? "hoje" : `${weekdayShort(d.day)} ${ddmm(d.day)}`}
              {d.state === "open" && d.canWrite && <span className="block text-center text-coral-esc">recuperar</span>}
            </span>
            </div>
          </li>
        );
      })}
      <li className="relative flex flex-col items-center animate-pop" style={{ animationDelay: `${days.length * 60}ms` }}>
        {revealed ? (
          <Link
            href="/revelacao"
            aria-label="Dia da Revelação: abrir minhas cartinhas"
            className="flex h-24 w-24 animate-shake items-center justify-center rounded-full border-b-[7px] border-tangerina-esc bg-tangerina text-white"
          >
            <Gift size={44} strokeWidth={2.6} aria-hidden="true" />
          </Link>
        ) : (
          <span role="img" aria-label="Dia da Revelação (bloqueado até o professor liberar)" className="flex h-24 w-24 items-center justify-center rounded-full border-b-[7px] border-tangerina-esc bg-tangerina text-white">
            <Gift size={44} strokeWidth={2.6} aria-hidden="true" />
          </span>
        )}
        <span className="mt-1 text-[12px] font-bold text-ameixa-2" aria-hidden="true">
          revelação
        </span>
      </li>
    </ol>
  );
}
