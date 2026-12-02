import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";

export default async function AlunoLayout({ children }: LayoutProps<"/">) {
  const user = await requireStudent();
  if (!user.onboardedAt) redirect("/bem-vindo");
  return children;
}
