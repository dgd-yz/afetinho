"use client";

import { useEffect, useRef, useState } from "react";
import { Eraser, Undo2 } from "lucide-react";
import { Button } from "./ui";

const COLORS = ["#3b1f2b", "#f0504c", "#ff8a3d", "#ffc93c", "#2ec4b6", "#5bc0eb", "#b892ff", "#ff9ecf"];
const SIZE = 900;

export function DoodlePad({ onDone, busy }: { onDone: (blob: Blob) => void; busy?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState(COLORS[0]);
  const [thick, setThick] = useState(10);
  const [dirty, setDirty] = useState(false);
  const history = useRef<ImageData[]>([]);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, SIZE, SIZE);
  }, []);

  function pos(e: React.PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE };
  }

  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    history.current = [...history.current.slice(-14), ctx.getImageData(0, 0, SIZE, SIZE)];
    drawing.current = true;
    const p = pos(e);
    last.current = p;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, thick / 2, 0, Math.PI * 2);
    ctx.fill();
    setDirty(true);
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || !last.current) return;
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    const p = pos(e);
    ctx.strokeStyle = color;
    ctx.lineWidth = thick;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  }

  function up() {
    drawing.current = false;
    last.current = null;
  }

  function undo() {
    const ctx = ref.current?.getContext("2d");
    const prev = history.current.pop();
    if (ctx && prev) ctx.putImageData(prev, 0, 0);
    if (!history.current.length) setDirty(false);
  }

  function clear() {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    history.current = [...history.current.slice(-14), ctx.getImageData(0, 0, SIZE, SIZE)];
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, SIZE, SIZE);
  }

  function done() {
    ref.current?.toBlob((b) => b && onDone(b), "image/png");
  }

  return (
    <div>
      <canvas
        ref={ref}
        width={SIZE}
        height={SIZE}
        aria-label="Área de desenho. Desenhe com o dedo."
        role="img"
        className="aspect-square w-full touch-none rounded-3xl border-2 border-borda bg-white"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Cores">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`Cor ${c}`}
            aria-pressed={color === c}
            onClick={() => setColor(c)}
            className={`h-10 w-10 rounded-full border-4 ${color === c ? "border-ameixa" : "border-white"}`}
            style={{ background: c }}
          />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button type="button" variant="branco" size="sm" aria-pressed={thick === 6} onClick={() => setThick(6)}>
          Fino
        </Button>
        <Button type="button" variant="branco" size="sm" aria-pressed={thick === 10} onClick={() => setThick(10)}>
          Médio
        </Button>
        <Button type="button" variant="branco" size="sm" aria-pressed={thick === 22} onClick={() => setThick(22)}>
          Grosso
        </Button>
        <Button type="button" variant="branco" size="sm" onClick={undo} aria-label="Desfazer traço">
          <Undo2 aria-hidden="true" size={18} />
        </Button>
        <Button type="button" variant="branco" size="sm" onClick={clear} aria-label="Limpar desenho">
          <Eraser aria-hidden="true" size={18} />
        </Button>
      </div>
      <Button type="button" variant="tangerina" size="lg" className="mt-4 w-full" onClick={done} disabled={!dirty || busy}>
        Usar este rabisco
      </Button>
    </div>
  );
}
