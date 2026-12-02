"use client";

// Figurinhas do Afetinho: pacote original do Amigo do Afeto, desenhado em SVG (sem nada baixado de fora).
// Cada figurinha é o envelopinho mascote numa pose. As animações ficam paradas na pose neutra e só tocam
// quando a figurinha está "viva" (dentro da cartinha) ou com o dedo/mouse em cima — ver `.stk` no globals.css.
import { useId, type CSSProperties, type ReactNode } from "react";

const INK = "#3b1f2b";
const MOUTH = "#7a2b2b";
const TONGUE = "#ff7a75";
const SOL = "#ffc93c";
const SOL_ESC = "#d49a00";
const CORAL = "#f0504c";
const CORAL_ESC = "#b82c28";
const MENTA = "#2ec4b6";
const MENTA_ESC = "#17867b";
const LILAS = "#b892ff";
const LILAS_ESC = "#7b55c9";
const ROSA = "#ff9ecf";
const ROSA_ESC = "#d9658f";
const TANG = "#ff8a3d";
const LAGRIMA = "#8fd8ff";
const LAGRIMA_ESC = "#3a9bd9";
const FOLHA = "#7bd389";
const FOLHA_ESC = "#3f9a50";
const FONT: CSSProperties = { fontFamily: "var(--font-baloo), ui-rounded, system-ui, sans-serif" };

type Tone = "laranja" | "menta" | "lilas";
const TONES: Record<Tone, { body: string; line: string; flap: string }> = {
  laranja: { body: "#ff8a3d", line: "#c95a17", flap: "#ffb27a" },
  menta: { body: MENTA, line: MENTA_ESC, flap: "#9be8df" },
  lilas: { body: LILAS, line: LILAS_ESC, flap: "#dccbff" },
};

// ───────────── formas ─────────────
const n = (v: number) => Math.round(v * 10) / 10;

function heartPath(cx: number, cy: number, s: number) {
  return `M${n(cx)} ${n(cy + s * 0.9)}C${n(cx - s * 1.25)} ${n(cy + s * 0.05)} ${n(cx - s * 0.85)} ${n(cy - s)} ${n(cx)} ${n(cy - s * 0.38)}C${n(cx + s * 0.85)} ${n(cy - s)} ${n(cx + s * 1.25)} ${n(cy + s * 0.05)} ${n(cx)} ${n(cy + s * 0.9)}Z`;
}

function starPath(cx: number, cy: number, r1: number, r2: number, points = 5) {
  let d = "";
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? r2 : r1;
    const a = ((-90 + (i * 180) / points) * Math.PI) / 180;
    d += `${i ? "L" : "M"}${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}`;
  }
  return `${d}Z`;
}

function sparklePath(cx: number, cy: number, r: number) {
  const k = r * 0.2;
  return `M${n(cx)} ${n(cy - r)}Q${n(cx + k)} ${n(cy - k)} ${n(cx + r)} ${n(cy)}Q${n(cx + k)} ${n(cy + k)} ${n(cx)} ${n(cy + r)}Q${n(cx - k)} ${n(cy + k)} ${n(cx - r)} ${n(cy)}Q${n(cx - k)} ${n(cy - k)} ${n(cx)} ${n(cy - r)}Z`;
}

/** Chama com a ponta para cima; `w` negativo espelha. */
function flamePath(cx: number, by: number, w: number, h: number) {
  const p = (u: number, v: number) => `${n(cx + u * w)} ${n(by + v * h)}`;
  return `M${p(0.06, -1)}C${p(0.22, -0.72)} ${p(0.5, -0.62)} ${p(0.5, -0.3)}C${p(0.5, -0.08)} ${p(0.28, 0)} ${p(0, 0)}C${p(-0.28, 0)} ${p(-0.5, -0.08)} ${p(-0.5, -0.32)}C${p(-0.5, -0.52)} ${p(-0.36, -0.6)} ${p(-0.3, -0.8)}C${p(-0.18, -0.62)} ${p(-0.06, -0.66)} ${p(0.06, -1)}Z`;
}

function dropPath(cx: number, cy: number, s: number) {
  return `M${n(cx)} ${n(cy - s)}C${n(cx + s * 0.6)} ${n(cy - s * 0.2)} ${n(cx + s * 0.75)} ${n(cy + s * 0.55)} ${n(cx)} ${n(cy + s * 0.65)}C${n(cx - s * 0.75)} ${n(cy + s * 0.55)} ${n(cx - s * 0.6)} ${n(cy - s * 0.2)} ${n(cx)} ${n(cy - s)}Z`;
}

const delayStyle = (delay?: number, origin?: string): CSSProperties | undefined =>
  delay || origin ? { ...(delay ? { animationDelay: `${delay}s` } : {}), ...(origin ? { transformOrigin: origin } : {}) } : undefined;

// ───────────── peças ─────────────
type Eyes = "dot" | "happy" | "calm" | "squint" | "star" | "teary" | "wink" | "brave" | "cool" | "nerd" | "shine";
type Mouth = "smile" | "open" | "laugh" | "cat" | "wobble" | "smirk" | "o" | "grin";

function EyesArt({ kind }: { kind: Eyes }) {
  const line = { stroke: INK, strokeWidth: 3.5, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const dots = (r = 6.5) => (
    <>
      {[-21, 21].map((x) => (
        <g key={x}>
          <circle cx={x} cy={11} r={r} fill={INK} />
          <circle cx={x + 2.5} cy={8.5} r={2.2} fill="#fff" />
        </g>
      ))}
    </>
  );
  switch (kind) {
    case "happy":
      return <path d="M-27 14q6-8 12 0M15 14q6-8 12 0" {...line} />;
    case "calm":
      return <path d="M-27 10q6 6 12 0M15 10q6 6 12 0" {...line} />;
    case "squint":
      return <path d="M-28 4l11 7-11 7M28 4l-11 7 11 7" {...line} />;
    case "star":
      return (
        <>
          {[-21, 21].map((x) => (
            <path key={x} className="stk-beat" style={delayStyle(x > 0 ? 0.15 : 0)} d={starPath(x, 11, 10, 4.6)} fill={SOL} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
          ))}
        </>
      );
    case "teary":
      return (
        <>
          {[-21, 21].map((x) => (
            <g key={x}>
              <circle cx={x} cy={11} r={8.5} fill={INK} />
              <path d={`M${x - 8} 13.5A8.5 8.5 0 0 0 ${x + 8} 13.5Z`} fill={LAGRIMA} opacity={0.9} />
              <circle cx={x + 2.6} cy={7} r={3.4} fill="#fff" />
              <circle cx={x - 3} cy={13} r={1.6} fill="#fff" />
            </g>
          ))}
          <path d="M-31 0l12-4M31 0l-12-4" {...line} strokeWidth={3} />
        </>
      );
    case "wink":
      return (
        <>
          <path d="M-27 13q6-8 12 0" {...line} />
          <circle cx={21} cy={11} r={6.5} fill={INK} />
          <circle cx={23.5} cy={8.5} r={2.2} fill="#fff" />
        </>
      );
    case "brave":
      return (
        <>
          {dots()}
          <path d="M-31 -1l13 5M31 -1l-13 5" {...line} strokeWidth={3.2} />
        </>
      );
    case "cool":
      return (
        <>
          <path d="M-8 8q8-4 16 0M-34 7l-14-4M34 7l14-4" {...line} strokeWidth={3} />
          <rect x={-35} y={2} width={27} height={16} rx={6} fill="#2a1620" stroke={INK} strokeWidth={2} />
          <rect x={8} y={2} width={27} height={16} rx={6} fill="#2a1620" stroke={INK} strokeWidth={2} />
          <path d="M-29 13l6-7M14 13l6-7" stroke="#fff" strokeOpacity={0.55} strokeWidth={2.4} strokeLinecap="round" />
        </>
      );
    case "nerd":
      return (
        <>
          {dots(5.5)}
          <circle cx={-21} cy={11} r={11} fill="#fff" fillOpacity={0.22} stroke={INK} strokeWidth={2.8} />
          <circle cx={21} cy={11} r={11} fill="#fff" fillOpacity={0.22} stroke={INK} strokeWidth={2.8} />
          <path d="M-10 9q10-5 20 0" {...line} strokeWidth={2.8} />
        </>
      );
    case "shine":
      return (
        <>
          {[-21, 21].map((x) => (
            <g key={x}>
              <circle cx={x} cy={11} r={7.5} fill={INK} />
              <path d={sparklePath(x + 2.2, 8.5, 4.4)} fill="#fff" />
              <circle cx={x - 3} cy={14.5} r={1.4} fill="#fff" />
            </g>
          ))}
        </>
      );
    default:
      return dots();
  }
}

function MouthArt({ kind }: { kind: Mouth }) {
  const line = { stroke: INK, strokeWidth: 3.5, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  switch (kind) {
    case "open":
      return (
        <>
          <path d="M-10 19q10 15 20 0Z" fill={MOUTH} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <ellipse cx={0} cy={24.6} rx={4.2} ry={2} fill={TONGUE} />
        </>
      );
    case "laugh":
      return (
        <>
          <path d="M-14 16q14 21 28 0Z" fill={MOUTH} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <ellipse cx={0} cy={23.5} rx={6} ry={2.6} fill={TONGUE} />
        </>
      );
    case "cat":
      return <path d="M-8 21q4 5 8 0q4 5 8 0" {...line} strokeWidth={3} />;
    case "wobble":
      return <path d="M-8 24q2.7-3 5.3 0t5.3 0 5.3 0" {...line} strokeWidth={3} />;
    case "smirk":
      return <path d="M-9 22q11 7 18-4" {...line} />;
    case "o":
      return <ellipse cx={0} cy={23} rx={4.5} ry={5.5} fill={MOUTH} stroke={INK} strokeWidth={2.6} />;
    case "grin":
      return (
        <>
          <path d="M-12 18q12 15 24 0Z" fill="#fff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M-11 19.5h22" stroke={INK} strokeWidth={1.6} />
        </>
      );
    default:
      return <path d="M-9 21q9 9 18 0" {...line} />;
  }
}

/** Corpo do Afetinho em coordenadas locais: centro do envelope em (0,0), 100×72. */
function Body({ tone = "laranja", eyes = "dot", mouth = "smile", blush = "normal" }: { tone?: Tone; eyes?: Eyes; mouth?: Mouth; blush?: "normal" | "strong" | "none" }) {
  const t = TONES[tone];
  return (
    <>
      <rect x={-50} y={-36} width={100} height={72} rx={16} fill={t.body} stroke={t.line} strokeWidth={3} />
      <path d="M-46 -30L0 2L46 -30" fill={t.flap} stroke={t.line} strokeWidth={3} strokeLinejoin="round" />
      <circle r={9} fill={SOL} stroke={SOL_ESC} strokeWidth={2} />
      <path d="M0 4.5c-4-3-6-5-6-7.2a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 2.2-2 4.2-6 7.2z" fill={CORAL} />
      {blush !== "none" && (
        <g fill={TONGUE} opacity={blush === "strong" ? 0.95 : 0.7}>
          <ellipse cx={-31} cy={19} rx={blush === "strong" ? 8.5 : 7} ry={blush === "strong" ? 5.5 : 4.5} />
          <ellipse cx={31} cy={19} rx={blush === "strong" ? 8.5 : 7} ry={blush === "strong" ? 5.5 : 4.5} />
        </g>
      )}
      <EyesArt kind={eyes} />
      <MouthArt kind={mouth} />
    </>
  );
}

function Env({
  x = 60,
  y = 72,
  s = 0.72,
  r = 0,
  back,
  front,
  ...face
}: {
  x?: number;
  y?: number;
  s?: number;
  r?: number;
  back?: ReactNode;
  front?: ReactNode;
  tone?: Tone;
  eyes?: Eyes;
  mouth?: Mouth;
  blush?: "normal" | "strong" | "none";
}) {
  return (
    <g transform={`translate(${x} ${y})${r ? ` rotate(${r})` : ""} scale(${s})`}>
      {back}
      <Body {...face} />
      {front}
    </g>
  );
}

/** Bracinho em "tubo" com mãozinha redonda (coordenadas locais do corpo). */
function Arm({ d, hand, tone = "laranja", r = 7, className, origin, delay }: { d: string; hand?: [number, number]; tone?: Tone; r?: number; className?: string; origin?: string; delay?: number }) {
  const t = TONES[tone];
  return (
    <g className={className} style={delayStyle(delay, origin)}>
      <path d={d} fill="none" stroke={t.line} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={t.body} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      {hand && <circle cx={hand[0]} cy={hand[1]} r={r} fill={t.body} stroke={t.line} strokeWidth={3} />}
    </g>
  );
}

function Sparkle({ x, y, r, delay, fill = SOL, stroke = SOL_ESC }: { x: number; y: number; r: number; delay?: number; fill?: string; stroke?: string }) {
  return <path d={sparklePath(x, y, r)} fill={fill} stroke={stroke} strokeWidth={1.6} strokeLinejoin="round" className="stk-twinkle" style={delayStyle(delay)} />;
}

function Heart({ x, y, s, fill = CORAL, stroke = CORAL_ESC, className, delay }: { x: number; y: number; s: number; fill?: string; stroke?: string; className?: string; delay?: number }) {
  return <path d={heartPath(x, y, s)} fill={fill} stroke={stroke} strokeWidth={2.2} strokeLinejoin="round" className={className} style={delayStyle(delay)} />;
}

function Word({ x, y, size, fill, rot = 0, children, className, delay }: { x: number; y: number; size: number; fill: string; rot?: number; children: string; className?: string; delay?: number }) {
  return (
    <g className={className} style={delayStyle(delay)}>
      <text
        x={x}
        y={y}
        fontSize={size}
        fontWeight={800}
        textAnchor="middle"
        fill={fill}
        stroke={INK}
        strokeWidth={2.4}
        strokeLinejoin="round"
        paintOrder="stroke"
        transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}
        style={FONT}
      >
        {children}
      </text>
    </g>
  );
}

function Cloud({ x, y }: { x: number; y: number }) {
  const c = (
    <>
      <circle cx={x - 7} cy={y + 2} r={5.5} />
      <circle cx={x} cy={y - 2} r={7.5} />
      <circle cx={x + 7} cy={y + 2} r={5.5} />
    </>
  );
  return (
    <>
      <g fill="#fff" stroke="#d9c9b8" strokeWidth={4.5}>{c}</g>
      <g fill="#fff">{c}</g>
    </>
  );
}

// ───────────── as 24 figurinhas ─────────────
function Fogo() {
  return (
    <>
      <g className="stk-flicker" style={delayStyle(0.3)}>
        <path d={flamePath(21, 84, 22, 36)} fill={CORAL} stroke={CORAL_ESC} strokeWidth={2.2} strokeLinejoin="round" />
        <path d={flamePath(21, 84, 12, 22)} fill={SOL} />
      </g>
      <g className="stk-flicker" style={delayStyle(0.5)}>
        <path d={flamePath(99, 84, -22, 36)} fill={CORAL} stroke={CORAL_ESC} strokeWidth={2.2} strokeLinejoin="round" />
        <path d={flamePath(99, 84, -12, 22)} fill={SOL} />
      </g>
      <g className="stk-flicker">
        <path d={flamePath(60, 86, 84, 82)} fill={CORAL} stroke={CORAL_ESC} strokeWidth={2.5} strokeLinejoin="round" />
        <path d={flamePath(60, 86, 58, 62)} fill={SOL} />
        <path d={flamePath(60, 80, 30, 38)} fill="#fff3c4" />
      </g>
      <g className="stk-bob">
        <Env y={76} eyes="brave" mouth="grin" />
      </g>
    </>
  );
}

function TamoJunto() {
  return (
    <>
      <g className="stk-flash" fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round">
        <path d="M8 34q-4-7 0-14M15 19l-3-6M112 34q4-7 0-14M105 19l3-6" />
      </g>
      <Sparkle x={60} y={22} r={8} delay={0.2} />
      <g className="stk-hop">
        <Env
          y={80}
          s={0.7}
          eyes="happy"
          mouth="open"
          back={
            <>
              <Arm d="M-38 -8C-50 -26 -56 -44 -57 -62" hand={[-57, -66]} className="stk-wave" origin="100% 100%" />
              <Arm d="M38 -8C50 -26 56 -44 57 -62" hand={[57, -66]} className="stk-wave" origin="0% 100%" delay={0.2} />
            </>
          }
        />
      </g>
    </>
  );
}

function Abraco() {
  return (
    <>
      <Heart x={18} y={30} s={7} className="stk-float" />
      <Heart x={100} y={22} s={8} fill={ROSA} stroke={ROSA_ESC} className="stk-float" delay={0.8} />
      <g className="stk-bob">
        <Env
          y={76}
          s={0.68}
          eyes="calm"
          mouth="open"
          blush="strong"
          back={
            <>
              <Arm d="M-44 4C-58 0 -68 -10 -70 -22" hand={[-70, -25]} className="stk-hug-l" origin="100% 100%" />
              <Arm d="M44 4C58 0 68 -10 70 -22" hand={[70, -25]} className="stk-hug-r" origin="0% 100%" />
            </>
          }
        />
      </g>
    </>
  );
}

function Kkk() {
  return (
    <>
      {["k", "k", "k", "k"].map((k, i) => (
        <Word key={i} x={27 + i * 22} y={i % 2 ? 30 : 36} size={26} fill={CORAL} rot={[-16, -4, 6, 16][i]} className="stk-hop" delay={i * 0.12}>
          {k}
        </Word>
      ))}
      <g className="stk-shake">
        <Env
          y={78}
          s={0.7}
          r={-8}
          eyes="squint"
          mouth="laugh"
          front={
            <>
              <path d="M-30 9q-10-1-18-8M30 9q10-1 18-8" fill="none" stroke={LAGRIMA} strokeWidth={6} strokeLinecap="round" />
              <path d={dropPath(-58, -6, 9)} transform="rotate(55 -58 -6)" fill={LAGRIMA} stroke={LAGRIMA_ESC} strokeWidth={2.4} />
              <path d={dropPath(58, -6, 9)} transform="rotate(-55 58 -6)" fill={LAGRIMA} stroke={LAGRIMA_ESC} strokeWidth={2.4} />
            </>
          }
        />
      </g>
    </>
  );
}

function Fofura() {
  return (
    <>
      <Sparkle x={16} y={42} r={7} />
      <Sparkle x={104} y={38} r={6} delay={0.5} />
      <Sparkle x={94} y={16} r={8} delay={0.9} />
      <Sparkle x={26} y={18} r={5} delay={1.3} />
      <g className="stk-tremble">
        <Env
          y={70}
          s={0.72}
          eyes="teary"
          mouth="wobble"
          blush="strong"
          front={
            <>
              <Arm d="M-47 26C-38 36 -24 41 -12 41" hand={[-8, 41]} />
              <Arm d="M47 26C38 36 24 41 12 41" hand={[8, 41]} />
            </>
          }
        />
      </g>
    </>
  );
}

function Amizade() {
  return (
    <>
      <Heart x={60} y={28} s={17} fill={SOL} stroke={SOL_ESC} className="stk-beat" />
      <g className="stk-sway">
        <Env x={88} y={76} r={-6} s={0.5} tone="menta" eyes="happy" mouth="smile" front={<Arm tone="menta" d="M-40 30C-46 36 -50 38 -52 39" hand={[-53, 39]} r={8} />} />
        <Env x={33} y={76} r={6} s={0.5} eyes="calm" mouth="open" front={<Arm d="M40 30C46 36 50 38 52 39" hand={[53, 39]} r={8} />} />
      </g>
    </>
  );
}

function Arrasou() {
  const confetti: [number, number, string, number][] = [
    [96, 16, CORAL, 20],
    [110, 30, MENTA, -30],
    [86, 30, LILAS, 50],
    [104, 6, SOL, -15],
    [14, 34, SOL, 25],
    [24, 14, MENTA, -40],
  ];
  return (
    <>
      {confetti.map(([x, y, c, rot], i) => (
        <g key={i} className="stk-twinkle" style={delayStyle(i * 0.2)}>
          <rect x={x - 2.5} y={y - 5} width={5} height={10} rx={1.5} fill={c} stroke={INK} strokeWidth={1.4} transform={`rotate(${rot} ${x} ${y})`} />
        </g>
      ))}
      <circle cx={92} cy={6} r={3} fill={CORAL} stroke={INK} strokeWidth={1.4} className="stk-twinkle" style={delayStyle(0.4)} />
      <circle cx={114} cy={16} r={2.6} fill={SOL} stroke={INK} strokeWidth={1.4} className="stk-twinkle" style={delayStyle(0.9)} />
      <circle cx={36} cy={8} r={2.6} fill={CORAL} stroke={INK} strokeWidth={1.4} className="stk-twinkle" style={delayStyle(1.2)} />
      <g className="stk-hop">
        <Env
          x={54}
          y={76}
          s={0.7}
          eyes="wink"
          mouth="open"
          front={
            <>
              {/* chapeuzinho de festa */}
              <path d="M-42 -33L-8 -37L-32 -80Z" fill={LILAS} stroke={LILAS_ESC} strokeWidth={3} strokeLinejoin="round" />
              <circle cx={-27} cy={-46} r={3.6} fill={SOL} />
              <circle cx={-31} cy={-62} r={3} fill={SOL} />
              <circle cx={-17} cy={-41} r={2.6} fill={MENTA} />
              <circle cx={-32} cy={-82} r={6} fill={SOL} stroke={SOL_ESC} strokeWidth={2.5} />
              {/* lança-confete */}
              <path d="M58 -4L82 -30L66 -38Z" fill={MENTA} stroke={MENTA_ESC} strokeWidth={3} strokeLinejoin="round" />
              <path d="M66 -18l8 -12M60 -10l14 -6" stroke="#fff" strokeOpacity={0.6} strokeWidth={2.4} strokeLinecap="round" />
              <Arm d="M44 12C52 12 56 6 58 -2" hand={[59, -4]} />
            </>
          }
        />
      </g>
    </>
  );
}

function Campeao() {
  return (
    <>
      <Sparkle x={24} y={18} r={7} />
      <Sparkle x={98} y={12} r={8} delay={0.6} />
      <Sparkle x={100} y={40} r={5} delay={1.1} />
      <g className="stk-hop">
        {/* troféu */}
        <path d="M45 15C33 13 33 30 47 31M75 15C87 13 87 30 73 31" fill="none" stroke={SOL_ESC} strokeWidth={4.5} strokeLinecap="round" />
        <path d="M43 7H77V15C77 27 70 34 60 35C50 34 43 27 43 15Z" fill={SOL} stroke={SOL_ESC} strokeWidth={3} strokeLinejoin="round" />
        <path d="M49 12V18C49 23 51 27 54 29" fill="none" stroke="#fff6c9" strokeWidth={3} strokeLinecap="round" />
        <path d={starPath(62, 20, 6, 2.6)} fill="#fff6c9" />
        <rect x={56} y={34} width={8} height={8} fill={SOL} stroke={SOL_ESC} strokeWidth={2.5} />
        <rect x={46} y={41} width={28} height={10} rx={3} fill="#6e4f5b" stroke={INK} strokeWidth={2.4} />
        <rect x={54} y={44} width={12} height={4} rx={1} fill={SOL} />
        <Env
          y={84}
          s={0.66}
          eyes="happy"
          mouth="open"
          back={
            <>
              <Arm d="M-34 -12C-38 -28 -32 -42 -22 -50" hand={[-21, -52]} />
              <Arm d="M34 -12C38 -28 32 -42 22 -50" hand={[21, -52]} />
            </>
          }
        />
      </g>
    </>
  );
}

function Foguete() {
  return (
    <>
      <Sparkle x={102} y={14} r={6} />
      <Sparkle x={20} y={24} r={5} delay={0.5} />
      <Sparkle x={104} y={92} r={4} delay={1} />
      <g className="stk-jitter">
        <Env
          x={70}
          y={60}
          r={-25}
          s={0.6}
          eyes="brave"
          mouth="open"
          back={
            <>
              <g className="stk-thrust">
                <path d="M-46 -19C-68 -23 -84 -10 -102 0C-84 10 -68 23 -46 19Z" fill={CORAL} stroke={CORAL_ESC} strokeWidth={3} strokeLinejoin="round" />
                <path d="M-46 -11C-60 -13 -72 -5 -86 0C-72 5 -60 13 -46 11Z" fill={SOL} />
                <path d="M-46 -5C-54 -6 -60 -3 -68 0C-60 3 -54 6 -46 5Z" fill="#fff3c4" />
              </g>
              <path d="M-64 -36h-22M-62 36h-18" stroke={INK} strokeOpacity={0.35} strokeWidth={4} strokeLinecap="round" />
            </>
          }
        />
      </g>
    </>
  );
}

function Palmas() {
  const L = TONES.laranja;
  // mãozinhas batendo na frente do peito, com os risquinhos do "clap!" em volta
  const hand = (x: number, rot: number) => <ellipse cx={x} cy={-46} rx={9} ry={13} transform={`rotate(${rot} ${x} -46)`} fill={L.body} stroke={L.line} strokeWidth={3} />;
  return (
    <g className="stk-bob">
      <Env
        y={80}
        s={0.7}
        eyes="happy"
        mouth="open"
        front={
          <>
            <g className="stk-flash" fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round">
              <path d="M-20 -68l-7-8M0 -72v-11M20 -68l7-8M-26 -50h-11M26 -50h11" />
            </g>
            <g className="stk-clap-l">
              <Arm d="M-49 6C-36 -6 -22 -22 -14 -38" />
              {hand(-7, 16)}
            </g>
            <g className="stk-clap-r">
              <Arm d="M49 6C36 -6 22 -22 14 -38" />
              {hand(7, -16)}
            </g>
          </>
        }
      />
    </g>
  );
}

function Forca() {
  return (
    <>
      <Sparkle x={102} y={26} r={7} />
      <Sparkle x={84} y={12} r={5} delay={0.5} />
      <Env
        x={52}
        y={76}
        s={0.66}
        eyes="brave"
        mouth="grin"
        front={
          <>
            {/* faixa de atleta */}
            <path d="M-50 -24l-14-9 1 11zM-50 -24l-15 5 6-11z" fill={CORAL} stroke={CORAL_ESC} strokeWidth={2.4} strokeLinejoin="round" />
            <rect x={-49} y={-29} width={98} height={10} rx={3} fill={CORAL} stroke={CORAL_ESC} strokeWidth={2.4} />
            <path d="M-44 -24H44" stroke="#fff" strokeOpacity={0.7} strokeWidth={2} />
            {/* braço flexionado */}
            <g className="stk-pump" style={{ transformOrigin: "0% 85%" }}>
              <Arm d="M46 8L74 8L80 -16" />
              <ellipse cx={62} cy={1} rx={12} ry={8.5} fill={TANG} stroke={TONES.laranja.line} strokeWidth={3} />
              <circle cx={80} cy={-21} r={9} fill={TANG} stroke={TONES.laranja.line} strokeWidth={3} />
              <path d="M75 -24h9M75 -19h9" stroke={TONES.laranja.line} strokeWidth={2} strokeLinecap="round" />
            </g>
          </>
        }
      />
    </>
  );
}

function Estilo() {
  return (
    <g className="stk-nod">
      <Env
        x={56}
        y={74}
        s={0.72}
        eyes="cool"
        mouth="smirk"
        front={
          <>
            {/* boné de lado */}
            <path d="M-30 -34C-46 -40 -60 -36 -66 -29C-52 -26 -40 -28 -28 -30Z" fill={MENTA_ESC} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
            <path d="M-32 -32C-32 -62 32 -62 32 -32Z" fill={MENTA} stroke={MENTA_ESC} strokeWidth={3} strokeLinejoin="round" />
            <path d="M0 -55V-33" stroke={MENTA_ESC} strokeWidth={2} />
            <circle cx={0} cy={-55} r={3.5} fill={MENTA_ESC} />
            <path d={sparklePath(31, 3, 7)} fill="#fff" className="stk-twinkle" />
            {/* joinha */}
            <Arm d="M44 14C56 16 62 10 64 2" />
            <ellipse cx={66} cy={-14} rx={4} ry={7} fill={TANG} stroke={TONES.laranja.line} strokeWidth={3} />
            <circle cx={66} cy={-2} r={8.5} fill={TANG} stroke={TONES.laranja.line} strokeWidth={3} />
            <path d="M61 -1h9M61 3h9" stroke={TONES.laranja.line} strokeWidth={2} strokeLinecap="round" />
          </>
        }
      />
    </g>
  );
}

function Pizza() {
  return (
    <>
      <g className="stk-wiggle" style={{ transformOrigin: "20% 95%" }}>
        <path d="M82 68L104 20L110 76Z" fill="#ffd166" stroke="#e0a030" strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M91.5 48C88 52 88 58 90 60C92 62 94 58 93 54Z" fill="#ffd166" stroke="#e0a030" strokeWidth={2} />
        <circle cx={99} cy={46} r={4.5} fill="#d6453f" stroke="#a3302b" strokeWidth={1.5} />
        <circle cx={101} cy={62} r={4} fill="#d6453f" stroke="#a3302b" strokeWidth={1.5} />
        <circle cx={94} cy={58} r={2.8} fill="#d6453f" stroke="#a3302b" strokeWidth={1.5} />
        <path d="M80 67Q95 66 111 78" fill="none" stroke="#b06a1e" strokeWidth={11} strokeLinecap="round" />
        <path d="M80 67Q95 66 111 78" fill="none" stroke="#e8a35a" strokeWidth={6.5} strokeLinecap="round" />
      </g>
      <g className="stk-bob">
        <Env x={46} y={74} s={0.7} eyes="happy" mouth="open" front={<Arm d="M44 10C50 8 52 4 54 0" hand={[55, -2]} />} />
      </g>
    </>
  );
}

function BomDia() {
  return (
    <>
      <g className="stk-spin">
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i * 36 * Math.PI) / 180;
          return <line key={i} x1={n(84 + Math.cos(a) * 22)} y1={n(32 + Math.sin(a) * 22)} x2={n(84 + Math.cos(a) * 29)} y2={n(32 + Math.sin(a) * 29)} stroke={SOL} strokeWidth={5} strokeLinecap="round" />;
        })}
      </g>
      <circle cx={84} cy={32} r={17} fill={SOL} stroke={SOL_ESC} strokeWidth={3} />
      <path d="M77 30q2.5-3 5 0M86 30q2.5-3 5 0M79 36q5 5 10 0" fill="none" stroke={SOL_ESC} strokeWidth={2.4} strokeLinecap="round" />
      <g className="stk-bob">
        <Env x={50} y={78} s={0.68} eyes="happy" mouth="open" back={<Arm d="M-40 0C-54 -10 -60 -24 -58 -38" hand={[-58, -42]} className="stk-wave" origin="100% 100%" />} />
      </g>
    </>
  );
}

function Parceria() {
  return (
    <>
      <path d={starPath(60, 58, 17, 9, 9)} fill={SOL} stroke={SOL_ESC} strokeWidth={2.5} strokeLinejoin="round" className="stk-pop" />
      <g className="stk-clap-l">
        <Env x={30} y={80} r={8} s={0.46} eyes="happy" mouth="open" back={<Arm d="M40 -8C54 -16 56 -30 50 -40" hand={[48, -44]} r={10} />} />
      </g>
      <g className="stk-clap-r">
        <Env x={90} y={80} r={-8} s={0.46} tone="lilas" eyes="happy" mouth="smile" back={<Arm tone="lilas" d="M-40 -8C-54 -16 -56 -30 -50 -40" hand={[-48, -44]} r={10} />} />
      </g>
    </>
  );
}

function Carinho() {
  const floaters: [number, number, number, boolean, number][] = [
    [18, 42, 6, false, 0],
    [102, 32, 7, true, 0.6],
    [88, 12, 5, false, 1.1],
    [32, 16, 5, true, 1.5],
  ];
  return (
    <>
      {floaters.map(([x, y, s, pink, d], i) => (
        <Heart key={i} x={x} y={y} s={s} fill={pink ? ROSA : CORAL} stroke={pink ? ROSA_ESC : CORAL_ESC} className="stk-float" delay={d} />
      ))}
      <g className="stk-bob">
        <Env
          y={66}
          s={0.7}
          eyes="calm"
          mouth="smile"
          blush="strong"
          front={
            <>
              <Heart x={0} y={40} s={15} className="stk-beat" />
              <Arm d="M-47 14C-42 30 -32 38 -20 40" hand={[-16, 40]} />
              <Arm d="M47 14C42 30 32 38 20 40" hand={[16, 40]} />
            </>
          }
        />
      </g>
    </>
  );
}

function Vibes() {
  const bands: [number, string][] = [
    [46, CORAL],
    [39.5, TANG],
    [33, SOL],
    [26.5, MENTA],
    [20, LILAS],
  ];
  return (
    <>
      <g fill="none" strokeWidth={7}>
        {bands.map(([r, c]) => (
          <path key={r} d={`M${60 - r} 80A${r} ${r} 0 0 1 ${60 + r} 80`} stroke={c} />
        ))}
      </g>
      <Cloud x={20} y={80} />
      <Cloud x={100} y={80} />
      <Sparkle x={60} y={16} r={6} />
      <g className="stk-sway">
        <Env y={84} s={0.6} eyes="calm" mouth="open" />
      </g>
    </>
  );
}

function Sorte() {
  return (
    <>
      <g className="stk-wiggle" style={{ transformOrigin: "50% 100%" }}>
        <path d="M100 30q-2 9-5 16" fill="none" stroke={FOLHA_ESC} strokeWidth={3.5} strokeLinecap="round" />
        <g transform="translate(100 26)">
          {[0, 90, 180, 270].map((a) => (
            <path key={a} d={heartPath(0, -8.5, 7.5)} transform={`rotate(${a})`} fill={FOLHA} stroke={FOLHA_ESC} strokeWidth={2.4} strokeLinejoin="round" />
          ))}
          <circle r={2.6} fill={FOLHA_ESC} />
        </g>
      </g>
      <Sparkle x={72} y={12} r={6} delay={0.4} />
      <Sparkle x={18} y={36} r={5} delay={1} />
      <g className="stk-bob">
        <Env x={54} y={78} s={0.68} eyes="wink" mouth="open" back={<Arm d="M40 -6C54 -12 60 -28 61 -44" hand={[61, -48]} />} />
      </g>
    </>
  );
}

function Uau() {
  return (
    <>
      <g className="stk-pop">
        <path d={starPath(60, 30, 28, 21, 12)} fill={SOL} stroke={SOL_ESC} strokeWidth={2.5} strokeLinejoin="round" />
        <Word x={60} y={38} size={21} fill={CORAL}>
          UAU!
        </Word>
      </g>
      <Env
        y={86}
        s={0.62}
        eyes="star"
        mouth="o"
        front={
          <>
            <Arm d="M-48 4C-46 12 -42 16 -38 18" hand={[-36, 19]} />
            <Arm d="M48 4C46 12 42 16 38 18" hand={[36, 19]} />
          </>
        }
      />
    </>
  );
}

function Brilha() {
  return (
    <>
      <Sparkle x={22} y={28} r={10} />
      <Sparkle x={98} y={22} r={11} delay={0.4} />
      <Sparkle x={106} y={66} r={6} delay={0.8} />
      <Sparkle x={14} y={70} r={6} delay={1.2} />
      <Sparkle x={60} y={14} r={7} delay={0.6} />
      <g className="stk-bob">
        <Env y={74} s={0.68} eyes="shine" mouth="open" front={<path d={sparklePath(-36, -22, 7)} fill="#fff" className="stk-twinkle" style={delayStyle(0.3)} />} />
      </g>
    </>
  );
}

function Miau() {
  return (
    <Env
      y={76}
      s={0.7}
      eyes="dot"
      mouth="cat"
      back={
        <>
          {/* rabinho */}
          <g className="stk-wag" style={{ transformOrigin: "0% 100%" }}>
            <path d="M44 26C70 32 78 6 66 -6" fill="none" stroke={TONES.laranja.line} strokeWidth={12} strokeLinecap="round" />
            <path d="M44 26C70 32 78 6 66 -6" fill="none" stroke={TANG} strokeWidth={7} strokeLinecap="round" />
          </g>
          {/* orelhas */}
          <path d="M-48 -24L-40 -62L-14 -34ZM48 -24L40 -62L14 -34Z" fill={TANG} stroke={TONES.laranja.line} strokeWidth={3} strokeLinejoin="round" />
          <path d="M-40 -36L-38 -52L-27 -38ZM40 -36L38 -52L27 -38Z" fill={ROSA} />
        </>
      }
      front={
        <>
          <path d="M-3 15h6l-3 3.5z" fill={TONGUE} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
          <path d="M-38 16l-22-4M-38 22l-22 2M38 16l22-4M38 22l22 2" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
          {/* patinha acenando */}
          <g className="stk-wave" style={{ transformOrigin: "100% 100%" }}>
            <Arm d="M-46 6C-58 -2 -62 -16 -60 -28" hand={[-60, -32]} r={9} />
            <circle cx={-60} cy={-30} r={3} fill={ROSA} />
            <circle cx={-66} cy={-36} r={1.8} fill={ROSA} />
            <circle cx={-60} cy={-38.5} r={1.8} fill={ROSA} />
            <circle cx={-54} cy={-36} r={1.8} fill={ROSA} />
          </g>
        </>
      }
    />
  );
}

function Rindo() {
  return (
    <>
      <Word x={22} y={36} size={20} fill={MENTA} rot={-18} className="stk-hop">
        HA
      </Word>
      <Word x={98} y={28} size={22} fill={SOL} rot={14} className="stk-hop" delay={0.2}>
        HA
      </Word>
      <Word x={60} y={20} size={16} fill={LILAS} rot={-4} className="stk-hop" delay={0.4}>
        HA
      </Word>
      <g className="stk-rock">
        <Env
          y={78}
          s={0.7}
          r={-12}
          eyes="happy"
          mouth="laugh"
          front={
            <>
              <Arm d="M-47 18C-36 34 -18 38 -4 36" hand={[0, 36]} />
              <Arm d="M47 18C38 30 26 36 14 37" hand={[11, 38]} />
            </>
          }
        />
      </g>
    </>
  );
}

function Genio() {
  return (
    <>
      <g className="stk-glow" stroke={SOL_ESC} strokeWidth={3.2} strokeLinecap="round">
        {[-90, -140, -40, 175, 5].map((deg) => {
          const a = (deg * Math.PI) / 180;
          return <line key={deg} x1={n(60 + Math.cos(a) * 17)} y1={n(24 + Math.sin(a) * 17)} x2={n(60 + Math.cos(a) * 23)} y2={n(24 + Math.sin(a) * 23)} />;
        })}
      </g>
      <circle cx={60} cy={24} r={13} fill="#fff3b0" stroke={SOL_ESC} strokeWidth={2.6} />
      <path d="M56.5 34V28q3.5-8 7 0V34" fill="none" stroke={SOL_ESC} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <path d="M55 18q2-3 5-3.5" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" />
      <rect x={54} y={35} width={12} height={9} rx={2} fill="#b9a7b0" stroke={INK} strokeWidth={2} />
      <path d="M54 38.5h12M54 41.5h12" stroke={INK} strokeWidth={1.4} />
      <g className="stk-bob">
        <Env
          y={84}
          s={0.66}
          eyes="nerd"
          mouth="smile"
          back={
            <>
              <Arm d="M40 -4C54 -12 60 -28 60 -42" hand={[60, -44]} />
              <ellipse cx={60} cy={-55} rx={3.6} ry={7} fill={TANG} stroke={TONES.laranja.line} strokeWidth={2.6} />
            </>
          }
        />
      </g>
    </>
  );
}

function Estrela() {
  return (
    <>
      <g className="stk-sway">
        <path d={starPath(60, 52, 46, 21)} fill={SOL} stroke={SOL_ESC} strokeWidth={3} strokeLinejoin="round" />
        <path d="M48 24l7-14" stroke="#fff6c9" strokeWidth={3.5} strokeLinecap="round" />
      </g>
      <Sparkle x={104} y={18} r={6} delay={0.3} />
      <Sparkle x={16} y={20} r={5} delay={0.9} />
      <g className="stk-bob">
        <Env y={84} s={0.62} eyes="happy" mouth="open" />
      </g>
    </>
  );
}

const ART: Record<string, () => ReactNode> = {
  fogo: Fogo,
  tamojunto: TamoJunto,
  abraco: Abraco,
  kkk: Kkk,
  fofura: Fofura,
  amizade: Amizade,
  arrasou: Arrasou,
  campeao: Campeao,
  foguete: Foguete,
  palmas: Palmas,
  forca: Forca,
  estilo: Estilo,
  pizza: Pizza,
  bomdia: BomDia,
  parceria: Parceria,
  carinho: Carinho,
  vibes: Vibes,
  sorte: Sorte,
  uau: Uau,
  brilha: Brilha,
  miau: Miau,
  rindo: Rindo,
  genio: Genio,
  estrela: Estrela,
};

export const STICKER_IDS = Object.keys(ART);

/**
 * Figurinha do Afetinho com contorno branco de adesivo.
 * `live` deixa a animação tocando; sem ele, ela só anima com o dedo/mouse em cima do botão que a contém.
 * Com `label`, vira imagem acessível; sem, é decorativa (o texto ao lado já diz o que é).
 */
export function Sticker({ id, size = 64, live = false, label, className = "" }: { id: string; size?: number; live?: boolean; label?: string; className?: string }) {
  const fid = `stk${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const Art = ART[id];
  if (!Art) return null;
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      overflow="visible"
      className={`stk shrink-0 select-none ${live ? "is-live" : ""} ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <filter id={fid} x="-12%" y="-12%" width="124%" height="124%" colorInterpolationFilters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius="3.4" result="grow" />
          <feFlood floodColor="#fff" />
          <feComposite in2="grow" operator="in" result="outline" />
          <feOffset in="grow" dy="2.2" result="down" />
          <feFlood floodColor={INK} floodOpacity="0.2" />
          <feComposite in2="down" operator="in" result="shadow" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="outline" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g filter={`url(#${fid})`}>
        <Art />
      </g>
    </svg>
  );
}
