"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { loginAdmin } from "@/app/actions/auth";
import { Button, FieldError } from "@/components/ui";
import { inputClass } from "@/app/entrar/login-form";

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(loginAdmin, null);
  return (
    <form action={action} className="mt-8 space-y-4">
      <div>
        <label htmlFor="usuario" className="font-display text-[18px] font-bold">
          Usuário
        </label>
        <input id="usuario" name="usuario" autoComplete="username" autoCapitalize="none" className={inputClass} required />
      </div>
      <div>
        <label htmlFor="senha" className="font-display text-[18px] font-bold">
          Senha
        </label>
        <input id="senha" name="senha" type="password" autoComplete="current-password" className={inputClass} required />
      </div>
      <FieldError>{state?.error}</FieldError>
      <Button type="submit" variant="tangerina" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 aria-hidden="true" className="animate-spin" size={22} />}
        {pending ? "Entrando…" : "Entrar no painel"}
      </Button>
    </form>
  );
}
