import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Mascot } from "@/components/mascot";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function EntrarPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/admin" : "/inicio");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-safe">
      <div className="flex flex-1 flex-col justify-center py-10">
        <div className="flex flex-col items-center text-center">
          <Mascot mood="excited" size={140} />
          <h1 className="mt-4 font-display text-[40px] font-extrabold leading-none text-ameixa">
            Amigo do <span className="text-coral">Afeto</span>
          </h1>
          <p className="mt-3 max-w-xs text-[17px] font-semibold text-ameixa-2">Uma cartinha por dia pra alegrar alguém da turma 💛</p>
        </div>
        <LoginForm />
      </div>
      <p className="pb-6 text-center text-[14px] text-ameixa-2">
        É professor(a)?{" "}
        <Link href="/admin/entrar" className="font-bold text-ameixa underline underline-offset-4">
          Entrar no painel
        </Link>
      </p>
    </main>
  );
}
