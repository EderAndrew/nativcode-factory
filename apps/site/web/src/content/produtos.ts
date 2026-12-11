/**
 * Registro de produtos (data-model.md, "Produto"). É o único lugar a mudar para incluir,
 * publicar ou retirar um produto (FR-008, SC-008).
 */

/** Termos da spec: disponível, não publicado, indisponível, descontinuado. */
export type SituacaoProduto =
  "disponivel" | "nao-publicado" | "indisponivel" | "descontinuado";

/** Conjunto fechado de ícones inline; amplie quando houver outro produto. */
export type IconeProduto =
  "etiqueta-preco" | "recibo" | "orcamento" | "impressora-3d" | "grafico-alta";

export type Produto = {
  /** Único, minúsculas e hífens; chave e `id` do card. */
  id: string;
  nome: string;
  categoria: string;
  /** Uma ou duas frases. */
  descricao: string;
  /** Benefício principal, uma frase. */
  beneficio: string;
  /** `true` mostra o selo "Gratuito" e o preço 0 nos dados estruturados. */
  gratuito: boolean;
  /** `applicationCategory` do Schema.org nos dados estruturados (contracts/seo.md). */
  categoriaAplicacao: string;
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
    // Aprovado na revisão de conteúdo (SC-012, T059).
    beneficio: "Saiba o preço certo de venda sem planilhas nem fórmulas.",
    gratuito: true,
    categoriaAplicacao: "BusinessApplication",
    url: "https://precifica.nativcode.com.br",
    // Publicado e verificado em produção em 2026-12-04 (spec 005, T017 e FR-027).
    situacao: "disponivel",
    identidade: { cor: "#1e3b30", icone: "etiqueta-preco" },
  },
  {
    id: "reciboja",
    nome: "ReciboJá",
    categoria: "Documentos e produtividade",
    descricao:
      "Crie recibos profissionais em PDF gratuitamente, sem cadastro e em poucos segundos.",
    // Aprovado pelo responsável na revisão de conteúdo (spec 006, T069).
    beneficio:
      "Valor por extenso escrito para você, pronto para baixar ou imprimir.",
    gratuito: true,
    categoriaAplicacao: "BusinessApplication",
    url: "https://reciboja.nativcode.com.br",
    // Publicado e verificado em produção em 2026-12-06 (spec 006, T068 e FR-094).
    situacao: "disponivel",
    identidade: { cor: "#4f46e5", icone: "recibo" },
  },
  {
    id: "orcapro",
    nome: "OrçaPro",
    categoria: "Documentos e produtividade",
    // Descrição e benefício da spec 007 (research §26), aprovados pelo responsável
    // (T086).
    descricao:
      "Crie orçamentos profissionais em PDF gratuitamente, sem cadastro, e salve para editar depois.",
    beneficio: "Contas certas e documento pronto para enviar ao cliente.",
    gratuito: true,
    categoriaAplicacao: "BusinessApplication",
    url: "https://orcapro.nativcode.com.br",
    // Publicado e verificado em produção em 2026-12-08 (spec 007, T083 e FR-069).
    situacao: "disponivel",
    identidade: { cor: "#c2410c", icone: "orcamento" },
  },
  {
    id: "printcost",
    nome: "PrintCost",
    categoria: "Impressão 3D",
    // Descrição e benefício propostos na spec 008 (research §23), para aprovação do
    // responsável (T067).
    descricao:
      "Calcule o custo de uma peça impressa em 3D e descubra por quanto vender, de graça e sem cadastro.",
    beneficio:
      "Material, energia, desgaste e taxas na conta, com o lucro à vista.",
    gratuito: true,
    categoriaAplicacao: "BusinessApplication",
    url: "https://printcost.nativcode.com.br",
    // Publicado e verificado em produção em 2026-12-09 (spec 008, T064, T065 e FR-028).
    situacao: "disponivel",
    identidade: { cor: "#0f766e", icone: "impressora-3d" },
  },
  {
    id: "lucromarket",
    nome: "LucroMarket",
    categoria: "Marketplace",
    // Descrição e benefício propostos na spec 009 (research §23), para aprovação do
    // responsável (T068).
    descricao:
      "Descubra quanto sobra de cada venda em marketplace, depois de comissões, frete e impostos, de graça e sem cadastro.",
    beneficio:
      "Lucro, margem e preço de equilíbrio na hora, e o preço certo para a margem que você quer.",
    gratuito: true,
    categoriaAplicacao: "BusinessApplication",
    url: "https://lucromarket.nativcode.com.br",
    // Publicado e verificado em produção em 2026-12-11 (spec 009, T065, T066 e FR-058).
    situacao: "disponivel",
    identidade: { cor: "#2f7a57", icone: "grafico-alta" },
  },
];
