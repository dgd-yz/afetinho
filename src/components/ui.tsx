import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "coral" | "tangerina" | "sol" | "menta" | "branco" | "fantasma" | "perigo";
type Size = "lg" | "md" | "sm";

const VARIANTS: Record<Variant, string> = {
  coral: "bg-coral text-white border-coral-esc hover:brightness-105",
  tangerina: "bg-tangerina text-ameixa border-tangerina-esc hover:brightness-105",
  sol: "bg-sol text-ameixa border-sol-esc hover:brightness-105",
  menta: "bg-menta text-ameixa border-menta-esc hover:brightness-105",
  branco: "bg-white text-ameixa border-borda hover:bg-creme-2",
  fantasma: "bg-transparent text-ameixa border-transparent hover:bg-creme-2 !border-b-0 active:!translate-y-0",
  perigo: "bg-white text-coral-esc border-coral/40 hover:bg-coral/10",
};

const SIZES: Record<Size, string> = {
  lg: "min-h-14 px-6 text-[19px] rounded-2xl border-b-[5px] active:border-b-2 active:translate-y-[3px]",
  md: "min-h-12 px-5 text-[17px] rounded-2xl border-b-4 active:border-b-[1px] active:translate-y-[3px]",
  sm: "min-h-10 px-4 text-[15px] rounded-xl border-b-[3px] active:border-b-[1px] active:translate-y-[2px]",
};

export function btnClass(variant: Variant = "coral", size: Size = "md", extra = "") {
  return `inline-flex select-none items-center justify-center gap-2 font-display font-bold leading-none tracking-tight border-2 transition-[transform,filter,background-color] duration-100 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${extra}`;
}

export function Button({ variant = "coral", size = "md", className = "", ...props }: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button {...props} className={btnClass(variant, size, className)} />;
}

export function ButtonLink({ variant = "coral", size = "md", className = "", ...props }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link {...props} className={btnClass(variant, size, className)} />;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl border-2 border-borda bg-white p-4 ${className}`}>{children}</div>;
}

export function Avatar({ emoji, color, size = 44, className = "", label }: { emoji: string; color: string; size?: number; className?: string; label?: string }) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 border-white shadow-[0_2px_0_rgb(59_31_43/0.12)] ${className}`}
      style={{ width: size, height: size, background: color, fontSize: size * 0.56 }}
    >
      <span className="leading-none">{emoji}</span>
    </span>
  );
}

export function Pill({ children, className = "", title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-display text-[16px] font-bold ${className}`}>
      {children}
    </span>
  );
}

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-2 rounded-xl bg-coral/10 px-3 py-2 text-[15px] font-semibold text-coral-esc">
      {children}
    </p>
  );
}

export function SectionTitle({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <h2 className={`font-display text-[22px] font-bold leading-tight ${className}`}>{children}</h2>;
}
