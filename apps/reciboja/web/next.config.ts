import type { NextConfig } from "next";

// Exportação estática: o build gera só HTML, CSS, JS e as fontes do PDF em `out/`
// (research.md §1, ADR 0009). Sem `ignoreBuildErrors`: erros de tipo falham o build.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
