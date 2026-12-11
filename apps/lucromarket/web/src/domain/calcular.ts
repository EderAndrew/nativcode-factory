import {
  interpretarCenario,
  interpretarDinheiro,
  interpretarMargem,
  valorOuZero,
} from "./entrada";
import { dividirMeioLongeDoZero, dividirTeto, linha } from "./inteiros";
import {
  CAMPOS_CENARIO,
  type CenarioInterpretado,
  type Despesas,
  type Equilibrio,
  type EstadoPagina,
  type Interpretado,
  type ResultadoLucro,
  type ResultadoPreco,
  type Simulacao,
} from "./tipos";

// Cálculo (contracts/dominio.md, regras 1–6; research §3 e §4).

/** Maior preço exibível: R$ 1.000.000,00 (research §5). */
export const LIMITE_PRECO = 100_000_000;

function custosFixos(d: Despesas): number {
  return (
    d.produto + d.tarifaFixa + d.frete + d.embalagem + d.publicidade + d.outros
  );
}

function lucroEm(preco: number, d: Despesas, fixos: number): number {
  return preco - fixos - linha(preco, d.comissao) - linha(preco, d.impostos);
}

/**
 * Menor preço a partir do qual `condicao` vale para todo preço maior (RN-006, RN-007).
 * `folga` é 10.000 menos os percentuais (e a margem), em pontos-base; `fixos` > 0. A cota
 * de research §4 garante a condição em `alto` e acima, e a falha abaixo de
 * `(fixos − 1) × 10.000 ÷ folga`; antes de procurar, uma cota inferior acima do limite
 * encerra (o que também mantém `preço × pontos-base` abaixo de 2⁵³).
 */
function menorPrecoAPartirDoQual(
  fixos: number,
  folga: number,
  condicao: (preco: number) => boolean,
): number | "acima-do-limite" {
  if ((fixos - 1) * 10000 > LIMITE_PRECO * folga) return "acima-do-limite";
  let preco = dividirTeto((fixos + 1) * 10000, folga);
  while (preco > 1 && condicao(preco - 1)) preco -= 1;
  return preco > LIMITE_PRECO ? "acima-do-limite" : preco;
}

/** Preço de equilíbrio (RN-006). */
export function equilibrio(d: Despesas): Equilibrio {
  const percentuais = d.comissao + d.impostos;
  if (percentuais >= 10000) return { tipo: "impossivel" };
  const fixos = custosFixos(d);
  if (fixos === 0) return { tipo: "custos-zerados" };
  const preco = menorPrecoAPartirDoQual(
    fixos,
    10000 - percentuais,
    (p) => lucroEm(p, d, fixos) >= 0,
  );
  return preco === "acima-do-limite"
    ? { tipo: "acima-do-limite" }
    : { tipo: "preco", centavos: preco };
}

/** Lucro de uma venda (RN-001 a RN-005, RN-013, RN-014). `preco` > 0, em centavos. */
export function calcularLucro(preco: number, d: Despesas): ResultadoLucro {
  if (!Number.isSafeInteger(preco) || preco <= 0) {
    throw new RangeError(`Preço deve ser um inteiro positivo: ${preco}`);
  }
  const linhaComissao = linha(preco, d.comissao);
  const linhaImpostos = linha(preco, d.impostos);
  const custosOperacionais =
    d.produto + d.frete + d.embalagem + d.publicidade + d.outros;
  const taxasPlataforma = linhaComissao + d.tarifaFixa;
  const totalDespesas = custosOperacionais + taxasPlataforma + linhaImpostos;
  const lucro = preco - totalDespesas;
  return {
    preco,
    linhaComissao,
    linhaImpostos,
    custosOperacionais,
    taxasPlataforma,
    impostos: linhaImpostos,
    totalDespesas,
    lucro,
    estado: lucro > 0 ? "lucro" : lucro === 0 ? "equilibrio" : "prejuizo",
    margemDecimos: dividirMeioLongeDoZero(lucro * 1000, preco),
    equilibrio: equilibrio(d),
    itens: { ...d },
  };
}

/** Preço sugerido para a margem desejada, em décimos de ponto (RN-007). */
export function calcularPreco(
  d: Despesas,
  margemDecimos: number,
): ResultadoPreco {
  const folga = 10000 - d.comissao - d.impostos - 10 * margemDecimos;
  if (folga <= 0) return { tipo: "sem-preco", motivo: "percentuais-100" };
  const fixos = custosFixos(d);
  if (fixos === 0) return { tipo: "sem-preco", motivo: "custos-zerados" };
  const preco = menorPrecoAPartirDoQual(
    fixos,
    folga,
    (p) => 1000 * lucroEm(p, d, fixos) >= margemDecimos * p,
  );
  if (preco === "acima-do-limite") {
    return { tipo: "sem-preco", motivo: "acima-do-limite" };
  }
  return { tipo: "ok", preco, resultado: calcularLucro(preco, d) };
}

/** Despesas de um cenário já válido, com o custo do produto (opcionais vazios = 0). */
export function despesasDoCenario(
  cenario: CenarioInterpretado,
  custoProduto: number,
): Despesas {
  return {
    produto: custoProduto,
    tarifaFixa: valorOuZero(cenario.tarifaFixa),
    frete: valorOuZero(cenario.frete),
    embalagem: valorOuZero(cenario.embalagem),
    publicidade: valorOuZero(cenario.publicidade),
    outros: valorOuZero(cenario.outros),
    comissao: valorOuZero(cenario.comissao),
    impostos: valorOuZero(cenario.impostos),
  };
}

export function algumInvalido(...valores: Interpretado[]): boolean {
  return valores.some((v) => v.tipo === "invalido");
}

export function camposDoCenario(c: CenarioInterpretado): Interpretado[] {
  return CAMPOS_CENARIO.map((campo) => c[campo]);
}

/**
 * Modo "Quanto eu lucro": só os campos exibidos nesse modo contam; um campo inválido de
 * outro modo (a margem) não bloqueia o resultado (research §6).
 */
export function simularLucro(estado: EstadoPagina): Simulacao<ResultadoLucro> {
  const preco = interpretarDinheiro(estado.precoVenda, { minimoExclusivo: 0 });
  const custo = interpretarDinheiro(estado.custoProduto);
  const cenario = interpretarCenario(estado.cenarios[0]);
  if (algumInvalido(preco, custo, ...camposDoCenario(cenario))) {
    return { tipo: "invalido" };
  }
  if (preco.tipo !== "valido" || custo.tipo !== "valido") {
    return { tipo: "faltam" };
  }
  return {
    tipo: "ok",
    resultado: calcularLucro(
      preco.valor,
      despesasDoCenario(cenario, custo.valor),
    ),
  };
}

/** Modo "Que preço cobrar": custo, margem e o Cenário 1; o preço digitado não conta. */
export function simularPreco(estado: EstadoPagina): Simulacao<ResultadoPreco> {
  const custo = interpretarDinheiro(estado.custoProduto);
  const margem = interpretarMargem(estado.margem);
  const cenario = interpretarCenario(estado.cenarios[0]);
  if (algumInvalido(custo, margem, ...camposDoCenario(cenario))) {
    return { tipo: "invalido" };
  }
  if (custo.tipo !== "valido" || margem.tipo !== "valido") {
    return { tipo: "faltam" };
  }
  return {
    tipo: "ok",
    resultado: calcularPreco(
      despesasDoCenario(cenario, custo.valor),
      margem.valor,
    ),
  };
}
