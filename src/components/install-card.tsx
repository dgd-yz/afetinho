"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CheckCircle2, Copy, Download, EllipsisVertical, MonitorDown, Share, SquarePlus } from "lucide-react";
import { Button } from "./ui";
import { Mascot } from "./mascot";
import { INSTALLED_KEY, isIOS, isStandalone } from "./pwa-boot";

export type InstallPlatform = "android" | "ios" | "ios-other" | "inapp" | "desktop";

function subscribe(cb: () => void) {
  window.addEventListener("afeto-install-ready", cb);
  return () => window.removeEventListener("afeto-install-ready", cb);
}

function detectPlatform(): InstallPlatform {
  const ua = navigator.userAgent;
  // navegadores de dentro de outros apps (Instagram, Facebook, TikTok, WebView do Android) não instalam nada
  if (/FBAN|FBAV|Instagram|TikTok|musical_ly|Snapchat|Line\/|; wv\)/i.test(ua)) return "inapp";
  if (isIOS()) return /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua) ? "ios-other" : "ios";
  if (/Android|Mobile/i.test(ua)) return "android";
  return "desktop";
}

export function useInstallState() {
  const canPrompt = useSyncExternalStore(subscribe, () => !!window.__afetoInstall, () => false);
  const [env, setEnv] = useState<{ standalone: boolean; platform: InstallPlatform; installedBefore: boolean } | null>(null);
  useEffect(() => {
    const read = () => {
      let installedBefore = false;
      try {
        installedBefore = localStorage.getItem(INSTALLED_KEY) === "1";
      } catch {}
      setEnv({ standalone: isStandalone(), platform: detectPlatform(), installedBefore });
    };
    read(); // só existe no navegador
    const onInstalled = () => setEnv((e) => (e ? { ...e, installedBefore: true } : e));
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);
  return {
    canPrompt,
    ready: env !== null,
    standalone: env?.standalone ?? false,
    platform: env?.platform ?? "android",
    ios: env?.platform === "ios" || env?.platform === "ios-other",
    /** Já instalou neste aparelho (vimos o app aberto ou o Chrome avisou), mas agora está no navegador. */
    installedBefore: env?.installedBefore ?? false,
  };
}

/** Abre o convite nativo do Chrome/Edge. Devolve true se a pessoa aceitou. */
export async function promptInstall(): Promise<boolean> {
  const ev = window.__afetoInstall;
  if (!ev) return false;
  window.__afetoInstall = null; // o Chrome só deixa usar o convite uma vez
  window.dispatchEvent(new Event("afeto-install-ready"));
  await ev.prompt();
  const { outcome } = await ev.userChoice;
  return outcome === "accepted";
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sol font-display">{n}</span>
      <span className="min-w-0">{children}</span>
    </li>
  );
}

/** O "como instalar" certo para cada celular/navegador: botão quando dá, passo a passo quando não dá. */
export function InstallSteps({ onInstalled }: { onInstalled?: () => void }) {
  const { canPrompt, platform } = useInstallState();
  const [copied, setCopied] = useState(false);

  if (canPrompt) {
    return (
      <Button
        variant="tangerina"
        size="lg"
        className="w-full"
        onClick={async () => {
          if (await promptInstall()) onInstalled?.();
        }}
      >
        <Download aria-hidden="true" size={22} /> Instalar app
      </Button>
    );
  }

  if (platform === "inapp") {
    return (
      <div className="space-y-3 text-[15px] font-semibold">
        <p>Este navegador de dentro do app não consegue instalar. Abra o link no Chrome ou no Safari:</p>
        <ol className="space-y-2">
          <Step n={1}>
            Toque nos três pontinhos <EllipsisVertical aria-label="(três pontinhos)" size={18} className="inline align-[-3px]" /> lá em cima
          </Step>
          <Step n={2}>Escolha “Abrir no navegador”</Step>
        </ol>
        <Button
          variant="branco"
          size="sm"
          className="w-full"
          onClick={() => {
            navigator.clipboard
              ?.writeText(location.origin)
              .then(() => setCopied(true))
              .catch(() => {});
          }}
        >
          <Copy aria-hidden="true" size={18} /> {copied ? "Link copiado!" : "Copiar o link do app"}
        </Button>
      </div>
    );
  }

  if (platform === "ios" || platform === "ios-other") {
    return (
      <ol className="space-y-2 text-[15px] font-semibold">
        <Step n={1}>
          {platform === "ios" ? "No Safari, toque em " : "Toque em "}
          <Share aria-label="Compartilhar" size={20} className="inline align-[-4px] text-[#0a84ff]" /> Compartilhar
          {platform === "ios-other" && " (ao lado do endereço)"}
        </Step>
        <Step n={2}>
          Escolha <SquarePlus aria-hidden="true" size={20} className="inline align-[-4px]" /> “Adicionar à Tela de Início”
        </Step>
        <Step n={3}>Abra pelo ícone novo e entre com seu CPF lá dentro</Step>
      </ol>
    );
  }

  if (platform === "desktop") {
    return (
      <ol className="space-y-2 text-[15px] font-semibold">
        <Step n={1}>
          No Chrome ou no Edge, clique no ícone <MonitorDown aria-label="de instalar" size={20} className="inline align-[-4px]" /> no fim da barra de endereço
        </Step>
        <Step n={2}>Confirme em “Instalar”</Step>
      </ol>
    );
  }

  return (
    <ol className="space-y-2 text-[15px] font-semibold">
      <Step n={1}>
        No Chrome, toque no menu <EllipsisVertical aria-label="(três pontinhos)" size={20} className="inline align-[-4px]" />
      </Step>
      <Step n={2}>Escolha “Instalar app” ou “Adicionar à tela inicial”</Step>
    </ol>
  );
}

/** Convite para instalar o app — aparece até o aluno instalar. */
export function InstallCard({ showWhenInstalled = false }: { showWhenInstalled?: boolean }) {
  const { standalone, ready } = useInstallState();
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
      <div className="mt-4">
        <InstallSteps onInstalled={() => setInstalled(true)} />
      </div>
    </section>
  );
}
