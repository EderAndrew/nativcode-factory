import { expect, test, type Page } from "@playwright/test";

import { campo, preencher, verificarAcessibilidade } from "./helpers";

const MSG = {
  negativo: "Informe um valor igual ou maior que zero.",
  separadores:
    "Use só um separador decimal (vírgula ou ponto), sem separador de milhar. Exemplo: 1234,56.",
  casas: "Use no máximo 2 casas decimais.",
};

function custoTotal(page: Page) {
  return page.getByText(/^Custo total:/);
}

function anuncio(page: Page) {
  return page.locator('[aria-live="polite"]');
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("custos de uma unidade: legenda, rótulos e dica de outros custos", async ({
  page,
}) => {
  const grupo = page.getByRole("group", { name: "Custos de uma unidade" });
  await expect(grupo).toBeVisible();
  for (const rotulo of [
    "Matéria-prima ou custo de aquisição",
    "Embalagem",
    "Mão de obra",
    "Outros custos",
  ]) {
    await expect(grupo.getByLabel(rotulo, { exact: true })).toBeVisible();
  }

  const outros = campo(page, "outrosCustos");
  await expect(outros).toHaveAccessibleDescription(
    "Inclua aqui a parte de custos fixos (como energia ou aluguel) e cobranças de valor fixo por venda.",
  );
  for (const nome of ["materiaPrima", "embalagem", "maoDeObra"] as const) {
    const input = campo(page, nome);
    await expect(input).toHaveAttribute("type", "text");
    await expect(input).toHaveAttribute("inputmode", "decimal");
    await expect(input).toHaveAttribute("autocomplete", "off");
    await expect(input).toHaveAttribute("enterkeyhint", "next");
    await expect(input).toHaveAttribute("aria-invalid", "false");
  }
});

test("custo total com os 4 campos, sem botão (US1, cenário 1)", async ({
  page,
}) => {
  await expect(custoTotal(page)).toHaveText("Custo total: R$ 0,00");
  await preencher(page, {
    materiaPrima: "60,00",
    embalagem: "5,00",
    maoDeObra: "30,00",
    outrosCustos: "5,00",
  });
  await expect(custoTotal(page)).toHaveText("Custo total: R$ 100,00");
});

test("vazios e zerados valem zero (US1, cenário 2)", async ({ page }) => {
  await preencher(page, { materiaPrima: "12,50" });
  await expect(custoTotal(page)).toHaveText("Custo total: R$ 12,50");
  await preencher(page, { embalagem: "0", maoDeObra: "0,00" });
  await expect(custoTotal(page)).toHaveText("Custo total: R$ 12,50");
});

test("E1, E2 e E3: ponto ou vírgula decimal", async ({ page }) => {
  await preencher(page, { materiaPrima: "10.5" });
  await expect(custoTotal(page)).toHaveText("Custo total: R$ 10,50");
  await preencher(page, { materiaPrima: "10,5" });
  await expect(custoTotal(page)).toHaveText("Custo total: R$ 10,50");
  await preencher(page, { materiaPrima: "1234,56" });
  await expect(custoTotal(page)).toHaveText("Custo total: R$ 1.234,56");
});

test("E4 e E6: mensagens de formato após sair do campo", async ({ page }) => {
  await preencher(page, { embalagem: "1.234,56" });
  await campo(page, "embalagem").blur();
  await expect(page.getByText(MSG.separadores)).toBeVisible();
  await expect(campo(page, "embalagem")).toHaveValue("1.234,56");

  await preencher(page, { maoDeObra: "10,555" });
  await campo(page, "maoDeObra").blur();
  await expect(page.getByText(MSG.casas)).toBeVisible();
  await expect(custoTotal(page)).toHaveCount(0);
});

test("mensagem só depois do blur, ligada ao campo, e some ao corrigir (Cenário 6)", async ({
  page,
}) => {
  const input = campo(page, "materiaPrima");
  await input.fill("-10,00");

  // Enquanto digita: sem mensagem, sem custo total.
  await expect(page.getByText(MSG.negativo)).toHaveCount(0);
  await expect(input).toHaveAttribute("aria-invalid", "false");
  await expect(input).not.toHaveAttribute("aria-describedby", /erro/);
  await expect(custoTotal(page)).toHaveCount(0);

  await input.blur();
  const erro = page.locator("#materia-prima-erro");
  await expect(erro).toHaveText(MSG.negativo);
  await expect(erro.getByRole("img", { name: "Erro" })).toBeVisible();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(input).toHaveAttribute("aria-describedby", "materia-prima-erro");
  await expect(input).toHaveAccessibleDescription(`Erro ${MSG.negativo}`);

  // Um único anúncio, 500 ms depois do blur.
  await expect(anuncio(page)).toHaveCount(1);
  await expect(anuncio(page)).toHaveText(
    `Matéria-prima ou custo de aquisição: ${MSG.negativo}`,
  );
  await verificarAcessibilidade(page);

  await input.fill("10");
  await expect(page.getByText(MSG.negativo)).toHaveCount(0);
  await expect(input).toHaveAttribute("aria-invalid", "false");
  await expect(input).not.toHaveAttribute("aria-describedby", /erro/);
  await expect(anuncio(page)).toHaveText("");
  await expect(custoTotal(page)).toHaveText("Custo total: R$ 10,00");
});

test("mensagem aparece após 1 s sem digitação, sem sair do campo", async ({
  page,
}) => {
  const input = campo(page, "embalagem");
  await input.fill("abc");
  await expect(input).toBeFocused();
  await expect(page.locator("#embalagem-erro")).toBeVisible({ timeout: 2_000 });
  await expect(input).toHaveAttribute("aria-invalid", "true");
});

test("na dica de outros custos, o erro vem depois da dica", async ({
  page,
}) => {
  const input = campo(page, "outrosCustos");
  await input.fill("x");
  await input.blur();
  await expect(input).toHaveAttribute(
    "aria-describedby",
    "outros-custos-dica outros-custos-erro",
  );
});
