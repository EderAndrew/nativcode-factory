import {
  CAMPOS_CENARIO,
  type CampoCenario,
  type Cenario,
  type CenarioInterpretado,
  type Interpretado,
} from "./tipos";

// Interpretação dos campos numéricos (research §5, contracts/dominio.md "Entrada"). O
// texto digitado nunca é reescrito: estas funções só leem.

interface Regra {
  /** casas decimais permitidas e unidade interna (10^casas por unidade) */
  casas: number;
  maximo: number;
  /** exige valor > 0 (preço de venda) */
  maiorQueZero: boolean;
}

const MILHAR = /^\d{1,3}(\.\d{3})+(,\d*)?$/;
const SIMBOLO = /R\$|\$|%/;
const SO_NUMERO = /^[\d.,]+$/;

function interpretar(texto: string, regra: Regra): Interpretado {
  const t = texto.trim();
  if (t === "") return { tipo: "vazio" };
  const invalido = (
    erro: Extract<Interpretado, { tipo: "invalido" }>["erro"],
  ): Interpretado => ({ tipo: "invalido", erro });

  if (SIMBOLO.test(t)) return invalido("simbolo");
  if (t.startsWith("-")) return invalido("negativo");
  if (MILHAR.test(t) || (t.includes(".") && t.includes(",")))
    return invalido("milhar");
  const separadores = t.length - t.replace(/[.,]/g, "").length;
  if (separadores > 1) return invalido("separador");
  if (!SO_NUMERO.test(t)) return invalido("formato");

  const [inteira = "", fracao] = t.split(/[.,]/);
  if (inteira === "" || fracao === "") return invalido("incompleto");
  const decimais = fracao ?? "";
  if (decimais.length > regra.casas) return invalido("casas");

  const semZeros = inteira.replace(/^0+(?=\d)/, "");
  // Mais de 9 dígitos inteiros já passa de qualquer limite; evita inteiro inseguro.
  if (semZeros.length > 9) return invalido("limite");
  const valor =
    Number(semZeros) * 10 ** regra.casas +
    Number(decimais.padEnd(regra.casas, "0") || "0");
  if (regra.maiorQueZero && valor === 0) return invalido("zero");
  if (valor > regra.maximo) return invalido("limite");
  return { tipo: "valido", valor };
}

/** Valor em reais → centavos; até R$ 1.000.000,00 com 2 casas. */
export function interpretarDinheiro(
  texto: string,
  opcoes: { minimoExclusivo?: 0 } = {},
): Interpretado {
  return interpretar(texto, {
    casas: 2,
    maximo: 100_000_000,
    maiorQueZero: opcoes.minimoExclusivo === 0,
  });
}

/** Percentual de taxa → pontos-base; de 0 a 99,99% com 2 casas. */
export function interpretarTaxa(texto: string): Interpretado {
  return interpretar(texto, { casas: 2, maximo: 9999, maiorQueZero: false });
}

/** Margem desejada → décimos de ponto; de 0 a 99,9% com 1 casa. */
export function interpretarMargem(texto: string): Interpretado {
  return interpretar(texto, { casas: 1, maximo: 999, maiorQueZero: false });
}

const TAXAS: ReadonlySet<CampoCenario> = new Set(["comissao", "impostos"]);

/** Interpreta os sete campos de um cenário (comissão e impostos em %, o resto em R$). */
export function interpretarCenario(cenario: Cenario): CenarioInterpretado {
  const resultado = { marketplace: cenario.marketplace } as CenarioInterpretado;
  for (const campo of CAMPOS_CENARIO) {
    resultado[campo] = TAXAS.has(campo)
      ? interpretarTaxa(cenario[campo])
      : interpretarDinheiro(cenario[campo]);
  }
  return resultado;
}

/** Valor de um campo opcional: vazio vale 0 (FR-021). Só para campos já válidos. */
export function valorOuZero(i: Interpretado): number {
  return i.tipo === "valido" ? i.valor : 0;
}
