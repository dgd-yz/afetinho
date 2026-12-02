import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db, schema } from "./db";
import type { User } from "./db/schema";

export const SESSION_COOKIE = "afeto_sess";
const SESSION_DAYS = 60;

export function cpfDigits(s: string): string {
  return s.replace(/\D/g, "");
}

export function hashCpf(digits: string): string {
  const pepper = process.env.CPF_PEPPER;
  if (!pepper) throw new Error("CPF_PEPPER não configurado");
  return createHmac("sha256", pepper).update(digits).digest("hex");
}

export function maskCpf(d: string): string {
  return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
}

function sha256(s: string) {
  return createHash("sha256").update(s).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const ha = Buffer.from(sha256(a));
  const hb = Buffer.from(sha256(b));
  return timingSafeEqual(ha, hb);
}

// ---- limite de tentativas (memória; um container só) ----
const attempts = new Map<string, { n: number; until: number }>();
const WINDOW = 15 * 60_000;
const MAX = 6;

export function tooManyAttempts(key: string): boolean {
  const a = attempts.get(key);
  return !!a && a.until > Date.now() && a.n >= MAX;
}
export function registerFailure(key: string) {
  const a = attempts.get(key);
  if (!a || a.until < Date.now()) attempts.set(key, { n: 1, until: Date.now() + WINDOW });
  else a.n++;
}
export function clearFailures(key: string) {
  attempts.delete(key);
}

// ---- sessões ----
export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.insert(schema.sessions).values({ id: sha256(token), userId, expiresAt });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(schema.sessions).where(eq(schema.sessions.id, sha256(token)));
  jar.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<User | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await db
    .select({ user: schema.users })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
    .where(and(eq(schema.sessions.id, sha256(token)), gt(schema.sessions.expiresAt, new Date())))
    .limit(1);
  const user = rows[0]?.user;
  if (!user || !user.active) return null;
  if (!user.lastSeenAt || Date.now() - user.lastSeenAt.getTime() > 5 * 60_000) {
    await db.update(schema.users).set({ lastSeenAt: new Date() }).where(eq(schema.users.id, user.id));
  }
  return user;
});

export async function requireStudent(): Promise<User> {
  const u = await getCurrentUser();
  if (!u) redirect("/entrar");
  if (u.role !== "student") redirect("/admin");
  return u;
}

export async function requireAdmin(): Promise<User> {
  const u = await getCurrentUser();
  if (!u || u.role !== "admin") redirect("/admin/entrar");
  return u;
}

export async function verifyStudentPassword(user: User, cpf: string, password: string): Promise<boolean> {
  if (!user.passwordHash) return safeEqual(cpfDigits(password), cpf);
  const bcrypt = await import("bcryptjs");
  return bcrypt.compare(password, user.passwordHash);
}
