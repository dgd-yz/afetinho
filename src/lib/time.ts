// Datas sempre no fuso da turma: troque a constante TZ abaixo se a sua escola usa outro (padrão: UTC−3, sem horário de verão).
// "Dia" é representado como string ISO "YYYY-MM-DD".

export const TZ = "America/Fortaleza";

const partsFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function localParts(d: Date = new Date()) {
  const p = Object.fromEntries(partsFmt.formatToParts(d).map((x) => [x.type, x.value]));
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    hhmm: `${p.hour}:${p.minute}`,
    hour: Number(p.hour),
  };
}

export function today(now: Date = new Date()): string {
  return localParts(now).date;
}

export function localDateOf(d: Date): string {
  return localParts(d).date;
}

function toUTC(day: string): Date {
  return new Date(`${day}T12:00:00Z`);
}

export function addDays(day: string, n: number): string {
  const d = toUTC(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 0 = domingo … 6 = sábado */
export function weekday(day: string): number {
  return toUTC(day).getUTCDay();
}

export function isWeekend(day: string): boolean {
  const w = weekday(day);
  return w === 0 || w === 6;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((toUTC(b).getTime() - toUTC(a).getTime()) / 86_400_000);
}

export function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const WEEKDAYS_SHORT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export function weekdayName(day: string): string {
  return WEEKDAYS[weekday(day)];
}

export function weekdayShort(day: string): string {
  return WEEKDAYS_SHORT[weekday(day)];
}

/** "03/12" */
export function ddmm(day: string): string {
  return `${day.slice(8, 10)}/${day.slice(5, 7)}`;
}

/** "quinta, 03/12" */
export function dayLabel(day: string): string {
  return `${weekdayName(day)}, ${ddmm(day)}`;
}

export function nextMonday(from: string): string {
  let d = addDays(from, 1);
  while (weekday(d) !== 1) d = addDays(d, 1);
  return d;
}

export function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}
