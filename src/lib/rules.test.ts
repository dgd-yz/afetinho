import { describe, expect, it } from "vitest";
import { buildDays, canWriteDay, computeStreak, dayState, drawCycle, isValidCpf, openDays, parseStudentList, prettyName, type MsgLite } from "./rules";
import { moderate } from "./moderation";
import { addDays, isWeekend, today, weekday } from "./time";

// Semana de teste: seg 07/12/2026 a qui 10/12/2026 (+ fim de semana para testar bônus)
const game = { status: "active" as const, startDate: "2026-12-07", endDate: "2026-12-13", settings: { allowWeekend: true } };

function msg(day: string, writtenOn: string, channel: "site" | "paper" = "site"): MsgLite {
  // 15:00 UTC = 12:00 em Fortaleza
  return { day, channel, createdAt: new Date(`${writtenOn}T15:00:00Z`) };
}

describe("tempo", () => {
  it("calcula dia da semana e fim de semana", () => {
    expect(weekday("2026-12-07")).toBe(1);
    expect(isWeekend("2026-12-12")).toBe(true);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("usa o fuso da turma na virada do dia", () => {
    // 02:30 UTC do dia 8 ainda é 23:30 do dia 7 no fuso da turma
    expect(today(new Date("2026-12-08T02:30:00Z"))).toBe("2026-12-07");
    expect(today(new Date("2026-12-08T03:30:00Z"))).toBe("2026-12-08");
  });
});

describe("dias e estados", () => {
  const days = buildDays(game, new Set(["2026-12-09"]), "2026-12-10");
  it("marca fim de semana e dia sem aula como não obrigatórios", () => {
    expect(days.find((d) => d.day === "2026-12-09")!.required).toBe(false);
    expect(days.find((d) => d.day === "2026-12-12")!.required).toBe(false);
    expect(days.find((d) => d.day === "2026-12-07")!.required).toBe(true);
  });
  it("classifica cada dia", () => {
    const d7 = days[0];
    expect(dayState(d7, msg("2026-12-07", "2026-12-07"))).toBe("done");
    expect(dayState(d7, msg("2026-12-07", "2026-12-08"))).toBe("recovered");
    expect(dayState(d7, msg("2026-12-07", "2026-12-09", "paper"))).toBe("paper");
    expect(dayState(d7, undefined)).toBe("open");
    expect(dayState(days[3], undefined)).toBe("today");
    expect(dayState(days[4], undefined)).toBe("future");
  });
  it("só deixa escrever dia passado/hoje sem cartinha, com jogo ativo", () => {
    expect(canWriteDay(game, days[0], false)).toBe(true);
    expect(canWriteDay(game, days[0], true)).toBe(false);
    expect(canWriteDay(game, days[4], false)).toBe(false);
    expect(canWriteDay({ ...game, status: "revealed" }, days[0], false)).toBe(false);
    expect(canWriteDay({ ...game, settings: { allowWeekend: false } }, days[2], false)).toBe(false);
  });
});

describe("ofensiva", () => {
  const days = buildDays(game, new Set(), "2026-12-11");
  it("soma dias no prazo e ignora o fim de semana", () => {
    const by = new Map([
      ["2026-12-07", msg("2026-12-07", "2026-12-07")],
      ["2026-12-08", msg("2026-12-08", "2026-12-08")],
    ]);
    const s = computeStreak(days.slice(0, 2), by, "2026-12-08");
    expect(s.streak).toBe(2);
    expect(s.pendingToday).toBe(false);
  });
  it("zera quando um dia passa em branco e recuperar não devolve", () => {
    const by = new Map([
      ["2026-12-07", msg("2026-12-07", "2026-12-07")],
      ["2026-12-08", msg("2026-12-08", "2026-12-10")], // recuperada
      ["2026-12-10", msg("2026-12-10", "2026-12-10")],
    ]);
    const s = computeStreak(days, by, "2026-12-11");
    // 08 recuperado zera, 09 em branco mantém zerado, 10 no prazo recomeça em 1
    expect(s.streak).toBe(1);
    expect(s.best).toBe(1);
    expect(s.atRisk).toBe(true); // 11 (hoje) ainda em branco
    expect(openDays(days, by, "2026-12-11")).toEqual(["2026-12-09"]);
  });
  it("escudo segura uma falta depois de 3 dias seguidos", () => {
    const by = new Map([
      ["2026-12-07", msg("2026-12-07", "2026-12-07")],
      ["2026-12-08", msg("2026-12-08", "2026-12-08")],
      ["2026-12-09", msg("2026-12-09", "2026-12-09", "paper")],
      ["2026-12-11", msg("2026-12-11", "2026-12-11")],
    ]);
    const s = computeStreak(days, by, "2026-12-11");
    expect(s.shieldsUsed).toBe(1);
    expect(s.streak).toBe(4);
  });
  it("avisa ofensiva em risco quando hoje ainda está em branco", () => {
    const by = new Map([["2026-12-07", msg("2026-12-07", "2026-12-07")]]);
    const s = computeStreak(days, by, "2026-12-08");
    expect(s.atRisk).toBe(true);
    expect(s.streak).toBe(1);
  });
});

describe("sorteio", () => {
  const ids = Array.from({ length: 22 }, (_, i) => `a${i}`);
  const rnd = (n: number) => Math.floor(Math.random() * n);
  it("forma um ciclo único sem auto-sorteio nem pares mútuos", () => {
    for (let k = 0; k < 50; k++) {
      const pairs = drawCycle(ids, [], rnd)!;
      expect(pairs).toHaveLength(22);
      const next = new Map(pairs.map((p) => [p.giverId, p.receiverId]));
      expect(new Set(pairs.map((p) => p.receiverId)).size).toBe(22);
      for (const p of pairs) {
        expect(p.giverId).not.toBe(p.receiverId);
        expect(next.get(p.receiverId)).not.toBe(p.giverId);
      }
      // ciclo único: andando 22 passos volta ao início visitando todos
      const seen = new Set<string>();
      let cur = ids[0];
      for (let i = 0; i < 22; i++) {
        seen.add(cur);
        cur = next.get(cur)!;
      }
      expect(seen.size).toBe(22);
      expect(cur).toBe(ids[0]);
    }
  });
  it("respeita restrições (ex.: irmãos)", () => {
    for (let k = 0; k < 50; k++) {
      const pairs = drawCycle(ids, [["a1", "a2"]], rnd)!;
      for (const p of pairs) {
        expect([p.giverId, p.receiverId].sort().join()).not.toBe("a1,a2");
      }
    }
  });
  it("recusa turmas com menos de 3", () => {
    expect(drawCycle(["a", "b"], [], rnd)).toBeNull();
  });
});

describe("importação", () => {
  it("lê o formato copiado do PDF e o formato NOME;CPF", () => {
    const { ok, errors } = parseStudentList("FULANA DE TAL DA SILVA 123.456.789-09\nBELTRANO DOS SANTOS;11144477735\nlinha ruim\nCICLANO ERRADO 123.456.789-00");
    expect(ok).toEqual([
      { name: "Fulana de Tal da Silva", cpf: "12345678909" },
      { name: "Beltrano dos Santos", cpf: "11144477735" },
    ]);
    expect(errors).toEqual(["linha ruim", "CICLANO ERRADO (CPF com número errado — confira)"]);
  });
  it("valida CPF", () => {
    expect(isValidCpf("12345678909")).toBe(true);
    expect(isValidCpf("12345678900")).toBe(false);
    expect(isValidCpf("11111111111")).toBe(false);
  });
  it("formata nomes", () => {
    expect(prettyName("ÉRICO FICTÍCIO DA SILVA")).toBe("Érico Fictício da Silva");
  });
});

describe("moderação", () => {
  it("bloqueia palavrão mesmo disfarçado e deixa passar mensagem normal", () => {
    expect(moderate("você é um p0rraaa").blocked).toBe(true);
    expect(moderate("Você é muito legal, obrigado por tudo!").blocked).toBe(false);
    expect(moderate("computador").blocked).toBe(false);
    expect(moderate("que dia chato hoje").flagged).toBe(true);
  });
});
