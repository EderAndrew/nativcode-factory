import type { CampoId } from "../../domain/tipos";

// Rótulo, unidade e ajuda de cada campo (contracts/ui.md, "Campos"). Textos provisórios,
// revisados pelo responsável na T051.

export type Definicao = {
  readonly rotulo: string;
  readonly unidade: string;
  /** "R$" vem antes do campo; as demais unidades, depois. */
  readonly antes: boolean;
  readonly ajuda?: string;
  /** Horas e minutos: teclado numérico sem separador decimal. */
  readonly inteiro?: boolean;
  readonly obrigatorio?: boolean;
};

const reais = { unidade: "R$", antes: true } as const;
const depois = (unidade: string) => ({ unidade, antes: false }) as const;

export const DEFINICOES: Readonly<Record<CampoId, Definicao>> = {
  precoRolo: {
    rotulo: "Preço do rolo",
    ...reais,
    ajuda: "Quanto você pagou pelo rolo.",
    obrigatorio: true,
  },
  pesoRolo: {
    rotulo: "Peso líquido do rolo",
    ...depois("g"),
    ajuda: "Só o filamento, sem a bobina vazia. Ex.: 1000.",
    obrigatorio: true,
  },
  consumo: {
    rotulo: "Material consumido",
    ...depois("g"),
    ajuda: "Use o total do fatiador, com suportes, purga e desperdícios.",
    obrigatorio: true,
  },
  horas: { rotulo: "Horas", ...depois("h"), inteiro: true },
  minutos: { rotulo: "Minutos", ...depois("min"), inteiro: true },
  potencia: {
    rotulo: "Potência média",
    ...depois("W"),
    ajuda:
      "O consumo médio durante a impressão, menor que a potência máxima da fonte. Meça com um medidor de tomada ou consulte o fabricante.",
  },
  tarifa: {
    rotulo: "Tarifa de energia",
    ...depois("R$/kWh"),
    ajuda: "Valor do kWh na sua conta de luz, com impostos.",
  },
  valorImpressora: { rotulo: "Valor da impressora", ...reais },
  vidaUtil: {
    rotulo: "Vida útil estimada",
    ...depois("h"),
    ajuda: "Horas de impressão que você espera da impressora.",
  },
  maoDeObra: {
    rotulo: "Mão de obra e acabamento",
    ...reais,
    ajuda: "Total desta peça: seu tempo, lixa, pintura, montagem.",
  },
  embalagem: { rotulo: "Embalagem", ...reais },
  outros: {
    rotulo: "Outros custos",
    ...reais,
    ajuda: "Inclui tarifas fixas por venda, como a da plataforma.",
  },
  margem: {
    rotulo: "Margem de lucro desejada",
    ...depois("%"),
    ajuda: "Parte do preço de venda que fica como lucro. Pode ser 0%.",
  },
  taxas: {
    rotulo: "Taxas comerciais",
    ...depois("%"),
    ajuda:
      "Cartão, comissão de plataforma e outras cobranças percentuais sobre a venda.",
  },
};
