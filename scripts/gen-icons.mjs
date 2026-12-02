// Gera os ícones do PWA a partir do desenho do Afetinho. Uso: node scripts/gen-icons.mjs
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const out = path.join(process.cwd(), "public", "icons");
await mkdir(out, { recursive: true });

const mascot = `
  <ellipse cx="60" cy="99" rx="38" ry="4" fill="#3b1f2b" opacity="0.12"/>
  <rect x="10" y="22" width="100" height="72" rx="16" fill="#ff8a3d" stroke="#c95a17" stroke-width="3"/>
  <path d="M14 28 L60 60 L106 28" fill="#ffb27a" stroke="#c95a17" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="60" cy="58" r="9" fill="#ffc93c" stroke="#d49a00" stroke-width="2"/>
  <path d="M60 62.5 c-4-3-6-5-6-7.2a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 2.2-2 4.2-6 7.2z" fill="#f0504c"/>
  <ellipse cx="30" cy="76" rx="7" ry="4.5" fill="#ff7a75" opacity="0.7"/>
  <ellipse cx="90" cy="76" rx="7" ry="4.5" fill="#ff7a75" opacity="0.7"/>
  <circle cx="39" cy="69" r="6.5" fill="#3b1f2b"/><circle cx="41.5" cy="66.5" r="2.2" fill="#fff"/>
  <circle cx="81" cy="69" r="6.5" fill="#3b1f2b"/><circle cx="83.5" cy="66.5" r="2.2" fill="#fff"/>
  <path d="M50 78 q10 14 20 0 z" fill="#7a2b2b" stroke="#3b1f2b" stroke-width="3" stroke-linejoin="round"/>
  <path d="M4 14 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z" fill="#ffc93c"/>
  <path d="M112 40 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z" fill="#ffc93c"/>`;

/** scale = fração do lado ocupada pelo mascote; radius = canto do fundo (0 = quadrado, para maskable). */
function icon(scale, radius) {
  const w = 120 * scale;
  const h = 104 * scale;
  const x = (120 - w) / 2;
  const y = (120 - h) / 2 + 2;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs><radialGradient id="g" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="#fff6ec"/><stop offset="1" stop-color="#ffe0bf"/></radialGradient></defs>
    <rect width="120" height="120" rx="${radius}" fill="url(#g)"/>
    <g transform="translate(${x} ${y}) scale(${scale})">${mascot}</g>
  </svg>`);
}

// Ícone pequeno da barra de status do Android: só a silhueta branca com transparência.
const badge = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs><mask id="m"><rect width="120" height="120" fill="#fff"/><path d="M16 32 L60 62 L104 32" fill="none" stroke="#000" stroke-width="8" stroke-linejoin="round"/></mask></defs>
  <rect x="12" y="26" width="96" height="70" rx="14" fill="#fff" mask="url(#m)"/>
</svg>`);

const jobs = [
  ["icon-192.png", icon(0.86, 26), 192],
  ["icon-512.png", icon(0.86, 26), 512],
  ["icon-maskable-512.png", icon(0.66, 0), 512],
  ["apple-touch-icon.png", icon(0.8, 0), 180],
  ["badge-72.png", badge, 72],
];

for (const [name, svg, size] of jobs) {
  await sharp(svg, { density: 384 }).resize(size, size).png().toFile(path.join(out, name));
  console.log("ok", name);
}
