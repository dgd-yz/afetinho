import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { achievementsFor, loadStudentState } from "@/lib/game";
import { firstName } from "@/lib/rules";
import { logout } from "@/app/actions/auth";
import { Button, Card } from "@/components/ui";
import { InstallCard } from "@/components/install-card";
import { PushToggle } from "@/components/push-toggle";
import { ProfileEditor } from "./profile-editor";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Perfil" };

export default async function PerfilPage() {
  const user = await requireStudent();
  const s = await loadStudentState(user);
  const achievements = await achievementsFor(user, s);
  const earned = achievements.filter((a) => a.earned).length;
  return (
    <main className="space-y-5 py-4">
      <h1 className="font-display text-[30px] font-extrabold">Perfil</h1>
      <ProfileEditor avatar={user.avatar} color={user.color} nickname={user.nickname ?? firstName(user.name)} fullName={user.name} />

      <div className="grid grid-cols-3 gap-2 text-center">
        <Card className="!p-3">
          <p className="font-display text-[28px] font-extrabold leading-none">🔥 {s.streak.streak}</p>
          <p className="mt-1 text-[12px] font-bold text-ameixa-2">ofensiva</p>
        </Card>
        <Card className="!p-3">
          <p className="font-display text-[28px] font-extrabold leading-none">{s.streak.best}</p>
          <p className="mt-1 text-[12px] font-bold text-ameixa-2">recorde</p>
        </Card>
        <Card className="!p-3">
          <p className="font-display text-[28px] font-extrabold leading-none">{s.sentCount}</p>
          <p className="mt-1 text-[12px] font-bold text-ameixa-2">enviadas</p>
        </Card>
      </div>

      <section aria-labelledby="conquistas">
        <h2 id="conquistas" className="font-display text-[22px] font-bold">
          Conquistas <span className="text-[16px] text-ameixa-2">({earned}/{achievements.length})</span>
        </h2>
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {achievements.map((a) => (
            <li
              key={a.code}
              className={`flex flex-col items-center rounded-2xl border-2 p-2 text-center ${a.earned ? "border-sol-esc bg-sol-claro" : "border-borda bg-white"}`}
            >
              <span className={`text-[34px] leading-none ${a.earned ? "" : "opacity-30 grayscale"}`} aria-hidden="true">
                {a.emoji}
              </span>
              <span className="mt-1 text-[13px] font-extrabold leading-tight">{a.title}</span>
              <span className="text-[11px] leading-tight text-ameixa-2">{a.desc}</span>
              <span className="sr-only">{a.earned ? "Conquistada" : "Ainda não conquistada"}</span>
            </li>
          ))}
        </ul>
      </section>

      <Card>
        <h2 className="mb-3 font-display text-[20px] font-bold">Lembretes 🔔</h2>
        <PushToggle vapidKey={process.env.VAPID_PUBLIC_KEY ?? null} />
      </Card>

      <InstallCard showWhenInstalled />

      <Card>
        <h2 className="font-display text-[20px] font-bold">Trocar senha</h2>
        <p className="mt-1 text-[14px] text-ameixa-2">Opcional. Se trocar, use a senha nova no próximo login.</p>
        <PasswordForm />
      </Card>

      <Card className="text-[14px] text-ameixa-2">
        <h2 className="font-display text-[18px] font-bold text-ameixa">Combinados 💛</h2>
        <p className="mt-1">É sobre amizade: elogios, incentivo e piadas do bem. Para cuidar da turma, o professor pode ler as cartinhas e esconder alguma que fuja do clima de afeto.</p>
      </Card>

      <form action={logout}>
        <Button type="submit" variant="perigo" size="md" className="w-full">
          <LogOut aria-hidden="true" size={20} /> Sair
        </Button>
      </form>
      <p className="pb-2 text-center text-[12px] text-ameixa-2">Figurinhas do Afetinho: desenho original. Presentes e reações 3D: Fluent Emoji (Microsoft), licença MIT.</p>
    </main>
  );
}
