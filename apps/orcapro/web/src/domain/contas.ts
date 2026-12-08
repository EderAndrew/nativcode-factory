import { TOTAL_MAXIMO } from "./numeros";
import type { AjustesValores, Centavos, Milesimos, Resumo } from "./tipos";

// Contas do orçamento (research §6; FR-024, FR-025; E3, E5, E6, E10, E11, E13). Tudo em
// `bigint`; o arredondamento é meio para cima sobre valores não negativos.

/** `dividendo / divisor` arredondado para o inteiro mais próximo, meio para cima. */
function dividirArredondando(dividendo: bigint, divisor: bigint): bigint {
  const quociente = dividendo / divisor;
  const resto = dividendo % divisor;
  return resto * 2n >= divisor ? quociente + 1n : quociente;
}

/** Total do item: quantidade (milésimos) × valor unitário (centavos), em centavos. */
export function totalItem(
  quantidade: Milesimos,
  valorUnitario: Centavos,
): Centavos {
  return dividirArredondando(quantidade * valorUnitario, 1000n);
}

export interface ResultadoResumo {
  readonly resumo: Resumo;
  readonly erro?: "descontoMaiorQueSubtotal" | "totalAcimaDoLimite";
}

/**
 * Subtotal = soma dos totais já arredondados (E5); desconto percentual arredondado
 * sobre o subtotal; total = subtotal − desconto + despesas. Desconto fixo maior que o
 * subtotal é erro (não é reduzido sozinho, E13); o total mostrado nunca é negativo.
 */
export function resumir(
  itens: readonly {
    readonly quantidade: Milesimos;
    readonly valorUnitario: Centavos;
  }[],
  ajustes: AjustesValores,
): ResultadoResumo {
  const subtotal = itens.reduce(
    (soma, i) => soma + totalItem(i.quantidade, i.valorUnitario),
    0n,
  );

  let desconto = 0n;
  let descontoPercentual: bigint | null = null;
  if (ajustes.desconto.tipo === "percentual") {
    descontoPercentual = ajustes.desconto.percentual;
    desconto = dividirArredondando(subtotal * descontoPercentual, 10_000n);
  } else if (ajustes.desconto.tipo === "fixo") {
    desconto = ajustes.desconto.valor;
  }

  const bruto = subtotal - desconto + ajustes.despesas;
  const resumo: Resumo = {
    subtotal,
    desconto,
    descontoPercentual,
    despesas: ajustes.despesas,
    total: bruto < 0n ? 0n : bruto,
  };

  if (desconto > subtotal) return { resumo, erro: "descontoMaiorQueSubtotal" };
  if (resumo.total > TOTAL_MAXIMO)
    return { resumo, erro: "totalAcimaDoLimite" };
  return { resumo };
}
