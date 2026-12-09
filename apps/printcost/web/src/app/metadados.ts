import type { Metadata } from "next";

// Título, descrição e endereço (research §20; NFR-006). A descrição cobre os termos de
// busca da NFR-006 que não estão no título; o restante fica nas páginas de texto.

export const NOME = "PrintCost";
/** Endereço público, sem barra final (contracts/publicacao.md). */
export const URL_SITE = "https://printcost.nativcode.com.br";
export const TITULO = "PrintCost — Calculadora de custo de impressão 3D";
export const DESCRICAO =
  "Calculadora de impressão 3D grátis: some o filamento, o custo de energia de impressora 3D e o desgaste e descubra quanto cobrar por impressão 3D. Sem cadastro.";

/**
 * JSON-LD `WebApplication` da página (research §20). Só constantes do código; `<` vira
 * `<` mesmo assim, para nada conseguir fechar o `<script>`.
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

/** Páginas de texto (FR-021; Clarifications 2026-12-09), na ordem do rodapé. */
export const PAGINAS_DE_TEXTO = [
  { rota: "/como-funciona/", titulo: "Como o cálculo funciona" },
  { rota: "/perguntas-frequentes/", titulo: "Perguntas frequentes" },
  { rota: "/privacidade/", titulo: "Privacidade" },
] as const;

export type RotaDeTexto = (typeof PAGINAS_DE_TEXTO)[number]["rota"];

/**
 * Metadados de uma página de texto: título próprio, descrição, canônica e Open Graph. A
 * imagem vem do layout (`parent`), que o `openGraph` próprio da rota substituiria.
 */
export function metadadosDaRota({
  rota,
  titulo,
  descricao,
  imagens,
}: {
  rota: RotaDeTexto;
  titulo: string;
  descricao: string;
  imagens: NonNullable<Metadata["openGraph"]>["images"];
}): Metadata {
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
