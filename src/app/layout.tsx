import type { Metadata, Viewport } from "next";
import { Baloo_2, Nunito, Patrick_Hand } from "next/font/google";
import { PwaBoot } from "@/components/pwa-boot";
import { InstallNudge } from "@/components/install-nudge";
import "./globals.css";

const baloo = Baloo_2({ variable: "--font-baloo", subsets: ["latin"], weight: ["500", "600", "700", "800"] });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"], weight: ["400", "600", "700", "800"] });
const hand = Patrick_Hand({ variable: "--font-hand-raw", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: { default: "Amigo do Afeto", template: "%s · Amigo do Afeto" },
  description: "Uma cartinha por dia para o seu amigo do afeto da turma.",
  applicationName: "Amigo do Afeto",
  appleWebApp: { capable: true, title: "Afeto", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#fff6ea",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${baloo.variable} ${nunito.variable} ${hand.variable} h-full`}>
      <body className="min-h-full">
        {/* captura o convite de instalação (Android) antes do React carregar */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__afetoInstall=e;window.dispatchEvent(new Event('afeto-install-ready'))});",
          }}
        />
        <PwaBoot />
        <InstallNudge />
        {children}
      </body>
    </html>
  );
}
