// Presentinhos e reações em 3D: Fluent Emoji (Microsoft, licença MIT), guardados no próprio app em /public/emoji.
/* eslint-disable @next/next/no-img-element -- arquivos pequenos e locais; o otimizador de imagens não ajudaria aqui */
import { REACTION_ART, giftById } from "@/lib/content";

export function GiftArt({ id, size = 40, className = "" }: { id: string; size?: number; className?: string }) {
  const g = giftById(id);
  if (!g) return null;
  return <img src={`/emoji/presentes/${g.id}.webp`} alt="" width={size} height={size} draggable={false} decoding="async" className={`shrink-0 select-none ${className}`} />;
}

/** O pacote embrulhado (presente ainda fechado). */
export function WrappedGiftArt({ size = 40, className = "" }: { size?: number; className?: string }) {
  return <img src="/emoji/presentes/presente.webp" alt="" width={size} height={size} draggable={false} decoding="async" className={`shrink-0 select-none ${className}`} />;
}

export function ReactionArt({ emoji, size = 28, className = "" }: { emoji: string; size?: number; className?: string }) {
  const art = REACTION_ART[emoji];
  if (!art) {
    return (
      <span aria-hidden="true" className={`leading-none ${className}`} style={{ fontSize: size * 0.85 }}>
        {emoji}
      </span>
    );
  }
  return <img src={`/emoji/reacoes/${art.file}.webp`} alt="" width={size} height={size} draggable={false} decoding="async" className={`shrink-0 select-none ${className}`} />;
}
