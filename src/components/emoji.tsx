"use client";

import { useState } from "react";
import { notoUrl } from "@/lib/content";

/** Emoji animado (Noto, Google — CC BY 4.0) com o emoji do celular como reserva. */
export function AnimatedEmoji({ code, char, size = 56, className = "", label }: { code: string; char: string; size?: number; className?: string; label?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`inline-block leading-none ${className}`} style={{ fontSize: size * 0.86 }}>
        {char}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={notoUrl(code)}
      alt={label ?? ""}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={`inline-block select-none ${className}`}
    />
  );
}
