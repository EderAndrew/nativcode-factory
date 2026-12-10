import type { CampoCenario, IdCampo, IndiceCenario } from "../../domain/tipos";

// Definição de cada campo numérico (contracts/ui.md, "Campos"): rótulo, unidade dentro
// do campo, obrigatoriedade e ajuda curta sempre visível (FR-047).

export type TipoCampo = "dinheiro" | "taxa" | "margem";

export type CampoNumericoId = Exclude<IdCampo, `marketplace-${IndiceCenario}`>;

export interface DefinicaoCampo {
  rotulo: string;
  tipo: TipoCampo;
  /** Mensagem de obrigatório vazio; sem ela, o campo é opcional (vazio vale zero). */
  obrigatorio?: string;
  ajuda?: string;
  /** O preço de venda precisa ser maior que zero. */
  maiorQueZero?: boolean;
}

const COMUNS = {
  precoVenda: {
    rotulo: "Preço de venda",
    tipo: "dinheiro",
    obrigatorio: "Informe o preço de venda.",
    ajuda: "Quanto o cliente paga pelo produto.",
    maiorQueZero: true,
  },
  custoProduto: {
    rotulo: "Custo do produto",
    tipo: "dinheiro",
    obrigatorio: "Informe o custo do produto.",
    ajuda: "Quanto você pagou ou gastou para produzir uma unidade.",
  },
  margem: {
    rotulo: "Margem desejada",
    tipo: "margem",
    obrigatorio: "Informe a margem desejada.",
    ajuda: "Quanto do preço de venda você quer que sobre como lucro.",
  },
} as const satisfies Record<string, DefinicaoCampo>;

export const DEFINICOES_CENARIO = {
  comissao: {
    rotulo: "Comissão",
    tipo: "taxa",
    ajuda: "Percentual que o marketplace fica de cada venda.",
  },
  tarifaFixa: {
    rotulo: "Tarifa fixa",
    tipo: "dinheiro",
    ajuda: "Valor fixo cobrado por venda, se houver.",
  },
  impostos: {
    rotulo: "Impostos",
    tipo: "taxa",
    ajuda: "Percentual de impostos sobre a venda, conforme seu regime.",
  },
  frete: {
    rotulo: "Frete pago por você",
    tipo: "dinheiro",
    ajuda: "Parte do frete que sai do seu bolso.",
  },
  embalagem: { rotulo: "Embalagem", tipo: "dinheiro" },
  publicidade: {
    rotulo: "Publicidade",
    tipo: "dinheiro",
    ajuda: "Quanto você gasta em anúncios, por unidade vendida.",
  },
  outros: { rotulo: "Outros custos", tipo: "dinheiro" },
} as const satisfies Record<CampoCenario, DefinicaoCampo>;

/** `id` do campo de um cenário: "comissao-0" é a Comissão do Cenário 1. */
export function idCenario<C extends CampoCenario | "marketplace">(
  campo: C,
  indice: IndiceCenario,
): `${C}-${IndiceCenario}` {
  return `${campo}-${indice}`;
}

export function definicao(id: CampoNumericoId): DefinicaoCampo {
  if (id === "precoVenda" || id === "custoProduto" || id === "margem") {
    return COMUNS[id];
  }
  const campo = id.slice(0, id.lastIndexOf("-")) as CampoCenario;
  return DEFINICOES_CENARIO[campo];
}
