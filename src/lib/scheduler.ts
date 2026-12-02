// Lembretes automáticos: nos horários configurados, só em dias letivos,
// só para quem ainda não escreveu a cartinha do dia.
// As notificações NUNCA citam o nome do amigo (a tela de bloqueio pode ser vista por outros).
import { eq } from "drizzle-orm";
import { db, schema } from "./db";
import { activeStudents, allStreaks, getGame, getOffDays } from "./game";
import { sendPush, type PushPayload } from "./push";
import { hhmmToMinutes, isWeekend, localParts } from "./time";

const MORNING = [
  { title: "Bom dia! ☀️", body: "Sua cartinha de hoje ainda tá em branco 👀 Bora começar o dia espalhando afeto?" },
  { title: "Psiu! ✉️", body: "Seu amigo do afeto tá esperando a cartinha de hoje. Leva 2 minutinhos!" },
  { title: "Afetinho chegou 💛", body: "Que tal um elogio sincero logo cedo? Sua cartinha de hoje te espera." },
];
const MIDDAY = [
  { title: "Intervalo = hora da cartinha 🍪", body: "Ainda dá tempo de escrever a cartinha de hoje!" },
  { title: "Ei, você! 👋", body: "A cartinha de hoje ainda não foi lacrada. Bora?" },
  { title: "Desafio do dia 💡", body: "Tem um desafio novo te esperando no app. Escreve rapidinho!" },
];
const EVENING = [
  { title: "Última chamada! 🔥", body: "Sua cartinha de hoje ainda tá em branco. Não deixa o dia acabar!" },
  { title: "Afetinho tá preocupado 🥺", body: "Hoje ainda não teve cartinha… dá tempo até meia-noite!" },
];

function pick<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length];
}

export function reminderFor(slotIndex: number, totalSlots: number, streak: number, seed: number): PushPayload {
  const isLast = slotIndex === totalSlots - 1;
  if (isLast && streak > 0) {
    return {
      title: `Sua ofensiva de ${streak} ${streak === 1 ? "dia" : "dias"} tá em perigo! 🔥`,
      body: "Escreva a cartinha de hoje antes da meia-noite pra não perder a chama.",
      tag: "lembrete",
    };
  }
  const base = isLast ? pick(EVENING, seed) : slotIndex === 0 ? pick(MORNING, seed) : pick(MIDDAY, seed);
  return { ...base, tag: "lembrete" };
}

export async function tickReminders(now = new Date()) {
  const game = await getGame();
  if (game.status !== "active") return;
  const { date, hhmm } = localParts(now);
  if (date < game.startDate || date > game.endDate || isWeekend(date)) return;
  if ((await getOffDays(game.id)).has(date)) return;

  const times = [...game.settings.reminderTimes].filter((t) => /^\d{2}:\d{2}$/.test(t)).sort();
  const nowMin = hhmmToMinutes(hhmm);
  for (let i = 0; i < times.length; i++) {
    const tm = hhmmToMinutes(times[i]);
    if (nowMin < tm || nowMin >= tm + 20) continue;
    const slot = `${date} ${times[i]}`;
    const inserted = await db.insert(schema.notificationLog).values({ slot }).onConflictDoNothing().returning();
    if (!inserted.length) continue;
    const [students, streaks] = await Promise.all([activeStudents(), allStreaks(game)]);
    const pending = students.filter((s) => !streaks.get(s.id)?.byDay.has(date)).map((s) => s.id);
    const seed = Number(date.replaceAll("-", ""));
    const sent = await sendPush(pending, (uid) => reminderFor(i, times.length, streaks.get(uid)?.streak ?? 0, seed + uid.charCodeAt(0)));
    await db.update(schema.notificationLog).set({ sentCount: sent }).where(eq(schema.notificationLog.slot, slot));
    console.log(`[lembretes] ${slot}: ${sent} aluno(s) notificados de ${pending.length} pendentes`);
  }
}
