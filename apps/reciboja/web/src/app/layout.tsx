import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import "./globals.css";

// Inter Variable auto-hospedada, cópia do arquivo do site (research §3; SHA-256 em
// validation.md, T006). `next/font/local` pré-carrega e gera o fallback métrico.
const inter = localFont({
  src: "./fonts/InterVariable.woff2",
  display: "swap",
  weight: "100 900",
  variable: "--font-inter",
});

// Textos de contracts/ui.md, "SEO". Metadados completos na T057.
export const metadata: Metadata = {
  title: "ReciboJá — Gerador de recibo de pagamento grátis em PDF",
  description:
    "Crie recibos de pagamento profissionais em PDF, grátis e sem cadastro. Ideal para autônomos e MEI. Os dados ficam só no seu dispositivo.",
};

export const viewport: Viewport = {
  width: "device-width",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
