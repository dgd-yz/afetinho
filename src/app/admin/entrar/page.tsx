import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Mascot } from "@/components/mascot";
import { AdminLoginForm } from "./admin-login-form";

export const metadata: Metadata = { title: "Painel do professor" };

export default async function AdminEntrarPage() {
  const user = await getCurrentUser();
  if (user?.role === "admin") redirect("/admin");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <div className="flex items-center gap-4">
        <Mascot mood="proud" size={84} />
        <div>
          <h1 className="font-display text-[30px] font-extrabold leading-tight">Painel do professor</h1>
          <p className="text-[15px] text-ameixa-2">Amigo do Afeto</p>
        </div>
      </div>
      <AdminLoginForm />
      <Link href="/entrar" className="mt-8 text-center text-[15px] font-bold underline underline-offset-4">
        Sou aluno(a)
      </Link>
    </main>
  );
}
