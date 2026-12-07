import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import { SCRIPT_TEMA } from "../components/theme-script";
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
  // `<meta name="color-scheme" content="light dark">`: os dois temas antes da primeira
  // pintura (guia `dark-mode-toggle`).
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // O script de tema põe `data-color-scheme` no `<html>` antes da hidratação.
    <html lang="pt-BR" className={inter.variable} suppressHydrationWarning>
      <head>
        {/* Escolha salva aplicada antes da primeira pintura (research §18; FR-056).
            Exceção única à regra de lint de research §23, autorizada pelo responsável em
            2026-12-07: `SCRIPT_TEMA` é uma constante do código, sem texto do usuário nem
            do arquivo; a CSP o libera pelo hash (`csp-estatica`). */}
        {/* eslint-disable-next-line no-restricted-syntax -- script de tema constante */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
