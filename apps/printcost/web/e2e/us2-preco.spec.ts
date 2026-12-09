import { expect, test, type Locator, type Page } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// T031 — User Story 2 (spec 008): preço de venda, taxas, lucro e margem efetiva.
// A seção 03 (desgaste e adicionais) é da US3; o custo de R$ 16,25 do Cenário C1 vem
// aqui só do material (rolo R$ 100,00 / 1000 g, 162,5 g), com os mesmos números de venda.

function painel(page: Page): Locator {
  return page.getByRole("region", { name: "Seu resultado" });
}

function valor(page: Page, rotulo: string): Locator {
  return painel(page)
    .locator("dt", { hasText: rotulo })
    .locator("xpath=following-sibling::dd[1]");
}

async function preencher(page: Page, valores: Record<string, string>) {
  for (const [rotulo, texto] of Object.entries(valores))
    await page.getByLabel(rotulo, { exact: false }).first().fill(texto);
}

async function abrirTaxas(page: Page) {
  const resumo = page.locator("summary", { hasText: "Taxas comerciais" });
  if ((await resumo.locator("xpath=..").getAttribute("open")) === null)
    await resumo.click();
}

/** Custo total de R$ 16,25 (C1) só com o material. */
const CUSTO_C1 = {
  "Preço do rolo": "100",
  "Peso líquido do rolo": "1000",
  "Material consumido": "162,5",
};

const centavos = (texto: string) =>
  Number(texto.replace(/[^\d,]/g, "").replace(",", "."));

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("cenário 1 (C1): R$ 27,09, taxas R$ 2,71, lucro R$ 8,13 e 30,01%", async ({
  page,
}) => {
  await preencher(page, { ...CUSTO_C1, "Margem de lucro desejada": "30" });
  await abrirTaxas(page);
  await page.getByLabel("Taxas comerciais").fill("10");
  await expect(valor(page, "Custo total de produção")).toHaveText("R$ 16,25");
  await expect(valor(page, "Preço de venda sugerido")).toContainText(
    "R$ 27,09",
  );
  await expect(valor(page, "Taxas estimadas")).toHaveText("R$ 2,71");
  await expect(valor(page, "Lucro estimado")).toHaveText("R$ 8,13");
  await expect(valor(page, "Margem efetiva")).toHaveText("30,01%");
  await expect(page.locator("#anuncio-resultado")).toHaveText(
    "Custo total R$ 16,25. Preço sugerido R$ 27,09. Lucro estimado R$ 8,13.",
    { timeout: 3_000 },
  );
  await verificarAcessibilidade(page);
});

test("cenário 2: nota de margem sobre o preço, não acréscimo sobre o custo", async ({
  page,
}) => {
  await expect(
    page.getByLabel("Margem de lucro desejada"),
  ).toHaveAccessibleDescription(
    /A margem é calculada sobre o preço de venda, não sobre o custo\. Ex\.: margem de 20% sobre R\$ 100,00 de custo dá R\$ 125,00, e não R\$ 120,00\./,
  );
});

test("cenário 3 (C3): margem 0% é válida, com aviso discreto", async ({
  page,
}) => {
  await preencher(page, { ...CUSTO_C1, "Margem de lucro desejada": "0" });
  await abrirTaxas(page);
  await page.getByLabel("Taxas comerciais").fill("0");
  await expect(valor(page, "Preço de venda sugerido")).toContainText(
    "R$ 16,25",
  );
  await expect(valor(page, "Lucro estimado")).toHaveText("R$ 0,00");
  await expect(valor(page, "Margem efetiva")).toHaveText("0,00%");
  await expect(painel(page)).toContainText("Você optou por não incluir lucro.");
});

test("cenário 4: taxas vazias valem 0% (C4 com material)", async ({ page }) => {
  await preencher(page, {
    "Preço do rolo": "100",
    "Peso líquido do rolo": "1000",
    "Material consumido": "80",
    "Margem de lucro desejada": "30",
  });
  await expect(valor(page, "Preço de venda sugerido")).toContainText(
    "R$ 11,43",
  );
  await expect(valor(page, "Taxas estimadas")).toHaveText("R$ 0,00");
  await expect(valor(page, "Lucro estimado")).toHaveText("R$ 3,43");
  await expect(valor(page, "Margem efetiva")).toHaveText("30,01%");
  await expect(painel(page)).not.toContainText("Você optou por não incluir");
});

test("cenário 5 (C9): soma 100% não sugere preço e explica", async ({
  page,
}) => {
  await preencher(page, { ...CUSTO_C1, "Margem de lucro desejada": "70" });
  await abrirTaxas(page);
  const taxas = page.getByLabel("Taxas comerciais");
  await taxas.fill("30");
  await taxas.blur();
  await expect(valor(page, "Custo total de produção")).toHaveText("R$ 16,25");
  await expect(valor(page, "Preço de venda sugerido")).toHaveCount(0);
  await expect(painel(page)).toContainText(
    "Margem e taxas precisam somar menos de 100%.",
  );
  const mensagem =
    "Margem e taxas somadas precisam ficar abaixo de 100%. Hoje somam 100%.";
  await expect(page.getByText(mensagem)).toBeVisible();
  await expect(taxas).toHaveAttribute("aria-invalid", "true");
  await expect(taxas).toHaveAccessibleDescription(new RegExp(mensagem));
});

test("cenário 6: custo + taxas + lucro = preço, ao centavo (C5 e C7)", async ({
  page,
}) => {
  await preencher(page, {
    "Preço do rolo": "100",
    "Peso líquido do rolo": "1000",
    "Material consumido": "80",
    Horas: "5",
    Minutos: "30",
    "Potência média": "150",
    "Tarifa de energia": "1",
    "Margem de lucro desejada": "30",
  });
  await abrirTaxas(page);
  await page.getByLabel("Taxas comerciais").fill("10");
  await expect(valor(page, "Preço de venda sugerido")).toContainText(
    "R$ 14,72",
  );
  await expect(valor(page, "Taxas estimadas")).toHaveText("R$ 1,47");
  await expect(valor(page, "Lucro estimado")).toHaveText("R$ 4,42");
  await expect(valor(page, "Margem efetiva")).toHaveText("30,03%");

  // C7: mais de 24 h.
  await preencher(page, {
    "Material consumido": "450",
    Horas: "30",
    Minutos: "15",
    "Potência média": "120",
    "Tarifa de energia": "0,95",
    "Margem de lucro desejada": "25",
    "Taxas comerciais": "12",
  });
  await expect(valor(page, "Custo total de produção")).toHaveText("R$ 48,45");
  await expect(valor(page, "Preço de venda sugerido")).toContainText(
    "R$ 76,91",
  );

  const [custo, preco, taxas, lucro] = await Promise.all(
    [
      "Custo total de produção",
      "Preço de venda sugerido",
      "Taxas estimadas",
      "Lucro estimado",
    ].map(async (r) =>
      centavos(
        (await valor(page, r).textContent())?.match(/R\$\s[\d.,]+/)?.[0] ?? "",
      ),
    ),
  );
  expect(Math.round(((custo ?? 0) + (taxas ?? 0) + (lucro ?? 0)) * 100)).toBe(
    Math.round((preco ?? 0) * 100),
  );
  await expect(valor(page, "Taxas estimadas")).toHaveText("R$ 9,23");
  await expect(valor(page, "Lucro estimado")).toHaveText("R$ 19,23");
  await expect(valor(page, "Margem efetiva")).toHaveText("25,00%");
});

test("cenário 7: custo, preço e lucro identificados por texto", async ({
  page,
}) => {
  await preencher(page, { ...CUSTO_C1, "Margem de lucro desejada": "30" });
  for (const rotulo of [
    "Custo total de produção",
    "Preço de venda sugerido",
    "Lucro estimado",
  ])
    await expect(painel(page).locator("dt", { hasText: rotulo })).toBeVisible();
  await expect(painel(page)).toContainText(
    "Cobre o custo, as taxas e a margem escolhida.",
  );
});

test("margem vazia: orientação no lugar do preço", async ({ page }) => {
  await preencher(page, CUSTO_C1);
  await expect(painel(page)).toContainText(
    "Informe a margem desejada para ver o preço. Pode ser 0%.",
  );
  await expect(page.locator("#anuncio-resultado")).toHaveText(
    "Custo total R$ 16,25. Informe a margem desejada para ver o preço. Pode ser 0%.",
    { timeout: 3_000 },
  );
});

test("preço acima do limite: mensagem, sem preço", async ({ page }) => {
  await preencher(page, {
    "Preço do rolo": "100000",
    "Peso líquido do rolo": "1000",
    "Material consumido": "100000",
    "Margem de lucro desejada": "95",
  });
  await expect(valor(page, "Custo total de produção")).toHaveText(
    "R$ 10.000.000,00",
  );
  await expect(painel(page)).toContainText(
    "O preço passaria de R$ 100.000.000,00. Revise margem e taxas.",
  );
  await expect(valor(page, "Preço de venda sugerido")).toHaveCount(0);
});

test("margem inválida: o preço pede correção", async ({ page }) => {
  await preencher(page, { ...CUSTO_C1, "Margem de lucro desejada": "30,5,1" });
  await expect(valor(page, "Custo total de produção")).toHaveText("R$ 16,25");
  await expect(valor(page, "Preço de venda sugerido")).toHaveCount(0);
  await expect(painel(page)).toContainText(
    "Corrija o campo “Margem de lucro desejada”.",
  );
});

test("taxas em <details> fechado, com resumo do que está em uso", async ({
  page,
}) => {
  const detalhes = page.locator("details", {
    has: page.locator("summary", { hasText: "Taxas comerciais (opcional)" }),
  });
  await expect(detalhes).not.toHaveAttribute("open");
  await expect(detalhes).not.toHaveAttribute("name");
  await detalhes.locator("summary").click();
  await page.getByLabel("Taxas comerciais").fill("10");
  await detalhes.locator("summary").click();
  await expect(detalhes).not.toHaveAttribute("open");
  await expect(detalhes.locator("summary")).toContainText("Taxas: 10%");
});

test("erro nas taxas: o resumo pede revisão mesmo com a seção fechada", async ({
  page,
}) => {
  const detalhes = page.locator("details", {
    has: page.locator("summary", { hasText: "Taxas comerciais (opcional)" }),
  });
  await detalhes.locator("summary").click();
  const taxas = page.getByLabel("Taxas comerciais");
  await taxas.fill("abc");
  await taxas.blur();
  await expect(detalhes.locator("summary")).toContainText("Revise 1 campo");
  await detalhes.locator("summary").click();
  await expect(detalhes).not.toHaveAttribute("open");
  await expect(detalhes.locator("summary")).toContainText("Revise 1 campo");
});

test("aviso de estimativa e dica de valor do trabalho com o preço", async ({
  page,
}) => {
  await preencher(page, { ...CUSTO_C1, "Margem de lucro desejada": "30" });
  await expect(painel(page)).toContainText(
    "Valores estimados com base nos dados informados. Ajuste à realidade do seu negócio; não há garantia de lucro.",
  );
  await expect(painel(page)).toContainText("Seu trabalho tem valor.");
  await expect(painel(page)).toContainText(
    "Além do material, considere o tempo dedicado e a experiência que você entrega em cada peça.",
  );
});

test("taxas abertas: rótulos e campos alinhados com a margem (T083)", async ({
  page,
}, info) => {
  const margem = page.locator("#margem");
  const taxas = page.locator("#taxas");
  await page
    .locator("summary", { hasText: "Taxas comerciais (opcional)" })
    .click();
  await taxas.fill("abc");
  await taxas.blur();
  const topo = async (l: Locator) => (await l.boundingBox())?.y ?? NaN;
  if (info.project.name === "computador") {
    // Duas colunas: mesma linha para rótulo e campo, com o resumo acima.
    expect(await topo(taxas)).toBeCloseTo(await topo(margem), 0);
    expect(await topo(page.locator("label[for=taxas]"))).toBeCloseTo(
      await topo(page.locator("label[for=margem]")),
      0,
    );
  } else {
    // Uma coluna: as taxas continuam abaixo da margem.
    expect(await topo(taxas)).toBeGreaterThan(await topo(margem));
  }
  await expect(page.locator("#taxas-erro")).toBeVisible();
});
