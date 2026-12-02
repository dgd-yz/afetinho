import type { Metadata } from "next";
import QRCode from "qrcode";
import { Mascot } from "@/components/mascot";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Painel · Cartaz QR" };

export default async function CartazPage() {
  const url = (process.env.APP_URL || "https://cartinha.example.com").replace(/\/$/, "");
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#3b1f3a", light: "#ffffff" } });
  const host = url.replace(/^https?:\/\//, "");

  return (
    <div className="space-y-4">
      <style>{`@page { size: A4; margin: 10mm; } @media print { .cartaz { box-shadow: none !important; border: 0 !important; } }`}</style>
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[30px] font-extrabold">Cartaz com QR code</h1>
        <PrintButton />
      </div>
      <p className="no-print text-[15px] text-ameixa-2">Imprima e cole na sala. O QR abre o site; os passos ensinam a instalar o app e ativar os lembretes.</p>

      <article className="cartaz mx-auto flex aspect-[210/297] w-full max-w-[720px] flex-col items-center rounded-3xl border-2 border-borda bg-white p-[5%] text-center shadow-sm">
        <div className="flex items-center gap-3">
          <Mascot mood="excited" size={90} bob={false} />
          <div className="text-left">
            <p className="font-display text-[clamp(30px,5vw,52px)] font-extrabold leading-none text-coral-esc">Amigo do Afeto</p>
            <p className="font-hand text-[clamp(18px,2.6vw,26px)]">uma cartinha por dia para alegrar alguém 💌</p>
          </div>
        </div>

        <div className="mt-[5%] w-[52%] rounded-3xl border-4 border-tangerina p-3" role="img" aria-label={`QR code para ${host}`} dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="mt-3 font-display text-[clamp(20px,3.2vw,32px)] font-extrabold">{host}</p>
        <p className="text-[clamp(14px,1.9vw,18px)] font-semibold">
          Entre com o seu <b>CPF</b> (só números). Na primeira vez, a senha também é o seu CPF.
        </p>

        <div className="mt-[4%] grid w-full grid-cols-2 gap-4 text-left text-[clamp(13px,1.8vw,17px)]">
          <section className="rounded-2xl bg-creme p-4">
            <h2 className="font-display text-[clamp(17px,2.4vw,22px)] font-bold">🤖 Android</h2>
            <ol className="mt-1 list-decimal space-y-1 pl-5">
              <li>Abra o link no Chrome</li>
              <li>
                Toque em <b>Instalar app</b> (ou ⋮ → <b>Adicionar à tela inicial</b>)
              </li>
              <li>
                Abra pelo ícone e toque em <b>Ativar lembretes</b>
              </li>
            </ol>
          </section>
          <section className="rounded-2xl bg-creme p-4">
            <h2 className="font-display text-[clamp(17px,2.4vw,22px)] font-bold">🍎 iPhone</h2>
            <ol className="mt-1 list-decimal space-y-1 pl-5">
              <li>Abra o link no Safari</li>
              <li>
                Toque em <b>Compartilhar</b> ⬆️ → <b>Adicionar à Tela de Início</b>
              </li>
              <li>
                Abra pelo ícone e toque em <b>Ativar lembretes</b>
              </li>
            </ol>
          </section>
        </div>

        <p className="mt-auto pt-4 font-hand text-[clamp(16px,2.2vw,22px)]">Escreva todo dia, mantenha sua ofensiva 🔥 e espere o Dia da Revelação! 🎁</p>
      </article>
    </div>
  );
}
