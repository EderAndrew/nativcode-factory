import type { NextConfig } from "next";

// Exportação estática: o build gera só HTML, CSS e JS em `out/` (research.md §1).
// Sem `ignoreBuildErrors`: erros de tipo falham o build (research.md §2).
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
