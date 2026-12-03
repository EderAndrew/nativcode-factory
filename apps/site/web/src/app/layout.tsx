import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

// Esqueleto da Phase 1 (T012). Fonte, tema, cabeçalho e rodapé entram na Phase 2.
export const metadata: Metadata = {
  title: "NativCode",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
