import { expect, test } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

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
