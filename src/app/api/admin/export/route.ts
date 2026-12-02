import { getCurrentUser } from "@/lib/auth";
import { activeStudents, allStreaks, getGame, getOffDays } from "@/lib/game";
import { buildDays, dayState } from "@/lib/rules";
import { today } from "@/lib/time";

const LABEL: Record<string, string> = {
  done: "app",
  paper: "papel",
  recovered: "recuperada",
  open: "FALTOU",
  today: "pendente",
  future: "",
  bonus: "",
  "bonus-done": "bônus",
};

function csv(v: string | number) {
  const s = String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return new Response(null, { status: 403 });
  const game = await getGame();
  const t = today();
  const [students, streaks, off] = await Promise.all([activeStudents(), allStreaks(game), getOffDays(game.id)]);
  const days = buildDays(game, off, t);
  const header = ["Aluno", ...days.map((d) => d.day.split("-").reverse().join("/")), "Ofensiva", "Escritas"];
  const lines = [header.map(csv).join(";")];
  for (const s of students) {
    const st = streaks.get(s.id);
    const cells = days.map((d) => LABEL[dayState(d, st?.byDay.get(d.day))]);
    lines.push([s.name, ...cells, st?.streak ?? 0, st?.byDay.size ?? 0].map(csv).join(";"));
  }
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="amigo-do-afeto-participacao-${t}.csv"`,
    },
  });
}
