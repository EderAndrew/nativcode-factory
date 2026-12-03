/**
 * Registro de produtos (data-model.md, "Produto"). É o único lugar a mudar para incluir,
 * publicar ou retirar um produto (FR-008, SC-008).
 */

/** Termos da spec: disponível, não publicado, indisponível, descontinuado. */
export type SituacaoProduto =
  | "disponivel"
  | "nao-publicado"
  | "indisponivel"
  | "descontinuado";

/** Conjunto fechado de ícones inline; amplie quando houver outro produto. */
export type IconeProduto = "etiqueta-preco";

export type Produto = {
  /** Único, minúsculas e hífens; chave e `id` do card. */
  id: string;
  nome: string;
  categoria: string;
  /** Uma ou duas frases. */
  descricao: string;
  /** Benefício principal, uma frase. */
  beneficio: string;
  /** `true` mostra o selo "Gratuito". */
  gratuito: boolean;
  /** HTTPS obrigatório; só usado quando `situacao` é `disponivel`. */
  url: `https://${string}`;
  /** Só `disponivel` aparece na página (FR-006). */
  situacao: SituacaoProduto;
  /** Cor hexadecimal do produto; aparece só no ícone e na vitrine (FR-001). */
  identidade: { cor: string; icone: IconeProduto };
};

export const produtos: readonly Produto[] = [
  {
    id: "precifica",
    nome: "Precifica",
    categoria: "Ferramenta de precificação",
    descricao:
      "Calcule o preço de venda dos seus produtos considerando custos, taxas e margem de lucro. Simples, rápido e gratuito.",
    // (proposta) aprovar na revisão de conteúdo (SC-012, T059).
    beneficio: "Saiba o preço certo de venda sem planilhas nem fórmulas.",
    gratuito: true,
    url: "https://precifica.nativcode.com.br",
    // Passa a "disponivel" quando o Precifica for publicado e verificado.
    situacao: "nao-publicado",
    identidade: { cor: "#1e3b30", icone: "etiqueta-preco" },
  },
];
