// Tipos do domínio (data-model.md). Unidades internas: centavos (inteiro), pontos-base
// para percentuais de taxa (16,5% = 1650) e décimos de ponto para margem (25,0% = 250).

export type Modo = "lucro" | "preco" | "comparar";

export type Marketplace =
  | ""
  | "mercado-livre"
  | "shopee"
  | "amazon"
  | "magalu"
  | "tiktok-shop"
  | "outro";

/** Rótulos do seletor; `""` é "Não informado" (FR-010, FR-011: só um rótulo, sem taxas). */
export const ROTULOS_MARKETPLACE: Record<Marketplace, string> = {
  "": "Não informado",
  "mercado-livre": "Mercado Livre",
  shopee: "Shopee",
  amazon: "Amazon",
  magalu: "Magalu",
  "tiktok-shop": "TikTok Shop",
  outro: "Outro",
};

/** Campos de cada cenário: o 0 é a simulação de "lucro" e "preco" e o Cenário 1. */
export interface Cenario {
  marketplace: Marketplace;
  comissao: string;
  tarifaFixa: string;
  impostos: string;
  frete: string;
  embalagem: string;
  publicidade: string;
  outros: string;
}

export type CampoCenario = Exclude<keyof Cenario, "marketplace">;

export const CAMPOS_CENARIO: readonly CampoCenario[] = [
  "comissao",
  "tarifaFixa",
  "impostos",
  "frete",
  "embalagem",
  "publicidade",
  "outros",
];

export type IndiceCenario = 0 | 1 | 2;

export type IdCampo =
  | "precoVenda"
  | "custoProduto"
  | "margem"
  | `${CampoCenario | "marketplace"}-${IndiceCenario}`;

export interface EstadoPagina {
  modo: Modo;
  exemplo: boolean;
  precoVenda: string;
  custoProduto: string;
  cenarios: [Cenario, Cenario, Cenario];
  terceiroAtivo: boolean;
  margem: string;
  tocados: ReadonlySet<IdCampo>;
  sinalEnviado: boolean;
}

export type CodigoErro =
  | "simbolo"
  | "negativo"
  | "milhar"
  | "separador"
  | "formato"
  | "incompleto"
  | "casas"
  | "zero"
  | "limite";

export type Interpretado =
  | { tipo: "vazio" }
  | { tipo: "valido"; valor: number }
  | { tipo: "invalido"; erro: CodigoErro };

export type CenarioInterpretado = { marketplace: Marketplace } & Record<
  CampoCenario,
  Interpretado
>;

/** Valores já interpretados de uma simulação (opcionais vazios = 0). */
export interface Despesas {
  /** centavos */
  produto: number;
  tarifaFixa: number;
  frete: number;
  embalagem: number;
  publicidade: number;
  outros: number;
  /** pontos-base */
  comissao: number;
  impostos: number;
}

export type Equilibrio =
  | { tipo: "preco"; centavos: number }
  | { tipo: "custos-zerados" }
  | { tipo: "impossivel" }
  | { tipo: "acima-do-limite" };

export type EstadoResultado = "lucro" | "equilibrio" | "prejuizo";

export interface ResultadoLucro {
  preco: number;
  linhaComissao: number;
  linhaImpostos: number;
  /** produto + frete + embalagem + publicidade + outros */
  custosOperacionais: number;
  /** linhaComissao + tarifa fixa */
  taxasPlataforma: number;
  /** = linhaImpostos */
  impostos: number;
  totalDespesas: number;
  lucro: number;
  estado: EstadoResultado;
  margemDecimos: number;
  equilibrio: Equilibrio;
  /** Valores de cada campo, para a lista expansível e o resumo. */
  itens: Despesas;
}

export type MotivoSemPreco =
  "percentuais-100" | "custos-zerados" | "acima-do-limite";

export type ResultadoPreco =
  | { tipo: "ok"; preco: number; resultado: ResultadoLucro }
  | { tipo: "sem-preco"; motivo: MotivoSemPreco };

export type ResultadoCenario =
  | {
      numero: number;
      marketplace: Marketplace;
      tipo: "ok";
      resultado: ResultadoLucro;
      /** taxasPlataforma + impostos */
      totalTaxas: number;
    }
  | {
      numero: number;
      marketplace: Marketplace;
      tipo: "incompleto" | "invalido";
    };

export type Classificacao =
  | { tipo: "maior-lucro"; numeros: number[] }
  | { tipo: "empate"; numeros: number[] }
  | { tipo: "menor-prejuizo"; numeros: number[] }
  | { tipo: "empate-prejuizo"; numeros: number[] }
  /** algum cenário com campo inválido: os números a corrigir */
  | { tipo: "pendente"; numeros: number[] }
  /** preço de venda ou custo do produto vazio ou inválido */
  | { tipo: "comuns"; estado: "vazio" | "invalido" };

export interface Comparacao {
  cenarios: ResultadoCenario[];
  classificacao: Classificacao;
}

/** Situação da área de resultado de um modo (data-model.md, última tabela). */
export type Simulacao<T> =
  { tipo: "faltam" } | { tipo: "invalido" } | { tipo: "ok"; resultado: T };
