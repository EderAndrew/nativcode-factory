import type { MetadataRoute } from "next";

import { URL_SITE } from "./metadados";

// Exigido na exportação estática.
export const dynamic = "force-static";

/** Página única (plan.md). `lastModified` = data do build. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${URL_SITE}/`, lastModified: new Date() }];
}
