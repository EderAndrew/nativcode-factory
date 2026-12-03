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

/**
 * Texto da área de resultado que chega à tecnologia assistiva (sem os elementos
 * `aria-hidden`, como o selo e o traço decorativo), com espaços normalizados.
 */
export async function lerResultado(page: Page): Promise<string> {
  const texto = await resultado(page).evaluate((el) => {
    // `innerText` só separa os blocos num elemento renderizado: o clone entra na página,
    // fora da tela, e sai logo depois da leitura.
    const copia = el.cloneNode(true) as HTMLElement;
    copia
      .querySelectorAll('[aria-hidden="true"]')
      .forEach((oculto) => oculto.remove());
    copia.removeAttribute("aria-labelledby");
    copia.style.position = "absolute";
    copia.style.left = "-10000px";
    document.body.append(copia);
    const texto = copia.innerText;
    copia.remove();
    return texto;
  });
  return texto.replace(/\s+/g, " ").trim();
}

/** axe-core sem violações WCAG 2.0/2.1/2.2 A e AA (SC-016). */
export async function verificarAcessibilidade(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations).toEqual([]);
}
