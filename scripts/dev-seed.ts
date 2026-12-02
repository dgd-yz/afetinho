// Turma de TESTE para experimentar o app no computador (nunca em produção).
// Uso: npx tsx --env-file=.env.local scripts/dev-seed.ts --reset
// Cria 6 alunos fictícios com CPFs inventados (válidos só no formato), sorteia e começa a brincadeira
// com algumas cartinhas já escritas. Com --admin (ou --admin-only, sem mexer nos dados), imprime um cookie de sessão de professor para testes locais.
import { createHash, createHmac, randomBytes } from "node:crypto";
import { eq, isNotNull } from "drizzle-orm";
import { db, schema } from "../src/lib/db";
import { getGame, runDraw } from "../src/lib/game";
import { addDays, today, weekday } from "../src/lib/time";
import { firstName, prettyName } from "../src/lib/rules";

const url = process.env.DATABASE_URL ?? "";
if (process.env.NODE_ENV === "production" || !/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
  console.error("dev-seed só roda com banco local.");
  process.exit(1);
}

function fakeCpf(base: number): string {
  const d = String(base).padStart(9, "0").split("").map(Number);
  for (const n of [9, 10]) {
    const s = d.reduce((acc, v, i) => acc + v * (n + 1 - i), 0);
    d.push(((s * 10) % 11) % 10);
  }
  return d.join("");
}
const hashCpf = (digits: string) => createHmac("sha256", process.env.CPF_PEPPER!).update(digits).digest("hex");

const ALUNOS = ["ANA TESTE ALVES", "BRUNO TESTE BRITO", "CARLA TESTE COSTA", "DAVI TESTE DIAS", "ELISA TESTE EVANGELISTA", "FÁBIO TESTE FARIAS"];
const AVATARES = ["🦊", "🐼", "🐸", "🦁", "🐨", "🐙"];
const CORES = ["#FFC93C", "#FF8A3D", "#2EC4B6", "#B892FF", "#F0504C", "#7BD389"];

async function main() {
  if (process.argv.includes("--admin-only")) {
    await adminSession();
    process.exit(0);
  }
  if (process.argv.includes("--reset")) {
    await db.delete(schema.notificationLog);
    await db.delete(schema.attachments);
    await db.delete(schema.messages);
    await db.delete(schema.assignments);
    await db.delete(schema.drawRestrictions);
    await db.delete(schema.daysOff);
    await db.delete(schema.games);
    await db.delete(schema.sessions);
    await db.delete(schema.users).where(eq(schema.users.role, "student"));
  }

  const t = today();
  // começa na segunda desta semana para ter dias passados (recuperar) e futuros
  const start = addDays(t, -((weekday(t) + 6) % 7));
  const game = await getGame();
  await db
    .update(schema.games)
    .set({ startDate: start, endDate: addDays(start, 3), status: "setup", drawnAt: null, startedAt: null, revealedAt: null })
    .where(eq(schema.games.id, game.id));

  console.log("\nAlunos de teste (login = CPF, senha = CPF):");
  for (const [i, nome] of ALUNOS.entries()) {
    const cpf = fakeCpf(123456000 + i * 7);
    const onboarded = i < ALUNOS.length - 1; // o último entra pela primeira vez
    await db
      .insert(schema.users)
      .values({
        name: prettyName(nome),
        nickname: firstName(prettyName(nome)),
        cpfHash: hashCpf(cpf),
        cpfMasked: `***.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-**`,
        avatar: AVATARES[i],
        color: CORES[i],
        onboardedAt: onboarded ? new Date() : null,
      })
      .onConflictDoNothing();
    console.log(`  ${nome.padEnd(26)} ${cpf}${onboarded ? "" : "   (primeiro acesso)"}`);
  }

  const g = await getGame();
  const r = await runDraw(g);
  if (!r.ok) throw new Error(r.error);
  await db.update(schema.games).set({ status: "active", startedAt: new Date() }).where(eq(schema.games.id, g.id));
  await db.update(schema.users).set({ drawSeenAt: new Date() }).where(isNotNull(schema.users.onboardedAt));

  const pairs = await db.select().from(schema.assignments).where(eq(schema.assignments.gameId, g.id));
  const students = await db.select().from(schema.users).where(eq(schema.users.role, "student"));
  const byName = new Map(students.map((s) => [s.name.toLocaleUpperCase("pt-BR"), s]));
  const recv = (name: string) => pairs.find((p) => p.giverId === byName.get(name)!.id)!.receiverId;
  const yesterday = addDays(t, -1);
  const letters = [
    { who: "ANA TESTE ALVES", day: start, body: "Oi, amigo do afeto! Que a sua semana seja leve e cheia de risadas. Você deixa a sala mais alegre! 🌻" },
    { who: "ANA TESTE ALVES", day: yesterday, body: "Hoje lembrei de você quando ouvi uma música boa. Bora ter um dia incrível! 🎶" },
    { who: "BRUNO TESTE BRITO", day: start, body: "Bom dia! Passando para dizer que você é muito gente boa. Bebe água e sorria! 💧😄" },
    { who: "CARLA TESTE COSTA", day: yesterday, body: "Cartinha de papel transcrita pelo professor: você é demais!", paper: true },
  ];
  for (const l of letters) {
    if (l.day > t) continue;
    await db
      .insert(schema.messages)
      .values({
        gameId: g.id,
        kind: "daily",
        senderId: byName.get(l.who)!.id,
        recipientId: recv(l.who),
        day: l.day,
        body: l.body,
        channel: l.paper ? "paper" : "site",
        stickers: l.paper ? [] : ["abraco", "estrela"],
        gift: l.paper ? null : "meia",
        createdAt: new Date(`${l.day}T10:00:00-03:00`), // escrita no próprio dia
      })
      .onConflictDoNothing();
  }
  await db.insert(schema.messages).values({
    gameId: g.id,
    kind: "extra",
    senderId: byName.get("DAVI TESTE DIAS")!.id,
    recipientId: byName.get("ANA TESTE ALVES")!.id,
    body: "Coringa! Só para dizer que você é uma ótima colega de grupo. 🃏",
    stickers: ["tamojunto"],
  });
  console.log(`\nBrincadeira ativa de ${start} a ${addDays(start, 3)}, sorteio feito, ${letters.length + 1} cartinhas de exemplo.`);

  if (process.argv.includes("--admin")) await adminSession();
  process.exit(0);
}

/** Sessão de professor para testar o painel localmente sem digitar a senha. */
async function adminSession() {
  const username = (process.env.ADMIN_USER ?? "professor").toLowerCase();
  let [admin] = await db.select().from(schema.users).where(eq(schema.users.username, username)).limit(1);
  if (!admin) {
    [admin] = await db
      .insert(schema.users)
      .values({ role: "admin", name: "Professor(a)", username, avatar: "🦉", color: "#B892FF", onboardedAt: new Date() })
      .returning();
  }
  const token = randomBytes(32).toString("base64url");
  await db.insert(schema.sessions).values({
    id: createHash("sha256").update(token).digest("hex"),
    userId: admin.id,
    expiresAt: new Date(Date.now() + 86_400_000),
  });
  console.log(`\nCookie de professor (só para teste local, vale 24h): afeto_sess=${token}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
