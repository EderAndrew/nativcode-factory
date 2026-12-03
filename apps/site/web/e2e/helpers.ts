import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Abre a rota (padrão `/`) e espera o carregamento completo. */
export async function abrir(page: Page, rota = "/"): Promise<void> {
  await page.goto(rota, { waitUntil: "load" });
}

/** Emula o tema do sistema antes de abrir a página (`null` volta ao padrão). */
export async function emularTema(
  page: Page,
  tema: "light" | "dark" | null,
): Promise<void> {
  await page.emulateMedia({ colorScheme: tema });
}

/** Quantos pixels a página rola na horizontal (0 = sem rolagem horizontal, WCAG 1.4.10). */
export async function rolagemHorizontal(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
}

/**
 * Aplica texto a 200% como o ajuste de tamanho de fonte do navegador: dobra o tamanho da
 * raiz, de que dependem os `rem` (WCAG 1.4.4).
 */
export async function textoA200(page: Page): Promise<void> {
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
}

/** axe-core sem violações WCAG 2.0/2.1/2.2 A e AA. */
export async function verificarAcessibilidade(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations).toEqual([]);
}
