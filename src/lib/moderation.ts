// Filtro simples de palavras para manter o clima de afeto.
// "block": impede o envio e pede para reescrever. "flag": deixa enviar, mas sinaliza para o professor.

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/@/g, "a")
    .replace(/\$/g, "s")
    .replace(/[^a-z\s]/g, " ")
    .replace(/(.)\1{2,}/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

const BLOCK = [
  "porra", "caralho", "krl", "crl", "merda", "bosta", "puta", "puto", "putinha", "fdp", "pqp",
  "viado", "viadinho", "buceta", "boceta", "foda", "fodase", "foder", "fodido", "fudido", "arrombado",
  "arrombada", "vsf", "vtnc", "tnc", "corno", "cornao", "piranha", "vadia", "vagabunda", "vagabundo",
  "desgraca", "desgracado", "desgracada", "retardado", "retardada", "mongol", "imbecil", "babaca",
  "otario", "otaria", "cuzao", "cu", "pau no cu", "se mata", "se mate", "vai morrer", "morre",
  "gostosa", "gostoso", "safada", "safado", "nojento", "nojenta", "lixo humano", "macaca", "macaco",
];

const FLAG = ["feio", "feia", "chato", "chata", "burro", "burra", "idiota", "odeio", "gordo", "gorda", "namorar", "namorada", "namorado", "crush"];

function has(norm: string, term: string) {
  return new RegExp(`(^|\\s)${term.replace(/\s+/g, "\\s+")}(\\s|$)`).test(norm);
}

export function moderate(text: string): { blocked: boolean; flagged: boolean } {
  const norm = normalize(text);
  const blocked = BLOCK.some((t) => has(norm, t));
  const flagged = !blocked && FLAG.some((t) => has(norm, t));
  return { blocked, flagged };
}
