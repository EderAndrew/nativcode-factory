import type { MetadataRoute } from "next";

import { URL_SITE } from "./metadados";

// Exigido na exportação estática.
export const dynamic = "force-static";

/** As três páginas (contracts/ui.md, "SEO"). `lastModified` = data do build. */
export default function sitemap(): MetadataRoute.Sitemap {
  const build = new Date();
  return ["/", "/privacidade/", "/termos/"].map((rota) => ({
    url: `${URL_SITE}${rota}`,
    lastModified: build,
  }));
}
