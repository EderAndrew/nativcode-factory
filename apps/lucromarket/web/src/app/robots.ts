import type { MetadataRoute } from "next";

import { URL_SITE } from "./metadados";

// Exigido na exportação estática.
export const dynamic = "force-static";

/** research §21: permite tudo e aponta o sitemap. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${URL_SITE}/sitemap.xml`,
  };
}
