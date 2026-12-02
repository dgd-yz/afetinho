import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");
  if (user.role === "admin") redirect("/admin");
  redirect(user.onboardedAt ? "/inicio" : "/bem-vindo");
}
