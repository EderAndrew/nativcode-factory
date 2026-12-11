import { expect, type Locator, type Page, test } from "@playwright/test";

import { campo, verificarAcessibilidade } from "./helpers";

// T043 — User Story 5 (spec): "Copiar resultado" nos três modos, com o texto de
// contracts/ui.md ("Resumo copiável") e o comportamento de research §12 (guia
// modern-web-guidance `copy-button`): status fora do botão e limpo depois de 3 s,
// repetição com espaço sem quebra, botão nunca desabilitado, cópia manual na falha.

const linhas = (...l: string[]) => l.join("\n");

/** Cenário REF (exemplo inicial), como em contracts/ui.md. */
const RESUMO_REF = linhas(
  "LucroMarket — Quanto eu lucro",
  "Marketplace: Mercado Livre",
  "Preço de venda: R$ 129,90",
  "Custo do produto: R$ 48,00",
  "Comissão (16,00%): R$ 20,78",
  "Tarifa fixa: R$ 4,00",
  "Impostos (6,00%): R$ 7,79",
  "Frete pago por você: R$ 12,00",
  "Embalagem: R$ 3,50",
  "Publicidade: R$ 5,00",
  "Outros custos: R$ 0,00",
  "Total de despesas: R$ 101,07",
  "Lucro líquido estimado: R$ 28,83",
  "Margem: 22,2%",
  "Preço de equilíbrio: R$ 92,95",
  "Valores ilustrativos; taxas informadas por você.",
);

/** Cenário C da spec em "Que preço cobrar" (mesmo texto do teste de domínio). */
const RESUMO_C = linhas(
  "LucroMarket — Que preço cobrar",
  "Custo do produto: R$ 40,00",
  "Margem desejada: 25,0%",
  "Comissão (16,00%): R$ 16,28",
  "Tarifa fixa: R$ 4,00",
  "Impostos (3,00%): R$ 3,05",
  "Frete pago por você: R$ 8,00",
  "Embalagem: R$ 2,00",
  "Publicidade: R$ 3,00",
  "Outros custos: R$ 0,00",
  "Preço de venda sugerido: R$ 101,78",
  "Total de despesas: R$ 76,33",
  "Lucro líquido estimado: R$ 25,45",
  "Margem efetiva: 25,0%",
  "Preço de equilíbrio: R$ 70,37",
  "Valores estimados; taxas informadas por você.",
);

/** Bloco de um cenário do Cenário E (sem impostos nem despesas além do produto). */
const blocoE = (
  nome: string,
  c: {
    comissao: string;
    valorComissao: string;
    tarifa: string;
    taxas: string;
    despesas: string;
    lucro: string;
    margem: string;
  },
) => [
  nome,
  `Comissão (${c.comissao}): ${c.valorComissao}`,
  `Tarifa fixa: ${c.tarifa}`,
  "Impostos (0,00%): R$ 0,00",
  "Frete pago por você: R$ 0,00",
  "Embalagem: R$ 0,00",
  "Publicidade: R$ 0,00",
  "Outros custos: R$ 0,00",
  `Total de taxas: ${c.taxas}`,
  `Total de despesas: ${c.despesas}`,
  `Lucro líquido estimado: ${c.lucro}`,
  `Margem: ${c.margem}`,
];

/** Cenário E da spec em "Comparar marketplaces" (mesmo texto do teste de domínio). */
const RESUMO_E = linhas(
  "LucroMarket — Comparar marketplaces",
  "Preço de venda: R$ 100,00",
  "Custo do produto: R$ 40,00",
  "",
  ...blocoE("Cenário 1 (Mercado Livre)", {
    comissao: "16,00%",
    valorComissao: "R$ 16,00",
    tarifa: "R$ 4,00",
    taxas: "R$ 20,00",
    despesas: "R$ 60,00",
    lucro: "R$ 40,00",
    margem: "40,0%",
  }),
  "",
  ...blocoE("Cenário 2 (Shopee)", {
    comissao: "20,00%",
    valorComissao: "R$ 20,00",
    tarifa: "R$ 2,00",
    taxas: "R$ 22,00",
    despesas: "R$ 62,00",
    lucro: "R$ 38,00",
    margem: "38,0%",
  }),
  "",
  "Maior lucro: Cenário 1 (Mercado Livre)",
  "Valores estimados; taxas informadas por você.",
);

const COPIADO = "Resultado copiado";
const FALHOU =
  "Não foi possível copiar. Selecione o texto abaixo e copie manualmente.";

function modo(page: Page, nome: string) {
  return page
    .getByRole("group", { name: "Modo de cálculo" })
    .getByRole("radio", { name: nome, exact: true });
}

function botaoCopiar(page: Page): Locator {
  return page.getByRole("button", { name: "Copiar resultado", exact: true });
}

function status(page: Page): Locator {
  return page.locator("#mensagem-copia");
}

async function areaDeTransferencia(page: Page): Promise<string> {
  return page.evaluate(() => navigator.clipboard.readText());
}

/** Faz `writeText` rejeitar, como um navegador que recusa a cópia. */
async function recusarCopia(page: Page) {
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, "writeText", {
      configurable: true,
      value: () =>
        Promise.reject(new DOMException("negado", "NotAllowedError")),
    });
  });
}

async function limpar(page: Page) {
  await page.getByRole("button", { name: "Limpar", exact: true }).click();
}

/** Cenário C em "Que preço cobrar", sem marketplace. */
async function preencherC(page: Page) {
  await modo(page, "Que preço cobrar").check();
  await limpar(page);
  const valores: [string, string][] = [
    ["Margem desejada", "25"],
    ["Comissão", "16"],
    ["Tarifa fixa", "4,00"],
    ["Impostos", "3"],
    ["Custo do produto", "40"],
    ["Frete pago por você", "8,00"],
    ["Embalagem", "2,00"],
    ["Publicidade", "3,00"],
  ];
  for (const [rotulo, texto] of valores) await campo(page, rotulo).fill(texto);
}

/** Cenário E em "Comparar marketplaces". */
async function preencherE(page: Page) {
  await modo(page, "Comparar marketplaces").check();
  await limpar(page);
  await campo(page, "Preço de venda").fill("100,00");
  await campo(page, "Custo do produto").fill("40,00");
  const cenario = (rotulo: string, n: number) =>
    campo(page, `${rotulo}, Cenário ${n}`);
  await cenario("Marketplace", 1).selectOption("mercado-livre");
  await cenario("Comissão", 1).fill("16");
  await cenario("Tarifa fixa", 1).fill("4,00");
  await cenario("Marketplace", 2).selectOption("shopee");
  await cenario("Comissão", 2).fill("20");
  await cenario("Tarifa fixa", 2).fill("2,00");
}

test.beforeEach(async ({ page, context }, testInfo) => {
  // A US5 pede celular (320 px) e computador; o 390 px fica com a US8.
  test.skip(testInfo.project.name === "celular-390");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
});

test('cenários 1, 4 e 8: "Quanto eu lucro" com o exemplo copia o texto do contrato, com "Valores ilustrativos"; editado, "Valores estimados"', async ({
  page,
}) => {
  await botaoCopiar(page).click();
  await expect(status(page)).toHaveText(COPIADO);
  expect(await areaDeTransferencia(page)).toBe(RESUMO_REF);

  await campo(page, "Outros custos").fill("1,00");
  await botaoCopiar(page).click();
  const texto = await areaDeTransferencia(page);
  expect(texto).toContain("\nOutros custos: R$ 1,00\n");
  expect(texto.split("\n").at(-1)).toBe(
    "Valores estimados; taxas informadas por você.",
  );

  // Sem marketplace informado, a linha "Marketplace" sai.
  await campo(page, "Marketplace").selectOption("");
  await botaoCopiar(page).click();
  expect(await areaDeTransferencia(page)).not.toContain("Marketplace:");
});

test('cenários 2 e 4: "Que preço cobrar" traz a margem desejada e o preço sugerido', async ({
  page,
}) => {
  await preencherC(page);
  await botaoCopiar(page).click();
  await expect(status(page)).toHaveText(COPIADO);
  expect(await areaDeTransferencia(page)).toBe(RESUMO_C);
});

test('cenários 3 e 4: "Comparar marketplaces" traz preço e custo uma vez, um bloco por cenário e a classificação', async ({
  page,
}) => {
  await preencherE(page);
  await botaoCopiar(page).click();
  await expect(status(page)).toHaveText(COPIADO);
  expect(await areaDeTransferencia(page)).toBe(RESUMO_E);
});

test("cenário 5: confirmação visível no role=status fora do botão, limpa depois de 3 s; cliques repetidos sem desabilitar", async ({
  page,
}) => {
  await expect(status(page)).toHaveAttribute("role", "status");
  await expect(status(page)).toBeEmpty();
  await botaoCopiar(page).click();
  await expect(status(page)).toBeVisible();
  await expect(status(page)).toHaveText(COPIADO);
  expect(await botaoCopiar(page).locator("#mensagem-copia").count()).toBe(0);
  await expect(botaoCopiar(page)).toHaveAttribute("type", "button");
  await expect(botaoCopiar(page).locator("svg")).toHaveAttribute(
    "aria-hidden",
    "true",
  );

  // A mensagem repetida recebe um espaço sem quebra (VoiceOver); o botão segue ativo.
  await botaoCopiar(page).click();
  await expect(status(page)).toHaveText(/^Resultado copiado\u00a0$/, {
    useInnerText: false,
  });
  await expect(botaoCopiar(page)).toBeEnabled();
  await expect(botaoCopiar(page)).not.toHaveAttribute("aria-disabled", "true");

  await expect(status(page)).toBeEmpty({ timeout: 5_000 });
  await verificarAcessibilidade(page);
});

test("cenário 6: cópia recusada mostra a falha e o texto selecionado e focado para cópia manual", async ({
  page,
}) => {
  await recusarCopia(page);
  await botaoCopiar(page).click();
  await expect(status(page)).toHaveText(FALHOU);
  const manual = page.getByRole("textbox", { name: "Resumo do resultado" });
  await expect(manual).toBeVisible();
  await expect(manual).toHaveJSProperty("readOnly", true);
  await expect(manual).toHaveValue(RESUMO_REF);
  await expect(manual).toBeFocused();
  const selecionado = await manual.evaluate((el: HTMLTextAreaElement) =>
    el.value.slice(el.selectionStart, el.selectionEnd),
  );
  expect(selecionado).toBe(RESUMO_REF);
  await verificarAcessibilidade(page);

  // Sem a API (contexto não seguro): a mesma falha, não um erro.
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined,
    });
  });
  await botaoCopiar(page).click();
  await expect(status(page)).toHaveText(new RegExp(`^${FALHOU}`));
  await expect(manual).toBeFocused();
});

test("cenário 7: sem resultado válido, não há botão de copiar em nenhum modo", async ({
  page,
}) => {
  await limpar(page);
  await expect(botaoCopiar(page)).toHaveCount(0);
  await campo(page, "Preço de venda").fill("100");
  await campo(page, "Custo do produto").fill("abc");
  await expect(botaoCopiar(page)).toHaveCount(0);
  await campo(page, "Custo do produto").fill("40");
  await expect(botaoCopiar(page)).toHaveCount(1);

  // "Que preço cobrar": sem margem, ou com percentuais que somam 100% ou mais.
  await modo(page, "Que preço cobrar").check();
  await expect(botaoCopiar(page)).toHaveCount(0);
  await campo(page, "Margem desejada").fill("50");
  await expect(botaoCopiar(page)).toHaveCount(1);
  await campo(page, "Comissão").fill("60");
  await expect(botaoCopiar(page)).toHaveCount(0);
  await campo(page, "Comissão").fill("");

  // "Comparar marketplaces": um cenário inválido deixa a comparação sem classificação.
  await modo(page, "Comparar marketplaces").check();
  await expect(botaoCopiar(page)).toHaveCount(1);
  await campo(page, "Frete pago por você, Cenário 2").fill("x");
  await expect(botaoCopiar(page)).toHaveCount(0);
  await campo(page, "Frete pago por você, Cenário 2").fill("");
  await campo(page, "Preço de venda").fill("");
  await expect(botaoCopiar(page)).toHaveCount(0);
});
