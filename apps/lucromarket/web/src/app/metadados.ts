import type { Metadata } from "next";

import {
  PERGUNTAS_FREQUENTES,
  PRIVACIDADE,
  TERMOS,
  type PaginaTexto,
} from "../content/paginas";

// Título, descrição e endereço (research §21; NFR-011). A descrição cobre os termos de
// busca de research §21 que não estão no título.

export const NOME = "LucroMarket";
/** Endereço público, sem barra final (contracts/publicacao.md). */
export const URL_SITE = "https://lucromarket.nativcode.com.br";
export const TITULO = "LucroMarket — Calculadora de lucro para marketplace";
export const DESCRICAO =
  "Grátis e sem cadastro: a calculadora de lucro mostra quanto sobra de cada venda no Mercado Livre, na Shopee e em outros marketplaces, depois das taxas, com margem e preço de equilíbrio.";

/** Páginas de texto, na ordem do rodapé (contracts/ui.md, "Páginas"). */
export const PAGINAS_DE_TEXTO: readonly PaginaTexto[] = [
  PERGUNTAS_FREQUENTES,
  PRIVACIDADE,
  TERMOS,
];

/**
 * JSON-LD `WebApplication` da calculadora (research §21). Só constantes do código; `<`
 * vira `<` mesmo assim, para nada conseguir fechar o `<script>`.
 */
export const JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: NOME,
  url: `${URL_SITE}/`,
  description: DESCRICAO,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Qualquer navegador",
  inLanguage: "pt-BR",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: 0, priceCurrency: "BRL" },
  creator: {
    "@type": "Organization",
    name: "NativCode",
    url: "https://nativcode.com.br",
  },
}).replace(/</g, "\\u003c");

/**
 * Metadados de uma página de texto: título próprio, descrição, canônica e Open Graph. A
 * imagem vem do layout (`parent`), que o `openGraph` próprio da rota substituiria.
 */
export function metadadosDaPagina(
  { rota, titulo, descricao }: PaginaTexto,
  imagens: NonNullable<Metadata["openGraph"]>["images"],
): Metadata {
  const completo = `${titulo} — ${NOME}`;
  return {
    title: completo,
    description: descricao,
    alternates: { canonical: rota },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: NOME,
      url: rota,
      title: completo,
      description: descricao,
      images: imagens,
    },
  };
}
