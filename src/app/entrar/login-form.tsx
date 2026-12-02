"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { loginStudent } from "@/app/actions/auth";
import { Button, FieldError } from "@/components/ui";

function maskCpf(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
}

export const inputClass =
  "mt-1.5 block w-full rounded-2xl border-2 border-borda bg-white px-4 py-3.5 text-[19px] font-bold tracking-wide text-ameixa placeholder:font-semibold placeholder:text-ameixa-2/50 focus:border-tangerina focus:outline-none";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginStudent, null);
  const [cpf, setCpf] = useState("");
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="mt-8 space-y-4" noValidate>
      <div>
        <label htmlFor="cpf" className="font-display text-[18px] font-bold">
          CPF
        </label>
        <input
          id="cpf"
          name="cpf"
          inputMode="numeric"
          autoComplete="username"
          placeholder="000.000.000-00"
          value={cpf}
          onChange={(e) => setCpf(maskCpf(e.target.value))}
          className={inputClass}
          required
        />
      </div>
      <div>
        <label htmlFor="senha" className="font-display text-[18px] font-bold">
          Senha
        </label>
        <div className="relative">
          <input
            id="senha"
            name="senha"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            placeholder="No primeiro acesso, é o seu CPF"
            className={`${inputClass} pr-14`}
            aria-describedby="senha-dica"
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Esconder senha" : "Mostrar senha"}
            className="absolute right-2 top-1/2 inline-flex h-11 w-11 -translate-y-[calc(50%-3px)] items-center justify-center rounded-xl text-ameixa-2 hover:bg-creme-2"
          >
            {show ? <EyeOff aria-hidden="true" size={22} /> : <Eye aria-hidden="true" size={22} />}
          </button>
        </div>
        <p id="senha-dica" className="mt-1.5 text-[14px] text-ameixa-2">
          Dica: a senha é o seu CPF, só os números.
        </p>
      </div>
      <FieldError>{state?.error}</FieldError>
      <Button type="submit" variant="coral" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 aria-hidden="true" className="animate-spin" size={22} />}
        {pending ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
