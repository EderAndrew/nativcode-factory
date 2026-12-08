import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import { Cabecalho } from "../components/cabecalho";
import { Rodape } from "../components/rodape";
import { SCRIPT_TEMA } from "../components/theme-script";
import { DESCRICAO, NOME, TITULO, URL_SITE } from "./metadados";

import "./globals.css";

// Inter Variable auto-hospedada, cópia do arquivo do ReciboJá (research §4; SHA-256 em
// validation.md, T006). `next/font/local` pré-carrega e gera o fallback métrico.
const inter = localFont({
  src: "./fonts/InterVariable.woff2",
  display: "swap",
  weight: "100 900",
  variable: "--font-inter",
});

// contracts/ui.md, "Páginas legais, 404 e metadados". Cada rota define a própria canônica
// e o `og:url` (`metadadosDaRota`). A imagem `opengraph-image.png`, o texto alternativo,
// `icon.svg` e `apple-icon.png` vêm dos arquivos de mesmo nome nesta pasta.
export const metadata: Metadata = {
  metadataBase: new URL(URL_SITE),
  title: { default: TITULO, template: `%s — ${NOME}` },
  description: DESCRICAO,
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: NOME,
    title: TITULO,
    description: DESCRICAO,
  },
  twitter: { card: "summary_large_image" },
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
      {/* Coluna flexível: nas páginas curtas, o rodapé fica no fim da tela. */}
      <body className="flex min-h-dvh flex-col font-sans">
        <Cabecalho />
        {children}
        <Rodape />
      </body>
    </html>
  );
}
