import type { NextConfig } from "next";

// Exportação estática: o build gera só HTML, CSS, JS e a fonte em `out/` (research §1,
// ADR 0013). Sem `ignoreBuildErrors`: erros de tipo falham o build.
const nextConfig: NextConfig = {
  output: "export",
  // Mesma convenção do OrçaPro e do PrintCost: rotas viram `pasta/index.html`
  // (contracts/publicacao.md).
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
