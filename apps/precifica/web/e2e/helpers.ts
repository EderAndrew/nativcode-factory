import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

/** `id` de cada campo (contracts/ui.md, "Campos"). */
export const CAMPOS = {
  materiaPrima: "materia-prima",
  embalagem: "embalagem",
  maoDeObra: "mao-de-obra",
  outrosCustos: "outros-custos",
  margem: "margem",
  taxas: "taxas",
} as const;

export type Campo = keyof typeof CAMPOS;

export function campo(page: Page, nome: Campo): Locator {
  return page.locator(`#${CAMPOS[nome]}`);
}

/** Preenche os campos informados, na ordem da página. */
export async function preencher(
  page: Page,
  valores: Partial<Record<Campo, string>>,
): Promise<void> {
  for (const nome of Object.keys(CAMPOS) as Campo[]) {
    const valor = valores[nome];
    if (valor !== undefined) await campo(page, nome).fill(valor);
  }
}

/** Área de resultado: `<section>` nomeada pelo título "Resultado". */
export function resultado(page: Page): Locator {
  return page.getByRole("region", { name: "Resultado" });
}

/** Texto visível da área de resultado, com espaços normalizados. */
export async function lerResultado(page: Page): Promise<string> {
  const texto = await resultado(page).innerText();
  return texto.replace(/\s+/g, " ").trim();
}

/** axe-core sem violações WCAG 2.0/2.1/2.2 A e AA (SC-016). */
export async function verificarAcessibilidade(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations).toEqual([]);
}
