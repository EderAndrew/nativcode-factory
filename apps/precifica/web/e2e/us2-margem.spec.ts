import { expect, test } from "@playwright/test";

import {
  campo,
  lerResultado,
  preencher,
  resultado,
  verificarAcessibilidade,
} from "./helpers";

const ORIENTACAO = {
  custo:
    "Informe pelo menos um custo maior que zero para ver o preço sugerido.",
  margem:
    "Informe a margem de lucro desejada (pode ser 0%) para ver o preço sugerido.",
  corrigir: "Corrija os campos indicados para ver o preço sugerido.",
};
const NOTA_SEM_MARGEM = "Você optou por não incluir margem de lucro.";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("margem: legenda, rótulo, obrigatoriedade e explicação de margem × acréscimo", async ({
  page,
}) => {
  const grupo = page.getByRole("group", {
    name: "Margem e taxas sobre a venda",
  });
  const margem = grupo.getByLabel("Margem de lucro desejada (obrigatório)");
  await expect(margem).toBeVisible();
  await expect(margem).toHaveAttribute("required", "");
  await expect(margem).toHaveAttribute("inputmode", "decimal");
  await expect(margem).toHaveAttribute("aria-invalid", "false");
  await expect(margem).toHaveAccessibleDescription(
    "Percentual do preço de venda que fica como lucro. Margem de 20% sobre R$ 100,00 de custo dá R$ 125,00, e não R$ 120,00.",
  );
});

test("resultado: estado inicial orienta a informar um custo (Cenário 7)", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { level: 2, name: "Resultado" }),
  ).toBeVisible();
  expect(await lerResultado(page)).toBe(`Resultado ${ORIENTACAO.custo}`);
});

test("Cenário 1: custo R$ 100,00 e margem 20% → R$ 125,00", async ({
  page,
}) => {
  await preencher(page, { materiaPrima: "100", margem: "20" });
  await expect(resultado(page)).toContainText("Preço sugerido");
  await expect(resultado(page).getByTestId("preco")).toHaveText("R$ 125,00");
  await expect(resultado(page)).not.toContainText(NOTA_SEM_MARGEM);
  await verificarAcessibilidade(page);
});

test("Cenários 3 e 10: margem 0% informada calcula e mostra a nota", async ({
  page,
}) => {
  await preencher(page, { materiaPrima: "100", margem: "0" });
  await expect(resultado(page).getByTestId("preco")).toHaveText("R$ 100,00");
  await expect(resultado(page)).toContainText(NOTA_SEM_MARGEM);
});

test("Cenário 8: arredonda para cima ao centavo (R$ 14,29)", async ({
  page,
}) => {
  await preencher(page, { materiaPrima: "10", margem: "30" });
  await expect(resultado(page).getByTestId("preco")).toHaveText("R$ 14,29");
});

test("Cenário 9: margem vazia orienta e não recomenda preço", async ({
  page,
}) => {
  await preencher(page, { materiaPrima: "100" });
  expect(await lerResultado(page)).toBe(`Resultado ${ORIENTACAO.margem}`);
  await expect(resultado(page)).not.toContainText("R$");
});

test("E9: margem com ponto ou vírgula", async ({ page }) => {
  await preencher(page, { materiaPrima: "100", margem: "4.99" });
  await expect(resultado(page).getByTestId("preco")).toHaveText("R$ 105,26");
  await preencher(page, { margem: "4,99" });
  await expect(resultado(page).getByTestId("preco")).toHaveText("R$ 105,26");
});

for (const [texto, mensagem] of [
  ["100", "Informe um percentual menor que 100%."],
  ["-5", "Informe um valor igual ou maior que zero."],
] as const) {
  test(`margem ${texto} é recusada e não há preço`, async ({ page }) => {
    await preencher(page, { materiaPrima: "100", margem: texto });
    expect(await lerResultado(page)).toBe(`Resultado ${ORIENTACAO.corrigir}`);
    await campo(page, "margem").blur();
    await expect(page.locator("#margem-erro")).toHaveText(mensagem);
    await expect(campo(page, "margem")).toHaveAttribute("aria-invalid", "true");
    await expect(resultado(page)).not.toContainText("R$");
  });
}

test("Cenário 6: custo negativo não mostra preço, nem o último válido", async ({
  page,
}) => {
  await preencher(page, { materiaPrima: "100", margem: "20" });
  await expect(resultado(page).getByTestId("preco")).toHaveText("R$ 125,00");
  await preencher(page, { materiaPrima: "-10,00" });
  expect(await lerResultado(page)).toBe(`Resultado ${ORIENTACAO.corrigir}`);
  await expect(resultado(page)).not.toContainText("R$");
});
