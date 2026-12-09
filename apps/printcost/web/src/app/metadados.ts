// Título, descrição e endereço (research §20; NFR-006). A descrição cobre os termos de
// busca da NFR-006 que não estão no título; o restante fica no conteúdo explicativo.

export const NOME = "PrintCost";
/** Endereço público, sem barra final (contracts/publicacao.md). */
export const URL_SITE = "https://printcost.nativcode.com.br";
export const TITULO = "PrintCost — Calculadora de custo de impressão 3D";
export const DESCRICAO =
  "Calculadora de impressão 3D grátis: some filamento, custo de energia de impressora 3D e desgaste e descubra quanto cobrar por impressão 3D. Sem cadastro.";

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
