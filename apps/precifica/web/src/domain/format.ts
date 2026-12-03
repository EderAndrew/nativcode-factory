/**
 * Formatação brasileira sem `Intl` e sem ponto flutuante (contracts/domain.md,
 * "Garantias"): o texto não varia entre navegadores e Node.
 */

function agruparMilhares(inteiro: bigint): string {
  return inteiro.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Parte inteira e 2 casas de um valor em centésimos, com vírgula decimal. */
function duasCasas(centesimos: bigint): string {
  const inteiro = centesimos / 100n;
  const casas = (centesimos % 100n).toString().padStart(2, "0");
  return `${agruparMilhares(inteiro)},${casas}`;
}

/** Centavos → "R$ 1.234,56" (espaço comum depois de R$). Valores ≥ 0. */
export function formatMoney(centavos: bigint): string {
  return `R$ ${duasCasas(centavos)}`;
}

/** Centésimos de ponto percentual → "30,02%". Valores ≥ 0. */
export function formatPercent(centesimos: bigint): string {
  return `${duasCasas(centesimos)}%`;
}
