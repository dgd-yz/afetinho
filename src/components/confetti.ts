"use client";

import confetti from "canvas-confetti";

const COLORS = ["#ff8a3d", "#ffc93c", "#f0504c", "#2ec4b6", "#b892ff", "#ffffff"];

export function fireConfetti(big = false) {
  const base = { colors: COLORS, disableForReducedMotion: true, zIndex: 9999 };
  confetti({ ...base, particleCount: big ? 160 : 90, spread: big ? 100 : 70, origin: { y: 0.6 }, startVelocity: big ? 50 : 40 });
  if (big) {
    setTimeout(() => confetti({ ...base, particleCount: 80, angle: 60, spread: 70, origin: { x: 0, y: 0.7 } }), 250);
    setTimeout(() => confetti({ ...base, particleCount: 80, angle: 120, spread: 70, origin: { x: 1, y: 0.7 } }), 400);
  }
}

export function vibrate(pattern: number | number[] = 30) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {}
  }
}
