import type { Metadata } from "next";

import { site } from "../content/site";

/** Título da página inicial (contracts/seo.md). */
export const TITULO = `${site.nome} — ${site.slogan}`;

/**
 * Metadados próprios de uma rota: título, descrição, canônica e `og:url`. O Next substitui
 * `openGraph` inteiro quando a rota o define, então os campos do site são repetidos aqui.
 */
export function metadadosDaRota({
  rota,
  titulo,
  tituloCompleto,
  descricao,
}: {
  rota: "/" | "/privacidade/";
  /** Título curto, completado pelo modelo do layout ("… — NativCode"). */
  titulo?: string;
  /** Título já completo, para Open Graph. */
  tituloCompleto: string;
  descricao: string;
}): Metadata {
  return {
    ...(titulo !== undefined ? { title: titulo } : {}),
    description: descricao,
    alternates: { canonical: rota },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: site.nome,
      url: rota,
      title: tituloCompleto,
      description: descricao,
    },
  };
}
