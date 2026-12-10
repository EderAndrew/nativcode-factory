import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

/**
 * axe-core sem violações WCAG 2.0/2.1/2.2 A e AA, inclusive `target-size` (WCAG 2.2).
 * Configuração única, usada por todos os E2E de acessibilidade do LucroMarket.
 */
export async function verificarAcessibilidade(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations).toEqual([]);
}

/** Rótulos visíveis dos campos do modo "Quanto eu lucro" (contracts/ui.md, "Campos"). */
export const ROTULOS_LUCRO = {
  precoVenda: "Preço de venda",
  comissao: "Comissão",
  tarifaFixa: "Tarifa fixa",
  impostos: "Impostos",
  custoProduto: "Custo do produto",
  frete: "Frete pago por você",
  embalagem: "Embalagem",
  publicidade: "Publicidade",
  outros: "Outros custos",
} as const;

export type ValoresLucro = Partial<Record<keyof typeof ROTULOS_LUCRO, string>>;

export function campo(page: Page, rotulo: string): Locator {
  return page.getByLabel(rotulo, { exact: true });
}

/** Preenche os nove campos do modo "Quanto eu lucro"; os não citados ficam vazios. */
export async function preencherLucro(
  page: Page,
  valores: ValoresLucro,
): Promise<void> {
  for (const [chave, rotulo] of Object.entries(ROTULOS_LUCRO)) {
    await campo(page, rotulo).fill(valores[chave as keyof ValoresLucro] ?? "");
  }
}

/** A área "Resultado da venda" (`<section aria-labelledby>`). */
export function areaResultado(page: Page): Locator {
  return page.getByRole("region", { name: "Resultado da venda" });
}
