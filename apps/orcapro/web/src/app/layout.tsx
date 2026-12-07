import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import "./globals.css";

// Inter Variable auto-hospedada, cópia do arquivo do ReciboJá (research §4; SHA-256 em
// validation.md, T006). `next/font/local` pré-carrega e gera o fallback métrico.
const inter = localFont({
  src: "./fonts/InterVariable.woff2",
  display: "swap",
  weight: "100 900",
  variable: "--font-inter",
});

// contracts/ui.md, "SEO". Metadados completos, Open Graph e ícones entram na etapa de
// páginas legais, SEO e marca (plan.md, etapa 7).
export const metadata: Metadata = {
  title: "OrçaPro — Orçamentos profissionais em PDF, grátis e sem cadastro",
  description:
    "Crie, personalize e compartilhe seus orçamentos gratuitamente, sem cadastro.",
};

export const viewport: Viewport = {
  width: "device-width",
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
