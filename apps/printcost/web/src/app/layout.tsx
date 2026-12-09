import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import { SCRIPT_TEMA } from "../components/theme-script";
import { DESCRICAO, NOME, TITULO, URL_SITE } from "./metadados";

import "./globals.css";

// Inter Variable auto-hospedada, cópia do arquivo do OrçaPro (research §14; SHA-256 em
// validation.md, T006). `next/font/local` pré-carrega e gera o fallback métrico.
const inter = localFont({
  src: "./fonts/InterVariable.woff2",
  display: "swap",
  weight: "100 900",
  variable: "--font-inter",
});

// research §20: título, descrição, canônica, Open Graph e Twitter. A imagem
// `opengraph-image.png`, o texto alternativo, `icon.svg` e `apple-icon.png` vêm dos
// arquivos de mesmo nome nesta pasta.
export const metadata: Metadata = {
  metadataBase: new URL(URL_SITE),
  title: TITULO,
  description: DESCRICAO,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: NOME,
    url: "/",
    title: TITULO,
    description: DESCRICAO,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // O script de tema põe `data-color-scheme` no `<html>` antes da hidratação.
    <html lang="pt-BR" className={inter.variable} suppressHydrationWarning>
      <head>
        {/* Escolha salva aplicada antes da primeira pintura (research §13; FR-022).
            Exceção única à regra de lint de research §22 (ADR 0011, decisão 5):
            `SCRIPT_TEMA` é uma constante do código, sem texto do usuário; a CSP o libera
            pelo hash (`csp-estatica`). */}
        {/* eslint-disable-next-line no-restricted-syntax -- script de tema constante */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="flex min-h-dvh flex-col font-sans">{children}</body>
    </html>
  );
}
