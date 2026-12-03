import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";
import { SCRIPT_TEMA } from "../components/theme-script";
import { site } from "../content/site";
import { TITULO } from "./metadados";
import "./globals.css";

// Inter Variable auto-hospedada (research.md §8; origem e SHA-256 em validation.md, T017).
// `next/font/local` pré-carrega o arquivo e gera o fallback métrico (Arial ajustado).
const inter = localFont({
  src: "./fonts/InterVariable.woff2",
  display: "swap",
  weight: "100 900",
  variable: "--font-inter",
});

// contracts/seo.md, "<head> de /". Cada rota define a própria canônica e o `og:url`
// (`metadadosDaRota`). A imagem `opengraph-image.png` e o texto alternativo vêm dos
// arquivos de mesmo nome nesta pasta.
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: TITULO, template: `%s — ${site.nome}` },
  description: site.descricao.busca,
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: site.nome,
    title: TITULO,
    description: site.descricao.busca,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
};

/** Documento de todas as rotas (contracts/ui.md, "Documento"). */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // O script de tema põe `data-color-scheme` no `<html>` antes da hidratação.
    <html lang="pt-BR" className={inter.variable} suppressHydrationWarning>
      <head>
        {/* Esquemas suportados antes da primeira pintura (guia `dark-mode`). O script
            logo depois aplica a escolha salva no `<html>` (research.md §5). */}
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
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
