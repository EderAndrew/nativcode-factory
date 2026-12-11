import { expect, test, type Page } from "@playwright/test";

import { abrir, verificarAcessibilidade } from "./helpers";

// Carrossel de produtos (spec 003 `contracts/ui.md`, "Produtos", emendado pela spec 008;
// guia `carousel`): 3 cards por vez no computador, 1 no celular, navegação finita.

const ehCelular = () => test.info().project.name === "celular";

const TODOS = ["precifica", "reciboja", "orcapro", "printcost", "lucromarket"];

/**
 * Ids dos cards inteiros dentro da faixa (na horizontal). Não usa `toBeInViewport`:
 * clicar num marcador abaixo da faixa pode rolar a página na vertical.
 */
function inteirosNaFaixa(page: Page): Promise<string[]> {
  return page.evaluate((ids) => {
    const faixa = document.querySelector(
      'section#produtos [role="group"][aria-label="Produtos"]',
    );
    if (!faixa) return [];
    const f = faixa.getBoundingClientRect();
    return ids.filter((id) => {
      const card = document.querySelector(`section#produtos article#${id}`);
      if (!card) return false;
      const c = card.getBoundingClientRect();
      return c.left >= f.left - 1 && c.right <= f.right + 1;
    });
  }, TODOS);
}

async function esperarVisiveis(page: Page, ids: string[]): Promise<void> {
  await expect.poll(() => inteirosNaFaixa(page)).toEqual(ids);
}

test.beforeEach(async ({ page }) => {
  await abrir(page);
  await page
    .locator('section#produtos [role="group"][aria-label="Produtos"]')
    .scrollIntoViewIfNeeded();
});

test("computador: três cards por vez e o próximo botão leva ao fim (LucroMarket)", async ({
  page,
}) => {
  test.skip(ehCelular(), "três por vez só a partir do computador");
  const secao = page.locator("section#produtos");
  const anterior = secao.getByRole("button", { name: "Produtos anteriores" });
  const proximo = secao.getByRole("button", { name: "Próximos produtos" });

  await esperarVisiveis(page, ["precifica", "reciboja", "orcapro"]);
  await expect(anterior).toBeDisabled();
  await expect(
    secao.getByRole("button", { name: /^Página \d de \d$/ }),
  ).toHaveCount(2);

  await proximo.focus();
  await page.keyboard.press("Enter");

  await esperarVisiveis(page, ["orcapro", "printcost", "lucromarket"]);
  await expect(secao.getByRole("status")).toHaveText("Produtos 3 a 5 de 5");
  await expect(proximo).toBeDisabled();
  // O botão com foco foi desativado: o foco passa para o outro.
  await expect(anterior).toBeFocused();
  await expect(
    secao.getByRole("button", { name: "Página 2 de 2" }),
  ).toHaveAttribute("aria-current", "true");

  await page.keyboard.press("Enter");
  await esperarVisiveis(page, ["precifica", "reciboja", "orcapro"]);
  await expect(secao.getByRole("status")).toHaveText("Produtos 1 a 3 de 5");
  await expect(proximo).toBeFocused();
  await verificarAcessibilidade(page);
});

test("celular: um card por vez e os marcadores levam a cada produto", async ({
  page,
}) => {
  test.skip(!ehCelular(), "um por vez só no celular");
  const secao = page.locator("section#produtos");

  await esperarVisiveis(page, ["precifica"]);
  await expect(
    secao.getByRole("button", { name: /^Página \d de 5$/ }),
  ).toHaveCount(5);

  await secao.getByRole("button", { name: "Página 5 de 5" }).click();
  await esperarVisiveis(page, ["lucromarket"]);
  await expect(secao.getByRole("status")).toHaveText("Produto 5 de 5");
  await expect(
    secao.getByRole("button", { name: "Página 5 de 5" }),
  ).toHaveAttribute("aria-current", "true");
  await expect(
    secao.getByRole("button", { name: "Próximos produtos" }),
  ).toBeDisabled();

  await secao.getByRole("button", { name: "Produtos anteriores" }).click();
  await esperarVisiveis(page, ["printcost"]);
  await expect(secao.getByRole("status")).toHaveText("Produto 4 de 5");
  await verificarAcessibilidade(page);
});
