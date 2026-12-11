import { expect, type Page, test } from "@playwright/test";

import { areaResultado, campo, verificarAcessibilidade } from "./helpers";

// T034 — User Story 2 (spec): modo "Que preço cobrar". Cenários C, C0, D, I e J da spec;
// mensagens de contracts/ui.md ("Resultado: Que preço cobrar"); troca de modo por rádios
// (research §7) e a tabela "Compartilhamento entre modos" da spec.

const ROTULOS_PRECO = {
  margem: "Margem desejada",
  comissao: "Comissão",
  tarifaFixa: "Tarifa fixa",
  impostos: "Impostos",
  custoProduto: "Custo do produto",
  frete: "Frete pago por você",
  embalagem: "Embalagem",
  publicidade: "Publicidade",
  outros: "Outros custos",
} as const;

type ValoresPreco = Partial<Record<keyof typeof ROTULOS_PRECO, string>>;

/** Preenche os campos do modo "Que preço cobrar"; os não citados ficam vazios. */
async function preencherPreco(page: Page, valores: ValoresPreco) {
  for (const [chave, rotulo] of Object.entries(ROTULOS_PRECO)) {
    await campo(page, rotulo).fill(valores[chave as keyof ValoresPreco] ?? "");
  }
}

function modo(page: Page, nome: string) {
  return page
    .getByRole("group", { name: "Modo de cálculo" })
    .getByRole("radio", { name: nome, exact: true });
}

async function irParaPreco(page: Page) {
  await modo(page, "Que preço cobrar").check();
  await expect(campo(page, "Margem desejada")).toBeVisible();
}

const CENARIO_C = {
  custoProduto: "40,00",
  comissao: "16",
  tarifaFixa: "4,00",
  impostos: "3",
  frete: "8,00",
  embalagem: "2,00",
  publicidade: "3,00",
  margem: "25",
};

test.beforeEach(async ({ page }, testInfo) => {
  // A US2 pede celular (320 px) e computador; o 390 px entra na US8.
  test.skip(testInfo.project.name === "celular-390");
  await page.goto("/");
});

test("cenários 1 e 2 (C): preço sugerido R$ 101,78 com lucro, margem, total, equilíbrio e composição", async ({
  page,
}) => {
  await irParaPreco(page);
  await preencherPreco(page, CENARIO_C);
  const area = areaResultado(page);
  const painel = area.locator(".painel-lucro");
  await expect(painel).toContainText("Preço de venda sugerido");
  await expect(painel).toContainText("R$ 101,78");
  await expect(painel).toContainText("25,0% de margem");
  await expect(painel).toContainText("por unidade");
  await expect(area).toContainText(/Lucro líquido estimado\s*R\$ 25,45/);
  await expect(area).toContainText(/Total de despesas\s*R\$ 76,33/);
  await expect(area).toContainText(/Preço de equilíbrio\s*R\$ 70,37/);
  const composicao = area.locator(".composicao");
  await expect(composicao).toContainText(/Preço de venda\s*R\$ 101,78/);
  await expect(composicao).toContainText(/Taxas da plataforma\s*− R\$ 20,28/);
  await expect(composicao).toContainText(/Impostos\s*− R\$ 3,05/);
  await expect(composicao).toContainText(/Lucro líquido\s*R\$ 25,45/);
  // Sem botão de calcular; anúncio depois de 1.000 ms estáveis (research §8).
  await expect(page.getByRole("button", { name: /calcular/i })).toHaveCount(0);
  await expect(page.locator("#anuncio-resultado")).toHaveText(
    "Preço sugerido R$ 101,78.",
  );
  await verificarAcessibilidade(page);
});

test("cenário 3 (C0): margem 0% dá o preço de equilíbrio, com o aviso", async ({
  page,
}) => {
  await irParaPreco(page);
  await preencherPreco(page, { ...CENARIO_C, margem: "0" });
  const area = areaResultado(page);
  await expect(area.locator(".painel-lucro")).toContainText("R$ 70,37");
  await expect(area.locator(".painel-lucro")).toContainText("0,0% de margem");
  await expect(area).toContainText(/Preço de equilíbrio\s*R\$ 70,37/);
  await expect(area).toContainText(
    "Você escolheu não incluir lucro: este é o preço de equilíbrio.",
  );
});

test("cenários 4, 7 e limite (D, I, J): sem preço, com a explicação", async ({
  page,
}) => {
  await irParaPreco(page);
  const area = areaResultado(page);

  await preencherPreco(page, {
    custoProduto: "40,00",
    comissao: "30",
    impostos: "20",
    margem: "50",
  });
  await expect(area).toContainText(
    "Comissão, impostos e margem desejada somam 100% ou mais. Diminua a margem ou as taxas para calcular um preço.",
  );
  await expect(area.locator(".painel")).toHaveCount(0);
  await expect(area.locator(".composicao")).toHaveCount(0);

  await preencherPreco(page, {
    custoProduto: "0,00",
    comissao: "16",
    margem: "20",
  });
  await expect(area).toContainText(
    "Informe ao menos um custo por unidade ou a tarifa fixa maior que zero para calcular um preço.",
  );
  await expect(area.locator(".painel")).toHaveCount(0);

  await preencherPreco(page, {
    custoProduto: "1000000,00",
    comissao: "50",
    margem: "49,9",
  });
  await expect(area).toContainText(
    "O preço necessário passa de R$ 1.000.000,00. Revise a margem ou as taxas.",
  );
  await expect(area.locator(".painel")).toHaveCount(0);
  await verificarAcessibilidade(page);
});

test("cenário 6: margem vazia orienta e não vale 0%; margem com 2 casas é inválida", async ({
  page,
}) => {
  await irParaPreco(page);
  const area = areaResultado(page);
  await preencherPreco(page, { ...CENARIO_C, margem: "" });
  await expect(area).toContainText(
    "Informe o custo do produto e a margem desejada para ver o preço.",
  );
  await expect(area.locator(".painel")).toHaveCount(0);

  const margem = campo(page, "Margem desejada");
  await margem.fill("25,05");
  await expect(area).toContainText(
    "Corrija os campos indicados para ver o preço.",
  );
  await margem.blur();
  await expect(margem).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Use no máximo 1 casa decimal.")).toBeVisible();
  await margem.fill("25");
  await expect(margem).not.toHaveAttribute("aria-invalid", "true");
  await expect(area.locator(".painel-lucro")).toContainText("R$ 101,78");
});

test("troca de modo: rádios com legenda, inicial no HTML, setas do teclado, cartão trocado", async ({
  page,
}) => {
  // O HTML exportado já traz o primeiro modo marcado (research §7).
  const html = await (await page.request.get("/")).text();
  const radioLucro = html.match(
    /<input[^>]*name="modo"[^>]*value="lucro"[^>]*>/,
  );
  expect(radioLucro?.[0]).toMatch(/\schecked(=""|\s|\/|>)/);

  const lucro = modo(page, "Quanto eu lucro");
  const preco = modo(page, "Que preço cobrar");
  await expect(lucro).toBeChecked();
  await expect(campo(page, "Margem desejada")).toHaveCount(0);

  await lucro.focus();
  await page.keyboard.press("ArrowRight");
  await expect(preco).toBeChecked();
  await expect(preco).toBeFocused();
  await expect(
    page.getByRole("group", { name: "Marketplace e margem" }),
  ).toBeVisible();
  await expect(
    page.getByRole("group", { name: "Marketplace e preço" }),
  ).toHaveCount(0);
  // O preço sugerido nunca vai para o campo de preço: o campo nem aparece.
  await expect(campo(page, "Preço de venda")).toHaveCount(0);
  await expect(campo(page, "Margem desejada")).toBeVisible();

  await page.keyboard.press("ArrowLeft");
  await expect(lucro).toBeChecked();
  await expect(campo(page, "Preço de venda")).toBeVisible();

  // Sem rolagem horizontal da página em 320 px.
  const rolagem = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(rolagem).toBeLessThanOrEqual(0);
  await verificarAcessibilidade(page);
});

test("compartilhamento entre modos: valores comuns preservados nas duas direções", async ({
  page,
}) => {
  // Do exemplo (lucro) para o preço: custo, marketplace, taxas e despesas iguais.
  await irParaPreco(page);
  await expect(campo(page, "Custo do produto")).toHaveValue("48,00");
  await expect(campo(page, "Comissão")).toHaveValue("16,00");
  await expect(campo(page, "Frete pago por você")).toHaveValue("12,00");
  await expect(page.getByLabel("Marketplace", { exact: true })).toHaveValue(
    "mercado-livre",
  );
  await expect(campo(page, "Margem desejada")).toHaveValue("");

  // Mudanças no preço aparecem no lucro; o preço de venda digitado continua lá.
  await campo(page, "Custo do produto").fill("50,00");
  await campo(page, "Margem desejada").fill("20");
  await expect(areaResultado(page).locator(".painel-lucro")).toContainText(
    "Preço de venda sugerido",
  );
  await modo(page, "Quanto eu lucro").check();
  await expect(campo(page, "Custo do produto")).toHaveValue("50,00");
  await expect(campo(page, "Preço de venda")).toHaveValue("129,90");
  await expect(campo(page, "Margem desejada")).toHaveCount(0);

  // E do lucro de volta ao preço: a margem não foi apagada.
  await campo(page, "Tarifa fixa").fill("5,00");
  await irParaPreco(page);
  await expect(campo(page, "Margem desejada")).toHaveValue("20");
  await expect(campo(page, "Tarifa fixa")).toHaveValue("5,00");
});
