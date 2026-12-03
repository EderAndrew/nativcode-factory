import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";
import "./globals.css";

// Inter Variable auto-hospedada (research.md §8; origem e SHA-256 em validation.md, T017).
// `next/font/local` pré-carrega o arquivo e gera o fallback métrico (Arial ajustado).
const inter = localFont({
  src: "./fonts/InterVariable.woff2",
  display: "swap",
  weight: "100 900",
  variable: "--font-inter",
});

// Metadados completos na Final Phase (T051, contracts/seo.md).
export const metadata: Metadata = {
  title: "NativCode",
};

export const viewport: Viewport = {
  width: "device-width",
};

/** Documento de todas as rotas (contracts/ui.md, "Documento"). */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <head>
        {/* Esquemas suportados antes da primeira pintura (guia `dark-mode`). O script
            de tema, logo depois deste meta, entra em US5 (T041). */}
        <meta name="color-scheme" content="light dark" />
      </head>
      <body>
        <a
          href="#conteudo"
          className="visually-hidden fixed top-2 left-2 z-50 rounded-md bg-surface px-4 py-3 font-semibold text-ink shadow"
        >
          Pular para o conteúdo
        </a>
        <SiteHeader />
        <main id="conteudo">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
