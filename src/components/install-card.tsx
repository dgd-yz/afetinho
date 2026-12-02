"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share, SquarePlus, EllipsisVertical, CheckCircle2 } from "lucide-react";
import { Button } from "./ui";
import { Mascot } from "./mascot";
import { isIOS, isStandalone } from "./pwa-boot";

function subscribe(cb: () => void) {
  window.addEventListener("afeto-install-ready", cb);
  return () => window.removeEventListener("afeto-install-ready", cb);
}

export function useInstallState() {
  const canPrompt = useSyncExternalStore(subscribe, () => !!window.__afetoInstall, () => false);
  const [env, setEnv] = useState<{ standalone: boolean; ios: boolean } | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- só existe no navegador
    setEnv({ standalone: isStandalone(), ios: isIOS() });
  }, []);
  return { canPrompt, standalone: env?.standalone ?? false, ios: env?.ios ?? false, ready: env !== null };
}

/** Convite para instalar o app — aparece até o aluno instalar. */
export function InstallCard({ showWhenInstalled = false }: { showWhenInstalled?: boolean }) {
  const { canPrompt, standalone, ios, ready } = useInstallState();
  const [installed, setInstalled] = useState(false);
  if (!ready) return null;
  if (standalone || installed) {
    if (!showWhenInstalled) return null;
    return (
      <p className="flex items-center gap-2 rounded-2xl bg-menta/15 px-4 py-3 font-bold text-menta-esc">
        <CheckCircle2 aria-hidden="true" size={22} /> App instalado neste celular
      </p>
    );
  }

  async function install() {
    const ev = window.__afetoInstall;
    if (!ev) return;
    await ev.prompt();
    const { outcome } = await ev.userChoice;
    if (outcome === "accepted") setInstalled(true);
    window.__afetoInstall = null;
  }

  return (
    <section aria-labelledby="install-title" className="rounded-3xl border-2 border-dashed border-tangerina bg-white p-4">
      <div className="flex items-start gap-3">
        <Mascot mood="excited" size={64} />
        <div className="min-w-0">
          <h2 id="install-title" className="font-display text-[20px] font-bold leading-tight">
            Instala o app, vai! 📲
          </h2>
          <p className="mt-1 text-[15px] text-ameixa-2">Fica na tela do celular igual app de verdade e eu te lembro de escrever todo dia.</p>
        </div>
      </div>
      {canPrompt ? (
        <Button variant="tangerina" size="md" className="mt-4 w-full" onClick={install}>
          <Download aria-hidden="true" size={20} /> Instalar app
        </Button>
      ) : ios ? (
        <ol className="mt-4 space-y-2 text-[15px] font-semibold">
          <li className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sol font-display">1</span>
            No Safari, toque em <Share aria-label="Compartilhar" size={20} className="text-[#0a84ff]" /> Compartilhar
          </li>
          <li className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sol font-display">2</span>
            Escolha <SquarePlus aria-hidden="true" size={20} /> “Adicionar à Tela de Início”
          </li>
          <li className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sol font-display">3</span>
            Abra pelo ícone novo e ative os lembretes
          </li>
        </ol>
      ) : (
        <ol className="mt-4 space-y-2 text-[15px] font-semibold">
          <li className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sol font-display">1</span>
            No Chrome, toque no menu <EllipsisVertical aria-label="três pontinhos" size={20} />
          </li>
          <li className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sol font-display">2</span>
            Escolha “Instalar app” ou “Adicionar à tela inicial”
          </li>
        </ol>
      )}
    </section>
  );
}
