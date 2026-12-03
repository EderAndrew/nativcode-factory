import type { MetadataRoute } from "next";

import { site } from "../content/site";

// Exigido na exportação estática (research.md §10).
export const dynamic = "force-static";

/** contracts/seo.md, "robots.txt". */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
