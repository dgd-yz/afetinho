"use client";

/* eslint-disable @next/next/no-img-element -- ícone pequeno e local */
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { BellRing, Download, Maximize, Smartphone, X } from "lucide-react";
import { Sheet } from "./sheet";
import { Button } from "./ui";
import { Mascot } from "./mascot";
import { InstallSteps, promptInstall, useInstallState } from "./install-card";

/** Já mostramos o convite automático neste aparelho (só aparece sozinho uma vez). */
const SEEN_KEY = "afeto:convite-instalar-visto";
/** A faixa de lembrete foi fechada nesta visita (volta na próxima). */
const HIDE_KEY = "afeto:faixa-instalar-oculta";

// Só nestas telas. Fora delas (painel do professor, escrever, sorteio, revelação) o convite não atrapalha.
const PATHS = ["/entrar", "/bem-vindo", "/inicio", "/caixinha", "/coringa", "/perfil"];

/**
 * Convite para instalar o app quando ele está aberto no navegador:
 * na primeira visita abre sozinho; depois fica uma faixa no topo lembrando. Dentro do app instalado, nada aparece.
 */
export function InstallNudge() {
  const path = usePathname();
  const { ready, standalone, installedBefore, canPrompt, ios } = useInstallState();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(true);
  const [justInstalled, setJustInstalled] = useState(false);
  const bannerRef = useRef<HTMLElement>(null);
  const active = ready && !standalone && PATHS.includes(path);
  const installed = installedBefore || justInstalled;

  useEffect(() => {
    let h = false;
    try {
      h = sessionStorage.getItem(HIDE_KEY) === "1";
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage só existe no navegador
    setHidden(h);
  }, []);

  // Ao trocar de tela, o Next só garante que a página fique à vista; a faixa mora logo acima dela e
  // às vezes sobra escondida (ex.: depois de entrar ou sair). Se só ela ficou de fora, sobe até o topo.
  useEffect(() => {
    const h = bannerRef.current?.offsetHeight ?? 0;
    if (h && window.scrollY > 0 && window.scrollY <= h) window.scrollTo({ top: 0, behavior: "instant" });
  }, [path]);

  // Primeira visita: abre o convite sozinho, uma vez por aparelho.
  useEffect(() => {
    if (!active || installed) return;
    let seen = true;
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1";
    } catch {}
    if (seen) return;
    const t = setTimeout(() => {
      setOpen(true);
      try {
        localStorage.setItem(SEEN_KEY, "1");
      } catch {}
    }, 900);
    return () => clearTimeout(t);
  }, [active, installed]);

  if (!active) return null;

  function hideForNow() {
    setHidden(true);
    try {
      sessionStorage.setItem(HIDE_KEY, "1");
    } catch {}
  }

  async function installNow() {
    if (canPrompt) {
      if (await promptInstall()) setJustInstalled(true);
      return;
    }
    setOpen(true);
  }

  return (
    <>
      {!hidden && (
        <aside ref={bannerRef} aria-label="Instalar o app" className="border-b-2 border-sol-esc/30 bg-sol-claro no-print">
          <div className="mx-auto flex max-w-md items-center gap-2 py-2 pl-3 pr-1">
            <Mascot mood={installed ? "wink" : "excited"} size={40} bob={false} />
            {installed ? (
              <p className="min-w-0 flex-1 text-[14px] font-bold leading-snug">Você já tem o app! Abra pelo ícone 💌 na tela do celular.</p>
            ) : (
              <>
                <p className="min-w-0 flex-1 text-[14px] font-bold leading-snug">Instale o app e receba os lembretes 🔔</p>
                <Button variant="tangerina" size="sm" className="shrink-0" onClick={installNow}>
                  <Download aria-hidden="true" size={18} /> Instalar
                </Button>
              </>
            )}
            <button
              type="button"
              onClick={hideForNow}
              aria-label="Esconder este aviso por agora"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ameixa-2 hover:bg-sol/40"
            >
              <X aria-hidden="true" size={20} />
            </button>
          </div>
        </aside>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="Instale o app 📲">
        <div className="flex items-center gap-4">
          <span className="flex shrink-0 flex-col items-center gap-1">
            <img src="/icons/icon-192.png" width={68} height={68} alt="" className="rounded-[18px] shadow-[0_3px_0_rgb(59_31_43/0.15)]" />
            <span className="text-[12px] font-bold text-ameixa-2">Afeto</span>
          </span>
          <p className="text-[16px] font-semibold leading-snug">O Amigo do Afeto fica na tela do seu celular, igual a um app de verdade.</p>
        </div>
        <ul className="mt-4 space-y-2 text-[15px]">
          <li className="flex items-start gap-2">
            <BellRing aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-coral" />
            <span>
              Lembrete na hora de escrever a cartinha
              {ios && <span className="text-ameixa-2"> (no iPhone, só com o app instalado)</span>}
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Smartphone aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-menta-esc" />
            <span>Abre num toque, sem procurar o link</span>
          </li>
          <li className="flex items-start gap-2">
            <Maximize aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-tangerina-esc" />
            <span>Tela cheia, sem a barra do navegador</span>
          </li>
        </ul>
        <div className="mt-5 rounded-2xl bg-white p-4">
          <InstallSteps
            onInstalled={() => {
              setJustInstalled(true);
              setOpen(false);
            }}
          />
        </div>
        <Button variant="fantasma" size="md" className="mt-2 w-full" onClick={() => setOpen(false)}>
          Agora não
        </Button>
      </Sheet>
    </>
  );
}
