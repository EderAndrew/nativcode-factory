import type { MetadataRoute } from "next";

import { PAGINAS_DE_TEXTO, URL_SITE } from "./metadados";

// Exigido na exportação estática.
export const dynamic = "force-static";

/** A calculadora e as páginas de texto (FR-021). `lastModified` = data do build. */
export default function sitemap(): MetadataRoute.Sitemap {
  const agora = new Date();
  return [
    { url: `${URL_SITE}/`, lastModified: agora },
    ...PAGINAS_DE_TEXTO.map(({ rota }) => ({
      url: `${URL_SITE}${rota}`,
      lastModified: agora,
    })),
  ];
}
