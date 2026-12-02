"use client";

import { useActionState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import type { FormState } from "@/app/actions/admin";
import { Button } from "@/components/ui";

type Variant = "coral" | "tangerina" | "sol" | "menta" | "branco" | "perigo";

export function ActionForm({
  action,
  submit,
  children,
  hidden,
  variant = "tangerina",
  size = "md",
  confirmText,
  className = "",
  buttonClass = "",
  ariaLabel,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  submit: ReactNode;
  children?: ReactNode;
  hidden?: Record<string, string>;
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  confirmText?: string;
  className?: string;
  buttonClass?: string;
  ariaLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      <Button type="submit" variant={variant} size={size} disabled={pending} className={buttonClass} aria-label={ariaLabel}>
        {pending && <Loader2 aria-hidden="true" className="animate-spin" size={18} />}
        {submit}
      </Button>
      <span aria-live="polite">
        {state?.error && (
          <span role="alert" className="mt-2 block rounded-xl bg-coral/10 px-3 py-2 text-[14px] font-semibold text-coral-esc">
            {state.error}
          </span>
        )}
        {state?.ok && <span className="mt-2 block rounded-xl bg-menta/15 px-3 py-2 text-[14px] font-semibold text-menta-esc">{state.ok}</span>}
      </span>
    </form>
  );
}
