import { expect, test, type Locator, type Page } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// T036 — User Story 3 (spec 008): desgaste opcional, custos adicionais e a composição
// "Para onde vai cada real?" (cenários 1–6; C1, C6, C10 e C12 da spec).

function painel(page: Page): Locator {
  return page.getByRole("region", { name: "Seu resultado" });
}

function valor(page: Page, rotulo: string): Locator {
  return painel(page)
    .locator("dt", { hasText: rotulo })
    .locator("xpath=following-sibling::dd[1]");
}

function composicao(page: Page): Locator {
  return painel(page).getByRole("list", { name: "Para onde vai cada real?" });
}

function item(page: Page, nome: string): Locator {
  return composicao(page).getByRole("listitem").filter({ hasText: nome });
}

function avancados(page: Page): Locator {
  return page.locator("details", {
    has: page.locator("summary", { hasText: "Custos avançados" }),
  });
}

function desgaste(page: Page): Locator {
  return page.getByRole("checkbox", { name: "Incluir desgaste da impressora" });
}

async function abrir(page: Page) {
  if ((await avancados(page).getAttribute("open")) === null)
    await avancados(page).locator("summary").click();
}

async function preencher(page: Page, valores: Record<string, string>) {
  for (const [id, texto] of Object.entries(valores))
    await page.locator(`#${id}`).fill(texto);
}

const BASE_C1 = {
  precoRolo: "100",
  pesoRolo: "1000",
  consumo: "80",
  horas: "5",
  minutos: "0",
  potencia: "150",
  tarifa: "1,00",
  margem: "30",
};

/** C1 completo: desgaste R$ 2.500,00 / 5000 h, mão de obra R$ 3,00, embalagem R$ 2,00. */
async function preencherC1(page: Page) {
  await preencher(page, BASE_C1);
  await page.locator("summary", { hasText: "Taxas comerciais" }).click();
  await preencher(page, { taxas: "10" });
  await abrir(page);
  await desgaste(page).check();
  await preencher(page, {
    valorImpressora: "2500",
    vidaUtil: "5000",
    maoDeObra: "3",
    embalagem: "2",
  });
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("cenário 1: seção recolhida e desgaste desabilitado na abertura", async ({
  page,
}) => {
  await expect(avancados(page)).not.toHaveAttribute("open");
  await expect(avancados(page).locator("summary")).toContainText(
    "Desgaste não incluído",
  );
  // Fechada, a seção esconde o checkbox da árvore de acessibilidade: lido pelo id.
  expect(
    await page
      .locator("#desgasteAtivo")
      .evaluate((el) => (el as HTMLInputElement).checked),
  ).toBe(false);
  await abrir(page);
  await expect(desgaste(page)).not.toBeChecked();
  await expect(page.locator("#valorImpressora")).toHaveCount(0);
  await expect(page.locator("#vidaUtil")).toHaveCount(0);
  await expect(page.getByLabel("Mão de obra e acabamento")).toBeVisible();
});

test("cenário 2 (C1): desgaste de R$ 2,50 e o C1 completo", async ({
  page,
}) => {
  await preencherC1(page);
  await expect(item(page, "Desgaste da impressora")).toContainText("R$ 2,50");
  await expect(item(page, "Material")).toContainText("R$ 8,00");
  await expect(item(page, "Energia")).toContainText("R$ 0,75");
  await expect(item(page, "Custos adicionais")).toContainText("R$ 5,00");
  await expect(valor(page, "Custo total de produção")).toHaveText("R$ 16,25");
  await expect(valor(page, "Preço de venda sugerido")).toContainText(
    "R$ 27,09",
  );
  await expect(valor(page, "Lucro estimado")).toHaveText("R$ 8,13");
  await expect(valor(page, "Margem efetiva")).toHaveText("30,01%");
  await expect(avancados(page).locator("summary")).toContainText(
    "Desgaste incluído",
  );
  await expect(avancados(page).locator("summary")).toContainText(
    "Adicionais R$ 5,00",
  );
  await verificarAcessibilidade(page);
});

test("C6: 0 h 45 min com desgaste dá R$ 0,38 e custo R$ 1,69", async ({
  page,
}) => {
  await preencher(page, {
    precoRolo: "100",
    pesoRolo: "1000",
    consumo: "12",
    horas: "0",
    minutos: "45",
    potencia: "150",
    tarifa: "1,00",
    margem: "50",
  });
  await abrir(page);
  await desgaste(page).check();
  await preencher(page, { valorImpressora: "2500", vidaUtil: "5000" });
  await expect(item(page, "Desgaste da impressora")).toContainText("R$ 0,38");
  await expect(valor(page, "Custo total de produção")).toHaveText("R$ 1,69");
  await expect(valor(page, "Preço de venda sugerido")).toContainText("R$ 3,38");
});

test("cenário 3: a orientação diz que é estimativa, não medição do desgaste", async ({
  page,
}) => {
  await abrir(page);
  await desgaste(page).check();
  const orientacao =
    "Estimativa simplificada para recuperar o investimento na impressora; não mede o desgaste físico.";
  await expect(avancados(page)).toContainText(orientacao);
  await expect(desgaste(page)).toHaveAccessibleDescription(orientacao);
});

test("cenário 4 (C12): desmarcar mantém os textos e ignora os valores", async ({
  page,
}) => {
  await preencherC1(page);
  await desgaste(page).uncheck();
  await expect(page.locator("#valorImpressora")).toHaveCount(0);
  await expect(item(page, "Desgaste da impressora")).toContainText(
    "não considerado",
  );
  await expect(item(page, "Desgaste da impressora")).not.toContainText("R$");
  await expect(valor(page, "Custo total de produção")).toHaveText("R$ 13,75");
  await expect(valor(page, "Preço de venda sugerido")).toContainText(
    "R$ 22,92",
  );
  await expect(valor(page, "Taxas estimadas")).toHaveText("R$ 2,29");
  await expect(valor(page, "Lucro estimado")).toHaveText("R$ 6,88");
  await expect(valor(page, "Margem efetiva")).toHaveText("30,02%");
  await expect(avancados(page).locator("summary")).toContainText(
    "Desgaste não incluído",
  );

  await desgaste(page).check();
  await expect(page.locator("#valorImpressora")).toHaveValue("2500");
  await expect(page.locator("#vidaUtil")).toHaveValue("5000");
  await expect(valor(page, "Custo total de produção")).toHaveText("R$ 16,25");
});

test("cenário 5: mão de obra R$ 3,00 e embalagem R$ 2,00 somam R$ 5,00", async ({
  page,
}) => {
  await preencher(page, { precoRolo: "100", pesoRolo: "1000", consumo: "80" });
  await abrir(page);
  await preencher(page, { maoDeObra: "3", embalagem: "2" });
  await expect(item(page, "Custos adicionais")).toContainText("R$ 5,00");
  await expect(valor(page, "Custo total de produção")).toHaveText("R$ 13,00");
  await expect(avancados(page).locator("summary")).toContainText(
    "Adicionais R$ 5,00",
  );
});

test("cenário 6: vida útil 0 é inválida e o custo total some", async ({
  page,
}) => {
  await preencher(page, { ...BASE_C1 });
  await abrir(page);
  await desgaste(page).check();
  const vida = page.locator("#vidaUtil");
  await preencher(page, { valorImpressora: "2500" });
  await vida.fill("0");
  await vida.blur();
  await expect(vida).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#vidaUtil-erro")).toHaveText(
    "Informe um valor maior que zero.",
  );
  await expect(vida).toHaveAccessibleDescription(/maior que zero/);
  await expect(valor(page, "Custo total de produção")).toHaveCount(0);
  await expect(painel(page)).toContainText(
    "Corrija o campo “Vida útil estimada”.",
  );
});

test("erro dentro da seção fechada abre a seção e o resumo pede revisão", async ({
  page,
}) => {
  await abrir(page);
  await page.locator("#maoDeObra").fill("abc");
  // Fecha antes de o erro aparecer (pausa de 1.000 ms sem digitar).
  await avancados(page).evaluate(
    (d) => ((d as HTMLDetailsElement).open = false),
  );
  await expect(avancados(page)).toHaveAttribute("open", "", { timeout: 3_000 });
  await expect(avancados(page).locator("summary")).toContainText(
    "Revise 1 campo",
  );
  await expect(page.locator("#maoDeObra-erro")).toBeVisible();

  await page.locator("#embalagem").fill("x");
  await page.locator("#embalagem").blur();
  await expect(avancados(page).locator("summary")).toContainText(
    "Revise 2 campos",
  );
  await avancados(page).locator("summary").click();
  await expect(avancados(page)).not.toHaveAttribute("open");
  await expect(avancados(page).locator("summary")).toContainText(
    "Revise 2 campos",
  );
});

test.describe("composição: para onde vai cada real?", () => {
  test("lista em texto com participações e barra decorativa (C1)", async ({
    page,
  }) => {
    await preencherC1(page);
    await expect(
      painel(page).getByRole("heading", { name: "Para onde vai cada real?" }),
    ).toBeVisible();
    await expect(item(page, "Material")).toContainText("49%");
    await expect(item(page, "Energia")).toContainText("5%");
    await expect(item(page, "Desgaste da impressora")).toContainText("15%");
    await expect(item(page, "Custos adicionais")).toContainText("31%");
    await expect(item(page, "Energia")).toContainText("0,75 kWh");

    const barra = painel(page).locator("[data-composicao-barra]");
    await expect(barra).toHaveAttribute("aria-hidden", "true");
    await expect(barra.locator("[data-segmento]")).toHaveCount(4);
  });

  test("não considerado aparece na lista, sem segmento (C12)", async ({
    page,
  }) => {
    await preencherC1(page);
    await desgaste(page).uncheck();
    await expect(item(page, "Desgaste da impressora")).toContainText(
      "não considerado",
    );
    await expect(item(page, "Desgaste da impressora")).not.toContainText("%");
    await expect(
      painel(page).locator("[data-composicao-barra] [data-segmento]"),
    ).toHaveCount(3);
  });

  test("ausente com custo zero (C10)", async ({ page }) => {
    await preencher(page, {
      precoRolo: "0",
      pesoRolo: "1000",
      consumo: "50",
      margem: "30",
    });
    await expect(valor(page, "Custo total de produção")).toHaveText("R$ 0,00");
    await expect(
      painel(page).getByRole("heading", { name: "Para onde vai cada real?" }),
    ).toHaveCount(0);
    await expect(painel(page).locator("[data-composicao-barra]")).toHaveCount(
      0,
    );
    await expect(
      painel(page)
        .getByRole("list", { name: "Componentes do custo" })
        .getByRole("listitem")
        .filter({ hasText: "Material" }),
    ).toContainText("R$ 0,00");
  });
});
