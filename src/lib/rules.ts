// Regras puras da brincadeira (sem banco) — usadas no servidor e testadas com Vitest.
import { eachDay, isWeekend, localDateOf } from "./time";

export type GameStatus = "setup" | "active" | "revealed";

export type GameLike = {
  status: GameStatus;
  startDate: string;
  endDate: string;
  settings: { allowWeekend: boolean };
};

export type DayInfo = {
  day: string;
  /** dia letivo (seg–sex que não é "dia sem aula") */
  required: boolean;
  future: boolean;
  isToday: boolean;
  dayOff: boolean;
  weekend: boolean;
};

export type MsgLite = {
  day: string | null;
  channel: "site" | "paper";
  createdAt: Date;
};

export type DayState =
  | "done" // escrita no próprio dia
  | "recovered" // escrita depois (recuperada)
  | "paper" // entregue no papel
  | "today" // hoje, ainda não escrita
  | "open" // dia letivo que passou em branco
  | "future"
  | "bonus" // fim de semana / sem aula, sem cartinha
  | "bonus-done"; // fim de semana / sem aula, com cartinha

export function buildDays(game: Pick<GameLike, "startDate" | "endDate">, offDays: Set<string>, todayStr: string): DayInfo[] {
  if (game.endDate < game.startDate) return [];
  return eachDay(game.startDate, game.endDate).map((day) => {
    const weekend = isWeekend(day);
    const dayOff = offDays.has(day);
    return {
      day,
      required: !weekend && !dayOff,
      future: day > todayStr,
      isToday: day === todayStr,
      dayOff,
      weekend,
    };
  });
}

export function isOnTime(m: MsgLite): boolean {
  return m.channel === "paper" || (m.day !== null && localDateOf(m.createdAt) === m.day);
}

export function dayState(d: DayInfo, m: MsgLite | undefined): DayState {
  if (m) {
    if (!d.required) return "bonus-done";
    if (m.channel === "paper") return "paper";
    return isOnTime(m) ? "done" : "recovered";
  }
  if (d.future) return "future";
  if (!d.required) return "bonus";
  if (d.isToday) return "today";
  return "open";
}

export function canWriteDay(game: GameLike, d: DayInfo | undefined, hasMessage: boolean): boolean {
  if (!d || game.status !== "active" || hasMessage || d.future) return false;
  if (!d.required && !game.settings.allowWeekend) return false;
  return true;
}

export type StreakInfo = {
  streak: number;
  best: number;
  shields: number;
  shieldsUsed: number;
  pendingToday: boolean;
  atRisk: boolean;
};

export const SHIELD_EVERY = 3;
export const SHIELD_MAX = 1;

/**
 * Ofensiva: +1 por dia letivo com cartinha no próprio dia (ou papel).
 * Dia letivo que passa em branco (ou só recuperado depois) zera — a não ser que haja escudo.
 * Fim de semana e dias sem aula não contam nem quebram.
 */
export function computeStreak(days: DayInfo[], byDay: Map<string, MsgLite>, todayStr: string): StreakInfo {
  let streak = 0;
  let best = 0;
  let shields = 0;
  let shieldsUsed = 0;
  let run = 0;
  for (const d of days) {
    if (!d.required || d.day > todayStr) continue;
    const m = byDay.get(d.day);
    if (m && isOnTime(m)) {
      streak++;
      run++;
      best = Math.max(best, streak);
      if (run % SHIELD_EVERY === 0 && shields < SHIELD_MAX) shields++;
    } else if (d.day === todayStr) {
      // ainda dá tempo hoje
    } else if (shields > 0) {
      shields--;
      shieldsUsed++;
      run = 0;
    } else {
      streak = 0;
      run = 0;
    }
  }
  const t = days.find((d) => d.day === todayStr);
  const pendingToday = !!t && t.required && !byDay.has(todayStr);
  return { streak, best, shields, shieldsUsed, pendingToday, atRisk: pendingToday && streak > 0 };
}

export function openDays(days: DayInfo[], byDay: Map<string, MsgLite>, todayStr: string): string[] {
  return days.filter((d) => d.required && d.day < todayStr && !byDay.has(d.day)).map((d) => d.day);
}

/**
 * Sorteio em ciclo único: cada um escreve para o próximo da fila embaralhada.
 * Garante que ninguém tira a si mesmo e que não existe "um tirou o outro" (n ≥ 3).
 */
export function drawCycle(
  ids: string[],
  forbidden: Array<[string, string]>,
  randomInt: (maxExclusive: number) => number,
  attempts = 5000,
): Array<{ giverId: string; receiverId: string }> | null {
  if (ids.length < 3) return null;
  const forb = new Set<string>();
  for (const [a, b] of forbidden) {
    forb.add(`${a}|${b}`);
    forb.add(`${b}|${a}`);
  }
  const arr = [...ids];
  for (let t = 0; t < attempts; t++) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    let ok = true;
    for (let i = 0; i < arr.length; i++) {
      if (forb.has(`${arr[i]}|${arr[(i + 1) % arr.length]}`)) {
        ok = false;
        break;
      }
    }
    if (ok) return arr.map((giverId, i) => ({ giverId, receiverId: arr[(i + 1) % arr.length] }));
  }
  return null;
}

/** Nome em maiúsculas da planilha → "Fulana de Tal da Silva" */
export function prettyName(raw: string): string {
  const small = new Set(["de", "da", "do", "das", "dos", "e"]);
  return raw
    .trim()
    .toLocaleLowerCase("pt-BR")
    .split(/\s+/)
    .map((w, i) => (i > 0 && small.has(w) ? w : w.charAt(0).toLocaleUpperCase("pt-BR") + w.slice(1)))
    .join(" ");
}

export function firstName(name: string): string {
  const first = name.trim().split(/\s+/)[0] ?? name;
  // nomes vindos em MAIÚSCULAS (lista da escola) viram "Ana"
  return first === first.toLocaleUpperCase("pt-BR") ? prettyName(first) : first;
}

export type ParsedStudent = { name: string; cpf: string };

/** Aceita linhas "NOME;CPF", "NOME, CPF", "NOME<tab>CPF" ou "NOME 000.000.000-00" (copiado do PDF). */
/** Confere os dígitos verificadores do CPF (pega erro de digitação na lista). */
export function isValidCpf(digits: string): boolean {
  if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) return false;
  const d = digits.split("").map(Number);
  for (const n of [9, 10]) {
    const sum = d.slice(0, n).reduce((acc, v, i) => acc + v * (n + 1 - i), 0);
    if (((sum * 10) % 11) % 10 !== d[n]) return false;
  }
  return true;
}

export function parseStudentList(text: string): { ok: ParsedStudent[]; errors: string[] } {
  const ok: ParsedStudent[] = [];
  const errors: string[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const m = line.match(/(\d{3}\.?\d{3}\.?\d{3}-?\d{2})\s*$/);
    if (!m) {
      errors.push(line);
      continue;
    }
    const cpf = m[1].replace(/\D/g, "");
    const name = line.slice(0, m.index).replace(/[;,\t]+\s*$/, "").trim();
    if (!name || cpf.length !== 11) {
      errors.push(line);
      continue;
    }
    if (!isValidCpf(cpf)) {
      errors.push(`${name} (CPF com número errado — confira)`);
      continue;
    }
    ok.push({ name: prettyName(name), cpf });
  }
  return { ok, errors };
}
