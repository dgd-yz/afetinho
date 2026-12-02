"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import {
  clearFailures,
  cpfDigits,
  createSession,
  destroySession,
  hashCpf,
  registerFailure,
  safeEqual,
  tooManyAttempts,
  verifyStudentPassword,
} from "@/lib/auth";

export type FormState = { error?: string; ok?: string } | null;

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

export async function loginStudent(_: FormState, fd: FormData): Promise<FormState> {
  const cpf = cpfDigits(String(fd.get("cpf") ?? ""));
  const senha = String(fd.get("senha") ?? "");
  if (cpf.length !== 11) return { error: "Digite os 11 números do seu CPF." };
  if (!senha) return { error: "Digite a senha. No primeiro acesso, ela é o seu CPF." };
  const key = `cpf:${cpf}`;
  const ipKey = `ip:${await clientIp()}`;
  if (tooManyAttempts(key)) return { error: "Muitas tentativas. Espere 15 minutos ou fale com o professor." };
  const [user] = await db.select().from(schema.users).where(eq(schema.users.cpfHash, hashCpf(cpf))).limit(1);
  const ok = !!user && user.active && user.role === "student" && (await verifyStudentPassword(user, cpf, senha));
  if (!ok) {
    registerFailure(key);
    registerFailure(ipKey);
    return { error: "CPF ou senha não conferem. No primeiro acesso, a senha é o seu CPF (só os números)." };
  }
  clearFailures(key);
  await createSession(user.id);
  redirect(user.onboardedAt ? "/inicio" : "/bem-vindo");
}

export async function loginAdmin(_: FormState, fd: FormData): Promise<FormState> {
  const username = String(fd.get("usuario") ?? "").trim().toLowerCase();
  const password = String(fd.get("senha") ?? "");
  const envUser = (process.env.ADMIN_USER ?? "").trim().toLowerCase();
  const envPass = process.env.ADMIN_PASSWORD ?? "";
  if (!envUser || !envPass) return { error: "Login do professor não configurado (ADMIN_USER / ADMIN_PASSWORD)." };
  const key = `admin:${await clientIp()}`;
  if (tooManyAttempts(key)) return { error: "Muitas tentativas. Espere 15 minutos." };
  if (!safeEqual(username, envUser) || !safeEqual(password, envPass)) {
    registerFailure(key);
    return { error: "Usuário ou senha incorretos." };
  }
  clearFailures(key);
  const [existing] = await db.select().from(schema.users).where(eq(schema.users.username, envUser)).limit(1);
  const admin =
    existing ??
    (
      await db
        .insert(schema.users)
        .values({ role: "admin", name: "Professor(a)", username: envUser, avatar: "🦉", color: "#B892FF", onboardedAt: new Date() })
        .returning()
    )[0];
  await createSession(admin.id);
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/entrar");
}
