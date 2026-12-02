"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, BellOff, BellRing, Loader2 } from "lucide-react";
import { Button } from "./ui";
import { isIOS, isStandalone } from "./pwa-boot";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; ++i) out[i] = raw.charCodeAt(i);
  return out;
}

type St = "loading" | "unsupported" | "ios-install" | "denied" | "off" | "on" | "busy";

export function PushToggle({ vapidKey, compact = false }: { vapidKey: string | null; compact?: boolean }) {
  const [st, setSt] = useState<St>("loading");
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      setSt(isIOS() && !isStandalone() ? "ios-install" : "unsupported");
      return;
    }
    if (Notification.permission === "denied") return setSt("denied");
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      // garante que o servidor conhece esta inscrição
      fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sub.toJSON()) }).catch(() => {});
      setSt("on");
    } else setSt("off");
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lê permissões do navegador
    refresh().catch(() => setSt("unsupported"));
  }, [refresh]);

  async function enable() {
    if (!vapidKey) return setMsg("As notificações ainda não foram configuradas no servidor.");
    setSt("busy");
    setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setSt(perm === "denied" ? "denied" : "off");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidKey) });
      const r = await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sub.toJSON()) });
      if (!r.ok) throw new Error();
      setSt("on");
      setMsg("Prontinho! Vou te lembrar de escrever nos dias de aula 💛");
    } catch {
      setSt("off");
      setMsg("Não consegui ativar agora. Tente de novo.");
    }
  }

  async function test() {
    setMsg(null);
    const r = await fetch("/api/push/test", { method: "POST" });
    setMsg(r.ok ? "Mandei uma notificação de teste. Chegou?" : "Não consegui mandar o teste.");
  }

  return (
    <div aria-live="polite">
      {st === "loading" && <p className="flex items-center gap-2 text-ameixa-2"><Loader2 aria-hidden="true" className="animate-spin" size={18} /> Verificando lembretes…</p>}
      {st === "unsupported" && <p className="text-[15px] text-ameixa-2">Este navegador não aceita notificações. Tente pelo Chrome (Android) ou instale o app (iPhone).</p>}
      {st === "ios-install" && (
        <p className="flex gap-2 rounded-2xl bg-sol-claro px-4 py-3 text-[15px] font-semibold">
          <BellOff aria-hidden="true" size={20} className="shrink-0" /> No iPhone, os lembretes só funcionam depois de instalar o app na Tela de Início.
        </p>
      )}
      {st === "denied" && (
        <p className="flex gap-2 rounded-2xl bg-coral/10 px-4 py-3 text-[15px] font-semibold text-coral-esc">
          <BellOff aria-hidden="true" size={20} className="shrink-0" /> As notificações foram bloqueadas. Libere nas configurações do navegador (ícone de cadeado ao lado do endereço → Notificações).
        </p>
      )}
      {(st === "off" || st === "busy") && (
        <Button variant="sol" size={compact ? "md" : "lg"} className="w-full" onClick={enable} disabled={st === "busy"}>
          {st === "busy" ? <Loader2 aria-hidden="true" className="animate-spin" size={20} /> : <Bell aria-hidden="true" size={20} />}
          Ativar lembretes
        </Button>
      )}
      {st === "on" && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="flex items-center gap-2 font-bold text-menta-esc">
            <BellRing aria-hidden="true" size={20} /> Lembretes ativados
          </p>
          {!compact && (
            <Button variant="branco" size="sm" onClick={test}>
              Testar
            </Button>
          )}
        </div>
      )}
      {msg && <p className="mt-2 text-[15px] font-semibold">{msg}</p>}
    </div>
  );
}
