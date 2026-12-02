// Afetinho: o envelopinho mascote do Amigo do Afeto (desenho original).
export type MascotMood = "happy" | "excited" | "worried" | "sleepy" | "wink" | "proud";

export function Mascot({ mood = "happy", size = 96, bob = true, className = "" }: { mood?: MascotMood; size?: number; bob?: boolean; className?: string }) {
  const eyesClosed = mood === "sleepy";
  return (
    <svg
      viewBox="0 0 120 104"
      width={size}
      height={(size * 104) / 120}
      aria-hidden="true"
      className={`${bob ? "animate-bob" : ""} shrink-0 ${className}`}
    >
      {/* sombra */}
      <ellipse cx="60" cy="99" rx="38" ry="4" fill="#3b1f2b" opacity="0.12" />
      {/* corpo */}
      <rect x="10" y="22" width="100" height="72" rx="16" fill="#ff8a3d" />
      <rect x="10" y="22" width="100" height="72" rx="16" fill="none" stroke="#c95a17" strokeWidth="3" />
      {/* aba */}
      <path d="M14 28 L60 60 L106 28" fill="#ffb27a" stroke="#c95a17" strokeWidth="3" strokeLinejoin="round" />
      {/* selo de coração amarelo */}
      <circle cx="60" cy="58" r="9" fill="#ffc93c" stroke="#d49a00" strokeWidth="2" />
      <path d="M60 62.5 c-4-3-6-5-6-7.2a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 2.2-2 4.2-6 7.2z" fill="#f0504c" />
      {/* bochechas */}
      <ellipse cx="30" cy="76" rx="7" ry="4.5" fill="#ff7a75" opacity="0.7" />
      <ellipse cx="90" cy="76" rx="7" ry="4.5" fill="#ff7a75" opacity="0.7" />
      {/* olhos */}
      {eyesClosed ? (
        <>
          <path d="M33 70 q6 5 12 0" stroke="#3b1f2b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M75 70 q6 5 12 0" stroke="#3b1f2b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <text x="98" y="18" fontSize="16" fill="#6e4f5b" fontWeight="800">z</text>
          <text x="108" y="8" fontSize="11" fill="#6e4f5b" fontWeight="800">z</text>
        </>
      ) : (
        <>
          {mood === "wink" ? (
            <path d="M33 70 q6 -5 12 0" stroke="#3b1f2b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          ) : (
            <g>
              <circle cx="39" cy="69" r="6.5" fill="#3b1f2b" />
              <circle cx="41.5" cy="66.5" r="2.2" fill="#fff" />
            </g>
          )}
          <circle cx="81" cy="69" r="6.5" fill="#3b1f2b" />
          <circle cx="83.5" cy="66.5" r="2.2" fill="#fff" />
        </>
      )}
      {mood === "worried" && (
        <>
          <path d="M31 58 l12 4" stroke="#3b1f2b" strokeWidth="3" strokeLinecap="round" />
          <path d="M89 58 l-12 4" stroke="#3b1f2b" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {/* boca */}
      {mood === "excited" || mood === "proud" ? (
        <path d="M50 78 q10 14 20 0 z" fill="#7a2b2b" stroke="#3b1f2b" strokeWidth="3" strokeLinejoin="round" />
      ) : mood === "worried" ? (
        <ellipse cx="60" cy="82" rx="4" ry="5" fill="#7a2b2b" stroke="#3b1f2b" strokeWidth="2.5" />
      ) : mood === "sleepy" ? (
        <path d="M54 82 q6 3 12 0" stroke="#3b1f2b" strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M51 79 q9 9 18 0" stroke="#3b1f2b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      )}
      {(mood === "excited" || mood === "proud") && (
        <>
          <path d="M4 14 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z" fill="#ffc93c" />
          <path d="M112 40 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z" fill="#ffc93c" />
        </>
      )}
    </svg>
  );
}

export function SpeechBubble({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative rounded-2xl border-2 border-borda bg-white px-4 py-3 text-[15px] font-semibold leading-snug ${className}`}>
      <span aria-hidden="true" className="absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-borda bg-white" />
      <span className="relative">{children}</span>
    </div>
  );
}
