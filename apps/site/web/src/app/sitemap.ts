import type { MetadataRoute } from "next";

import { site } from "../content/site";

// Exigido na exportação estática (research.md §10).
export const dynamic = "force-static";

/**
 * Só as rotas da landing (contracts/seo.md, "sitemap.xml"): cada produto publica o seu
 * (data-model.md, `entradasSitemap`). `lastModified` = data do build.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const build = new Date();
  return ["/", "/privacidade/"].map((rota) => ({
    url: `${site.url}${rota}`,
    lastModified: build,
  }));
}
