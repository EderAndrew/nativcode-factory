import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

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
