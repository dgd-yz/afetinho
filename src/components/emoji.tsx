"use client";

import { useState } from "react";
import { notoUrl } from "@/lib/content";

/**
 * Emoji animado (Noto, Google — CC BY 4.0) com o emoji do celular como reserva.
 * `still` usa só o emoji do celular (para grades com muitos itens, sem baixar animações).
 * Enquanto a animação carrega, o emoji do celular aparece no lugar — nunca fica um buraco.
 */
export function AnimatedEmoji({
  code,
  char,
  size = 56,
  className = "",
  label,
  still = false,
}: {
  code: string;
  char: string;
  size?: number;
  className?: string;
  label?: string;
  still?: boolean;
}) {
  const [state, setState] = useState<"loading" | "ok" | "failed">("loading");
  const native = (
    <span aria-hidden="true" className="leading-none" style={{ fontSize: size * 0.8 }}>
      {char}
    </span>
  );
  if (still || state === "failed") {
    return (
      <span role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
        {native}
      </span>
    );
  }
  return (
    <span className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      {state === "loading" && <span className="absolute inset-0 flex items-center justify-center">{native}</span>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={notoUrl(code)}
        alt={label ?? ""}
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        draggable={false}
        onLoad={() => setState("ok")}
        onError={() => setState("failed")}
        className={`relative select-none transition-opacity duration-200 ${state === "ok" ? "opacity-100" : "opacity-0"}`}
      />
    </span>
  );
}
