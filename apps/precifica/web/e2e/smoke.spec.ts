import { expect, test } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("documento: idioma, título, descrição e escala de texto", async ({
  page,
}) => {
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page).toHaveTitle(
    "Precifica — calcule o preço de venda do seu produto",
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Calcule grátis o preço de venda sugerido a partir dos custos, da margem de lucro e das taxas sobre a venda. Sem cadastro.",
  );
  await expect(page.locator('meta[name="text-scale"]')).toHaveAttribute(
    "content",
    "scale",
  );

  const viewport = await page
    .locator('meta[name="viewport"]')
    .getAttribute("content");
  expect(viewport).toContain("width=device-width");
  expect(viewport).not.toMatch(/maximum-scale|user-scalable/);

  await expect(
    page.locator('link[rel="icon"][type="image/svg+xml"]'),
  ).toHaveCount(1);
});

test("estrutura: cabeçalho, formulário e rodapé", async ({ page }) => {
  await expect(page.getByRole("banner")).toContainText(
    "Venda pelo preço certo.",
  );
  await expect(
    page.getByRole("heading", { level: 1, name: "Precifica" }),
  ).toBeVisible();
  await expect(
    page.getByRole("form", { name: "Dados do produto" }),
  ).toBeVisible();
  await expect(page.getByRole("contentinfo")).toContainText(
    "Uma ferramenta NativCode",
  );
});

test("nenhum recurso de outra origem", async ({ page, baseURL }) => {
  const origem = new URL(baseURL ?? "").origin;
  const externos: string[] = [];
  page.on("request", (req) => {
    if (new URL(req.url()).origin !== origem) externos.push(req.url());
  });
  await page.reload();
  await page.waitForLoadState("networkidle");
  expect(externos).toEqual([]);
});

test("axe sem violações no estado inicial", async ({ page }) => {
  await verificarAcessibilidade(page);
});
