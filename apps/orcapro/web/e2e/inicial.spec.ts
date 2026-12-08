import { expect, test } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// T009: a página exportada abre, tem o título de FR-004 e passa no axe.
test("página inicial abre com o título e sem violações de acessibilidade", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveTitle(
    "OrçaPro — Orçamentos profissionais em PDF, grátis e sem cadastro",
  );
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Orçamentos profissionais, sem complicação.",
    }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await verificarAcessibilidade(page);
});
