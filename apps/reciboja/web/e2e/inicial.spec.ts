import { expect, test } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// T008: a página exportada abre, tem o título da apresentação e passa no axe.
test("página inicial abre com o título e sem violações de acessibilidade", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveTitle(
    "ReciboJá — Gerador de recibo de pagamento grátis em PDF",
  );
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Seu recibo pronto em segundos.",
    }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await verificarAcessibilidade(page);
});
