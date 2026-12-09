import { expect, test, type Page } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// T082 — Ajudas em dica e obrigatórios com "*" (FR-019, Clarifications 2026-12-09;
// contracts/ui.md, "Campos"; guia `tooltip`).

const botao = (page: Page, rotulo: string) =>
  page.getByRole("button", { name: `Ajuda: ${rotulo}`, exact: true });
const AJUDA_POTENCIA = /menor que a potência máxima da fonte/;

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("ajuda fechada continua descrevendo o campo", async ({ page }) => {
  await expect(page.getByText(AJUDA_POTENCIA)).toBeHidden();
  await expect(page.getByLabel("Potência média")).toHaveAccessibleDescription(
    AJUDA_POTENCIA,
  );
  await expect(botao(page, "Potência média")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
});

test("toque ou clique abre a dica, que fica até tocar fora", async ({
  page,
}) => {
  await botao(page, "Potência média").click();
  const dica = page.getByRole("tooltip");
  await expect(dica).toHaveText(AJUDA_POTENCIA);
  await expect(botao(page, "Potência média")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  // Dentro da tela, sem rolagem horizontal.
  const caixa = await dica.boundingBox();
  const largura = page.viewportSize()?.width ?? 0;
  expect(caixa?.x).toBeGreaterThanOrEqual(0);
  expect((caixa?.x ?? 0) + (caixa?.width ?? 0)).toBeLessThanOrEqual(largura);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(largura);
  await verificarAcessibilidade(page);

  await page.locator("h1").click();
  await expect(dica).toBeHidden();
  await expect(botao(page, "Potência média")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
});

test("teclado: o foco abre a dica e o Esc fecha", async ({ page }) => {
  await page.getByLabel("Preço do rolo").focus();
  await page.keyboard.press("Tab");
  await expect(botao(page, "Peso líquido do rolo")).toBeFocused();
  await expect(page.getByRole("tooltip")).toHaveText(/sem a bobina vazia/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await expect(botao(page, "Peso líquido do rolo")).toBeFocused();
});

test.describe("mouse", () => {
  test.skip(({ isMobile }) => isMobile, "sem mouse no celular");

  test("passar o mouse abre; tirar o mouse fecha", async ({ page }) => {
    await botao(page, "Tarifa de energia").hover();
    const dica = page.getByRole("tooltip");
    await expect(dica).toHaveText(/conta de luz/);
    // Dá para levar o mouse até a dica sem ela fechar (WCAG 1.4.13).
    await dica.hover();
    await expect(dica).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(dica).toBeHidden();
  });
});

test('obrigatórios: "*" no rótulo e "* (obrigatório)" só no cartão do material', async ({
  page,
}) => {
  const material = page.getByRole("region", { name: "Material" });
  await expect(material.getByText("(obrigatório)")).toBeVisible();
  await expect(page.getByText("(obrigatório)")).toHaveCount(1);
  for (const [id, rotulo] of [
    ["precoRolo", "Preço do rolo"],
    ["pesoRolo", "Peso líquido do rolo"],
    ["consumo", "Material consumido"],
  ] as const) {
    const campo = page.locator(`#${id}`);
    await expect(campo).toHaveAttribute("required", "");
    // O "*" fica à vista, mas fora do nome do campo (o `required` já é anunciado).
    await expect(page.locator(`label[for="${id}"]`)).toHaveText(`${rotulo}*`);
    await expect(campo).toHaveAccessibleName(rotulo);
  }
  await expect(page.getByLabel("Potência média")).not.toHaveAttribute(
    "required",
  );
});
