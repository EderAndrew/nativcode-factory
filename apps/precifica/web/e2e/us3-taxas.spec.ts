import { expect, test } from "@playwright/test";

import {
  campo,
  lerResultado,
  preencher,
  resultado,
  verificarAcessibilidade,
} from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

function preco(page: Parameters<typeof resultado>[0]) {
  return resultado(page).getByTestId("preco");
}

test("taxas: rótulo, dica e último campo do formulário", async ({ page }) => {
  const grupo = page.getByRole("group", {
    name: "Margem e taxas sobre a venda",
  });
  const taxas = grupo.getByLabel("Taxas sobre a venda", { exact: true });
  await expect(taxas).toBeVisible();
  await expect(taxas).toHaveAccessibleDescription(
    "Some os percentuais cobrados sobre o preço: cartão, comissões, tributos.",
  );
  await expect(taxas).toHaveAttribute("inputmode", "decimal");
  await expect(taxas).toHaveAttribute("enterkeyhint", "done");
  await expect(taxas).not.toHaveAttribute("required", /.*/);
  await expect(campo(page, "margem")).toHaveAttribute("enterkeyhint", "next");
});

test("Cenário 2: custo R$ 100,00, margem 30% e taxas 10% → R$ 166,67", async ({
  page,
}) => {
  await preencher(page, { materiaPrima: "100", margem: "30", taxas: "10" });
  await expect(preco(page)).toHaveText("R$ 166,67");
  await verificarAcessibilidade(page);
});

test("Cenário 4: margem 0% e taxas 20% → R$ 125,00", async ({ page }) => {
  await preencher(page, { materiaPrima: "100", margem: "0", taxas: "20" });
  await expect(preco(page)).toHaveText("R$ 125,00");
});

test("Cenário 5: margem 80% e taxas 20% explicam a soma e não sugerem preço", async ({
  page,
}) => {
  await preencher(page, { materiaPrima: "100", margem: "80", taxas: "20" });
  expect(await lerResultado(page)).toBe(
    "Resultado A soma da margem e das taxas precisa ser menor que 100%. Hoje ela é de 100,00%.",
  );
  await expect(preco(page)).toHaveCount(0);
  // Os dois campos são válidos isoladamente: nenhum é marcado como inválido.
  await campo(page, "taxas").blur();
  await expect(campo(page, "margem")).toHaveAttribute("aria-invalid", "false");
  await expect(campo(page, "taxas")).toHaveAttribute("aria-invalid", "false");
  await verificarAcessibilidade(page);
});

test("Cenário 9 com taxas de 10%: margem vazia orienta", async ({ page }) => {
  await preencher(page, { materiaPrima: "100", taxas: "10" });
  expect(await lerResultado(page)).toBe(
    "Resultado Informe a margem de lucro desejada (pode ser 0%) para ver o preço sugerido.",
  );
});

test("Cenário 12 e US3 cenário 3: taxas vazias ou 0% valem 0%", async ({
  page,
}) => {
  await preencher(page, { materiaPrima: "100", margem: "20" });
  await expect(preco(page)).toHaveText("R$ 125,00");
  await preencher(page, { taxas: "0" });
  await expect(preco(page)).toHaveText("R$ 125,00");
});

test("E10: taxas 99,995 são recusadas", async ({ page }) => {
  await preencher(page, { materiaPrima: "100", margem: "0", taxas: "99,995" });
  await campo(page, "taxas").blur();
  await expect(page.locator("#taxas-erro")).toHaveText(
    "Use no máximo 2 casas decimais.",
  );
  expect(await lerResultado(page)).toBe(
    "Resultado Corrija os campos indicados para ver o preço sugerido.",
  );
});

test("soma de 99,99% é válida", async ({ page }) => {
  await preencher(page, { materiaPrima: "100", margem: "50", taxas: "49,99" });
  await expect(preco(page)).toHaveText("R$ 1.000.000,00");
});
