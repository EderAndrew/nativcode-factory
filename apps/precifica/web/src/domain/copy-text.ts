import { formatMoney, formatPercent } from "./format";
import type { PricingResult } from "./types";

/**
 * Texto de "Copiar resultado" (contracts/copy-text.md; data-model.md `CopyText`): cinco
 * linhas, formatadas como na tela, montadas dos valores calculados e nunca do HTML.
 * Só existe para o estado `ok`; `margem` é a margem desejada, em centésimos de ponto
 * percentual.
 */
export function buildCopyText(
  result: Extract<PricingResult, { estado: "ok" }>,
  margem: bigint,
): string {
  return [
    `Preço sugerido: ${formatMoney(result.preco)}`,
    `Custo total: ${formatMoney(result.custoTotal)}`,
    `Taxas estimadas: ${formatMoney(result.taxas)}`,
    `Lucro estimado: ${formatMoney(result.lucro)}`,
    `Margem desejada: ${formatPercent(margem)}`,
  ].join("\n");
}
