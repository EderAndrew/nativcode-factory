import type { NextConfig } from "next";

// Exportação estática: o build gera só HTML, CSS e JS em `out/` (research.md §2).
// `trailingSlash`: `/privacidade/` vira `out/privacidade/index.html`.
// Sem `ignoreBuildErrors`: erros de tipo falham o build.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  reactStrictMode: true,
  trailingSlash: true,
};

export default nextConfig;
