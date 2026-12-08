import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import "./globals.css";

// Inter Variable auto-hospedada, cópia do arquivo do OrçaPro (research §14; SHA-256 em
// validation.md, T006). `next/font/local` pré-carrega e gera o fallback métrico.
const inter = localFont({
  src: "./fonts/InterVariable.woff2",
  display: "swap",
  weight: "100 900",
  variable: "--font-inter",
});

// Título de research §20. Descrição, canônica, Open Graph e imagens entram na T052.
export const metadata: Metadata = {
  title: "PrintCost — Calculadora de custo de impressão 3D",
};

export const viewport: Viewport = {
  width: "device-width",
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body className="flex min-h-dvh flex-col font-sans">{children}</body>
    </html>
  );
}
