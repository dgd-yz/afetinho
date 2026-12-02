"use client";

import { useActionState } from "react";
import { changePassword } from "@/app/actions/student";
import { Button, FieldError } from "@/components/ui";

const input = "mt-1 block w-full rounded-2xl border-2 border-borda bg-white px-4 py-3 text-[17px] font-bold focus:border-tangerina focus:outline-none";

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="mt-3 space-y-3">
      <div>
        <label htmlFor="nova" className="text-[15px] font-bold">
          Nova senha
        </label>
        <input id="nova" name="nova" type="password" autoComplete="new-password" minLength={6} className={input} required />
      </div>
      <div>
        <label htmlFor="confirmar" className="text-[15px] font-bold">
          Repita a nova senha
        </label>
        <input id="confirmar" name="confirmar" type="password" autoComplete="new-password" minLength={6} className={input} required />
      </div>
      <FieldError>{state?.error}</FieldError>
      {state?.ok && (
        <p role="status" className="rounded-xl bg-menta/15 px-3 py-2 text-[15px] font-semibold text-menta-esc">
          {state.ok}
        </p>
      )}
      <Button type="submit" variant="branco" size="md" disabled={pending}>
        Trocar senha
      </Button>
    </form>
  );
}
