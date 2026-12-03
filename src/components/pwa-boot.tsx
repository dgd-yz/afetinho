"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    __afetoInstall?: BeforeInstallPromptEvent | null;
  }
  interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
  }
}

/** Marca no aparelho que o app já foi instalado (o Android divide esse armazenamento entre o Chrome e o app). */
export const INSTALLED_KEY = "afeto:app-instalado";

function rememberInstalled() {
  try {
    localStorage.setItem(INSTALLED_KEY, "1");
  } catch {}
}

export function isStandalone() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function isIOS() {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/** Registra o service worker, guarda o convite de instalação (Android) e avisa o servidor quando o app está instalado. */
export function PwaBoot() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      window.__afetoInstall = e as BeforeInstallPromptEvent;
      window.dispatchEvent(new Event("afeto-install-ready"));
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const onInstalled = () => {
      window.__afetoInstall = null;
      rememberInstalled();
      fetch("/api/pwa", { method: "POST" }).catch(() => {});
    };
    window.addEventListener("appinstalled", onInstalled);
    if (isStandalone()) rememberInstalled();
    if (isStandalone() && !sessionStorage.getItem("afeto-pwa-reported")) {
      fetch("/api/pwa", { method: "POST" })
        .then((r) => r.ok && sessionStorage.setItem("afeto-pwa-reported", "1"))
        .catch(() => {});
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return null;
}
