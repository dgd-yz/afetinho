// Catálogo de figurinhas, presentinhos, papéis, selos, avatares, desafios e conquistas.
// Tudo com tema de AMIZADE — nada romântico.

/** Emoji animado do Google Noto (CC BY 4.0). Cai para o emoji nativo se não existir. */
export function notoUrl(code: string) {
  return `https://fonts.gstatic.com/s/e/notoemoji/latest/${code}/512.webp`;
}

export type Sticker = { id: string; char: string; code: string; label: string };

export const STICKERS: Sticker[] = [
  { id: "fogo", char: "🔥", code: "1f525", label: "Você é fogo" },
  { id: "tamojunto", char: "🙌", code: "1f64c", label: "Tamo junto" },
  { id: "abraco", char: "🤗", code: "1f917", label: "Abraço!" },
  { id: "kkk", char: "😂", code: "1f602", label: "KKKKK" },
  { id: "fofura", char: "🥹", code: "1f979", label: "Fofura" },
  { id: "amizade", char: "💛", code: "1f49b", label: "Amizade" },
  { id: "arrasou", char: "🎉", code: "1f389", label: "Arrasou" },
  { id: "campeao", char: "🏆", code: "1f3c6", label: "Campeã(o)" },
  { id: "foguete", char: "🚀", code: "1f680", label: "Vai longe" },
  { id: "palmas", char: "👏", code: "1f44f", label: "Palmas!" },
  { id: "forca", char: "💪", code: "1f4aa", label: "Força!" },
  { id: "estilo", char: "😎", code: "1f60e", label: "Estilo" },
  { id: "pizza", char: "🍕", code: "1f355", label: "Bora dividir" },
  { id: "bomdia", char: "☀️", code: "2600_fe0f", label: "Bom dia!" },
  { id: "parceria", char: "🤝", code: "1f91d", label: "Parceria" },
  { id: "carinho", char: "🫶", code: "1faf6", label: "Carinho" },
  { id: "vibes", char: "🌈", code: "1f308", label: "Good vibes" },
  { id: "sorte", char: "🍀", code: "1f340", label: "Boa sorte" },
  { id: "uau", char: "🤩", code: "1f929", label: "Uau!" },
  { id: "brilha", char: "✨", code: "2728", label: "Brilha" },
  { id: "miau", char: "🐱", code: "1f431", label: "Miau" },
  { id: "rindo", char: "😆", code: "1f606", label: "Rindo alto" },
  { id: "genio", char: "🧠", code: "1f9e0", label: "Gênio" },
  { id: "estrela", char: "⭐", code: "2b50", label: "Estrela" },
];

export type Gift = { id: string; char: string; name: string; desc: string };

export const GIFTS: Gift[] = [
  { id: "pedra", char: "🪨", name: "Pedra de estimação", desc: "Não come, não late e te apoia em silêncio." },
  { id: "patinho", char: "🦆", name: "Patinho de borracha", desc: "Escuta todos os seus desabafos." },
  { id: "pastel", char: "🥟", name: "Pastel de feira", desc: "Quentinho, do jeito que você merece." },
  { id: "sorvete", char: "🍦", name: "Sorvete", desc: "Pra refrescar o dia mais quente." },
  { id: "guarana", char: "🥤", name: "Guaraná geladinho", desc: "Pra brindar a amizade." },
  { id: "meia", char: "🧦", name: "Meia da sorte", desc: "Usar obrigatoriamente em dia de prova." },
  { id: "batata", char: "🥔", name: "Batata da sorte", desc: "Ninguém sabe por quê, mas funciona." },
  { id: "medalha", char: "🏅", name: "Medalha de melhor colega", desc: "Mérito reconhecido oficialmente." },
  { id: "kit", char: "📚", name: "Kit sobrevivência de prova", desc: "Caneta, borracha e muita fé." },
  { id: "chocolate", char: "🍫", name: "Chocolate", desc: "Divide comigo? Não? Tudo bem." },
  { id: "pipoca", char: "🍿", name: "Pipoca de cinema", desc: "Pra maratonar sua série favorita." },
  { id: "cacto", char: "🌵", name: "Cacto que não precisa regar", desc: "Forte e independente, igual você." },
  { id: "balao", char: "🎈", name: "Balão", desc: "Pra deixar o dia mais leve." },
  { id: "ursinho", char: "🧸", name: "Ursinho de pelúcia", desc: "Abraço garantido 24 horas." },
];

export type Paper = { id: string; name: string };

export const PAPERS: Paper[] = [
  { id: "pautado", name: "Caderno" },
  { id: "postit", name: "Post-it" },
  { id: "postal", name: "Cartão-postal" },
  { id: "quadriculado", name: "Quadriculado" },
  { id: "kraft", name: "Kraft" },
];

export const SEALS = ["💛", "⭐", "🔥", "🌻", "🍀", "😎", "🦋", "🌈"];

export const AVATARS = [
  "🦊", "🐼", "🐨", "🐯", "🦁", "🐸", "🐵", "🐧", "🦉", "🐙", "🦄", "🐶",
  "🐱", "🐰", "🐻", "🐹", "🦖", "🐢", "🐝", "🦋", "🐬", "🐳", "🦜", "🐮",
];

export const AVATAR_COLORS = ["#FFC93C", "#FF8A3D", "#FF7A75", "#2EC4B6", "#B892FF", "#7BD389", "#FF9ECF", "#5BC0EB"];

export const PROMPTS = [
  "Conte uma qualidade que você admira nessa pessoa.",
  "Qual música combina com o jeito dela(e)? Por quê?",
  "Faça um elogio sincero que não seja sobre aparência.",
  "Lembre de um momento engraçado da turma.",
  "Se essa pessoa fosse uma super-heroína ou super-herói, qual seria o poder?",
  "Mande uma dica pra ela(e) arrasar na próxima prova.",
  "Conte algo que te fez sorrir hoje.",
  "Escreva 3 palavras que descrevem essa pessoa.",
  "Que comida combina com a personalidade dela(e)?",
  "Deixe uma frase de motivação pra semana.",
  "Recomende um filme, série, música ou jogo.",
  "Imagine daqui a 10 anos: o que essa pessoa vai estar fazendo?",
  "Conte um talento que ela(e) talvez nem saiba que tem.",
  "Mande uma piada boa (ou uma bem ruim).",
  "Qual emoji representa essa pessoa? Explique.",
  "Agradeça por algo, mesmo que pequeno.",
  "Escreva um poeminha de 4 linhas.",
  "Crie um apelido de amizade e explique o motivo.",
  "Mande uma receita de felicidade com 3 ingredientes.",
  "Escreva a manchete de jornal sobre o dia incrível dessa pessoa.",
  "Se pudesse dar um presente de verdade, o que seria?",
  "Descreva a turma em uma frase.",
];

export function promptFor(day: string): string {
  const n = Number(day.replaceAll("-", ""));
  return PROMPTS[n % PROMPTS.length];
}

export type Stats = {
  sent: number;
  extras: number;
  bestStreak: number;
  photo: boolean;
  video: boolean;
  audio: boolean;
  doodle: boolean;
  gift: boolean;
  early: boolean;
  weekend: boolean;
  complete: boolean;
  connected: boolean;
};

export type Achievement = { code: string; emoji: string; title: string; desc: string; test: (s: Stats) => boolean };

export const ACHIEVEMENTS: Achievement[] = [
  { code: "primeira", emoji: "✉️", title: "Primeira cartinha", desc: "Lacrou a primeira cartinha.", test: (s) => s.sent >= 1 },
  { code: "chama2", emoji: "🔥", title: "Dupla chama", desc: "2 dias seguidos no prazo.", test: (s) => s.bestStreak >= 2 },
  { code: "chama3", emoji: "☄️", title: "Esquentando", desc: "3 dias seguidos no prazo.", test: (s) => s.bestStreak >= 3 },
  { code: "chama5", emoji: "🌋", title: "Pegando fogo", desc: "5 dias seguidos no prazo.", test: (s) => s.bestStreak >= 5 },
  { code: "completa", emoji: "🗺️", title: "Trilha completa", desc: "Nenhum dia em aberto.", test: (s) => s.complete },
  { code: "madrugador", emoji: "🌅", title: "Madrugador(a)", desc: "Escreveu antes das 8h.", test: (s) => s.early },
  { code: "fotografo", emoji: "📸", title: "Fotógrafo(a)", desc: "Mandou uma foto.", test: (s) => s.photo },
  { code: "cineasta", emoji: "🎬", title: "Cineasta", desc: "Mandou um vídeo.", test: (s) => s.video },
  { code: "locutor", emoji: "🎙️", title: "Locutor(a)", desc: "Mandou um áudio.", test: (s) => s.audio },
  { code: "artista", emoji: "🎨", title: "Artista", desc: "Mandou um rabisco.", test: (s) => s.doodle },
  { code: "presente", emoji: "🎁", title: "Presenteador(a)", desc: "Mandou um presentinho.", test: (s) => s.gift },
  { code: "coringa", emoji: "🃏", title: "Coringa", desc: "Usou uma Cartinha Coringa.", test: (s) => s.extras >= 1 },
  { code: "fds", emoji: "🛋️", title: "Afeto de fim de semana", desc: "Escreveu num dia bônus.", test: (s) => s.weekend },
  { code: "conectado", emoji: "🔔", title: "Conectado(a)", desc: "Ativou os lembretes.", test: (s) => s.connected },
];

export const REACTIONS = ["😂", "🥹", "🔥", "🫶", "🤯", "👏"];

export function stickerById(id: string) {
  return STICKERS.find((s) => s.id === id);
}
export function giftById(id: string | null | undefined) {
  return id ? GIFTS.find((g) => g.id === id) : undefined;
}
