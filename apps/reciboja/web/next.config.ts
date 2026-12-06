import type { NextConfig } from "next";

// Exportação estática: o build gera só HTML, CSS, JS e as fontes do PDF em `out/`
// (research.md §1, ADR 0009). Sem `ignoreBuildErrors`: erros de tipo falham o build.
const nextConfig: NextConfig = {
  output: "export",
  // `/privacidade/` vira `out/privacidade/index.html` (contracts/publicacao.md, arquivos
  // obrigatórios), como no site.
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  turbopack: {
    // Dependências opcionais do jsPDF que não são instaladas
    // (`ignoredOptionalDependencies`): o import dinâmico delas aponta para um módulo
    // que só falha se for usado (research §2).
    resolveAlias: {
      html2canvas: "./src/lib/modulo-ausente.ts",
      dompurify: "./src/lib/modulo-ausente.ts",
      canvg: "./src/lib/modulo-ausente.ts",
    },
  },
};

export default nextConfig;
