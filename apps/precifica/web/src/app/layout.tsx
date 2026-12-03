import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "./globals.css";

// Textos de contracts/ui.md, "Documento". Nenhum recurso de outra origem.
export const metadata: Metadata = {
  title: "Precifica — calcule o preço de venda do seu produto",
  description:
    "Calcule grátis o preço de venda sugerido a partir dos custos, da margem de lucro e das taxas sobre a venda. Sem cadastro.",
  // Escala de texto do sistema (modern-web-guidance "respect-os-text-scale").
  other: { "text-scale": "scale" },
};

export const viewport: Viewport = {
  width: "device-width",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
