import type { Metadata } from "next";

// Textos de contracts/ui.md, "SEO" (FR-090).

export const NOME = "ReciboJá";
/** Endereço público, sem barra final (contracts/publicacao.md). */
export const URL_SITE = "https://reciboja.nativcode.com.br";
export const TITULO = "ReciboJá — Gerador de recibo de pagamento grátis em PDF";
export const DESCRICAO =
  "Crie recibos de pagamento profissionais em PDF, grátis e sem cadastro. Ideal para autônomos e MEI. Os dados ficam só no seu dispositivo.";

type Rota = "/" | "/privacidade/" | "/termos/";

/**
 * Metadados próprios de uma rota: título, descrição, canônica e Open Graph. O Next
 * substitui `openGraph` inteiro quando a rota o define, então os campos comuns são
 * repetidos aqui, e a imagem de `opengraph-image.png` (que só o layout recebe) entra por
 * `imagens`, herdada do `parent` em `generateMetadata`.
 */
export function metadadosDaRota({
  rota,
  titulo,
  descricao,
  imagens,
}: {
  rota: Rota;
  /** Título curto; o modelo do layout completa com " — ReciboJá". Ausente na inicial. */
  titulo?: string;
  descricao: string;
  imagens: NonNullable<Metadata["openGraph"]>["images"];
}): Metadata {
  return {
    ...(titulo !== undefined ? { title: titulo } : {}),
    description: descricao,
    alternates: { canonical: rota },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: NOME,
      url: rota,
      title: titulo !== undefined ? `${titulo} — ${NOME}` : TITULO,
      description: descricao,
      images: imagens,
    },
  };
}

/**
 * JSON-LD `WebApplication` da página inicial (contracts/ui.md, "SEO"). Só constantes do
 * código; `<` vira `<` mesmo assim, para nada conseguir fechar o `<script>`.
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
