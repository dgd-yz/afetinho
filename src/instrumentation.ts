export async function register() {
  // Durante o `next build` (ex.: dentro do Docker) não há banco: só liga quando o servidor sobe de verdade.
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { boot } = await import("./server/boot");
    await boot();
  }
}
