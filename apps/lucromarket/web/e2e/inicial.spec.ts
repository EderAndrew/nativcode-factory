import { expect, test } from "@playwright/test";

import {
  areaResultado,
  campo,
  ROTULOS_LUCRO,
  verificarAcessibilidade,
} from "./helpers";

// T007: a página exportada abre, tem o título e passa no axe.
test("página inicial abre com o título e sem violações de acessibilidade", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveTitle(
    "LucroMarket — Calculadora de lucro para marketplace",
  );
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Descubra quanto realmente sobra de cada venda.",
    }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await verificarAcessibilidade(page);
});

test("o sinal de cálculo responde 204 no servidor dos testes", async ({
  request,
}) => {
  const resposta = await request.get("/uso/calculo");
  expect(resposta.status()).toBe(204);
});

// T027 — exemplo inicial (FR-054, research §11): o Cenário REF já vem no HTML exportado.
const NOTA_EXEMPLO =
  "Valores ilustrativos. As taxas variam conforme o canal, o anúncio e as condições da venda.";
const NOTA_ESTIMADA =
  "Valores estimados. As taxas são informadas por você e variam conforme o canal, o anúncio e as condições da venda.";

test.describe("sem JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("o HTML exportado já mostra o exemplo", async ({ page }) => {
    await page.goto("/");
    const area = areaResultado(page);
    await expect(area.getByText("Exemplo", { exact: true })).toBeVisible();
    await expect(area.locator(".painel-lucro")).toContainText("R$ 28,83");
    await expect(area.locator(".painel-lucro")).toContainText(
      "22,2% de margem",
    );
    await expect(area).toContainText(/Preço de equilíbrio\s*R\$ 92,95/);
    await expect(area).toContainText(NOTA_EXEMPLO);
    await expect(campo(page, ROTULOS_LUCRO.precoVenda)).toHaveValue("129,90");
  });
});

test("ao editar um campo, o selo 'Exemplo' some e a nota muda", async ({
  page,
}) => {
  await page.goto("/");
  const area = areaResultado(page);
  await expect(area.getByText("Exemplo", { exact: true })).toBeVisible();
  await expect(area).toContainText(NOTA_EXEMPLO);
  await campo(page, ROTULOS_LUCRO.outros).fill("1,00");
  await expect(area.getByText("Exemplo", { exact: true })).toHaveCount(0);
  await expect(area).toContainText(NOTA_ESTIMADA);
  await expect(area.locator(".painel-lucro")).toContainText("R$ 27,83");
  await verificarAcessibilidade(page);
});
