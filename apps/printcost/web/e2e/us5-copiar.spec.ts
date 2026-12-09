import { expect, test, type Locator, type Page } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// T042 — User Story 5 (spec 008): "Copiar resultado" (cenários 1–6), com o texto de
// contracts/ui.md ("Resumo copiável") e o comportamento do guia `copy-button`
// (research §10): status fora do botão, limpeza após 3 s, repetição com espaço sem
// quebra, botão nunca desabilitado e cópia manual na falha.

function painel(page: Page): Locator {
  return page.getByRole("region", { name: "Seu resultado" });
}

function botaoCopiar(page: Page): Locator {
  return painel(page).getByRole("button", { name: "Copiar resultado" });
}

function status(page: Page): Locator {
  return page.locator("#mensagem-copia");
}

async function preencher(page: Page, valores: Record<string, string>) {
  for (const [id, texto] of Object.entries(valores))
    await page.locator(`#${id}`).fill(texto);
}

async function abrirTaxas(page: Page) {
  await page.locator("summary", { hasText: "Taxas comerciais" }).click();
}

async function abrirAvancados(page: Page) {
  await page.locator("summary", { hasText: "Custos avançados" }).click();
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

/** Cenário C1 completo (spec), com desgaste, adicionais e taxas de 10%. */
async function preencherC1(page: Page) {
  await preencher(page, BASE_C1);
  await abrirTaxas(page);
  await preencher(page, { taxas: "10" });
  await abrirAvancados(page);
  await page
    .getByRole("checkbox", { name: "Incluir desgaste da impressora" })
    .check();
  await preencher(page, {
    valorImpressora: "2500",
    vidaUtil: "5000",
    maoDeObra: "3",
    embalagem: "2",
  });
}

/** Texto do contracts/ui.md, "Resumo copiável". */
const RESUMO_C1 = [
  "PrintCost — estimativa de custo e preço",
  "Tempo de impressão: 5 h",
  "Material consumido: 80 g",
  "Material: R$ 8,00",
  "Energia: R$ 0,75 (0,75 kWh)",
  "Desgaste da impressora: R$ 2,50",
  "Custos adicionais: R$ 5,00",
  "Custo total: R$ 16,25",
  "Preço de venda sugerido: R$ 27,09",
  "Taxas comerciais (10%): R$ 2,71",
  "Lucro estimado: R$ 8,13",
  "Margem efetiva: 30,01%",
  "Valores estimados com base nos dados informados.",
].join("\n");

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

test.beforeEach(async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
});

test("cenário 1 (C1): o texto copiado é o do contrato, com preço", async ({
  page,
}) => {
  await preencherC1(page);
  await botaoCopiar(page).click();
  await expect(status(page)).toHaveText("Resultado copiado");
  expect(await areaDeTransferencia(page)).toBe(RESUMO_C1);
});

test("cenário 2: sem margem, o texto tem só o custo e nenhum preço, lucro ou margem", async ({
  page,
}) => {
  await preencher(page, { ...BASE_C1, margem: "" });
  await botaoCopiar(page).click();
  await expect(status(page)).toHaveText("Resultado copiado");
  const texto = await areaDeTransferencia(page);
  expect(texto).toContain("Custo total: R$ 8,75");
  expect(texto).toContain("Preço de venda: informe a margem para calcular");
  expect(texto).not.toContain("Preço de venda sugerido");
  expect(texto).not.toContain("Lucro");
  expect(texto).not.toContain("Margem efetiva");
});

test("cenário 3: componentes sem dados aparecem como não considerados, não R$ 0,00", async ({
  page,
}) => {
  await preencher(page, {
    precoRolo: "100",
    pesoRolo: "1000",
    consumo: "80",
    margem: "30",
  });
  await botaoCopiar(page).click();
  await expect(status(page)).toHaveText("Resultado copiado");
  const texto = await areaDeTransferencia(page);
  expect(texto).toMatch(/^Energia: não considerada$/m);
  expect(texto).toMatch(/^Desgaste da impressora: não considerado$/m);
  expect(texto).not.toMatch(/^Energia: R\$ 0,00/m);
  expect(texto).not.toMatch(/^Desgaste da impressora: R\$ 0,00/m);
  expect(texto).not.toContain("Tempo de impressão");
});

test("cenário 3: energia incompleta diz o que falta (contracts/ui.md)", async ({
  page,
}) => {
  await preencher(page, { ...BASE_C1, tarifa: "" });
  await botaoCopiar(page).click();
  await expect(status(page)).toHaveText("Resultado copiado");
  const texto = await areaDeTransferencia(page);
  expect(texto).toMatch(/^Energia: não considerada \(falta a tarifa\)$/m);
  expect(texto).toContain("Custo total: R$ 8,00");
});

test("cenário 4: confirmação visível, no role=status fora do botão, e limpa depois", async ({
  page,
}) => {
  await preencherC1(page);
  await expect(status(page)).toHaveAttribute("role", "status");
  await expect(status(page)).toBeEmpty();
  await botaoCopiar(page).click();
  await expect(status(page)).toBeVisible();
  await expect(status(page)).toHaveText("Resultado copiado");
  expect(await botaoCopiar(page).locator("#mensagem-copia").count()).toBe(0);
  await expect(status(page)).toBeEmpty({ timeout: 5_000 });
  await verificarAcessibilidade(page);
});

test("cliques repetidos reiniciam a mensagem sem desabilitar o botão", async ({
  page,
}) => {
  await preencherC1(page);
  await botaoCopiar(page).click();
  await expect(status(page)).toHaveText("Resultado copiado");
  await expect(botaoCopiar(page)).toBeEnabled();
  await botaoCopiar(page).click();
  // A mensagem repetida recebe um espaço sem quebra (VoiceOver).
  await expect(status(page)).toHaveText(/^Resultado copiado\u00a0$/, {
    useInnerText: false,
  });
  await expect(botaoCopiar(page)).toBeEnabled();
  await expect(botaoCopiar(page)).not.toHaveAttribute("aria-disabled", "true");
});

test("cenário 5: cópia recusada mostra a falha e o texto selecionado para cópia manual", async ({
  page,
}) => {
  await preencherC1(page);
  await recusarCopia(page);
  await botaoCopiar(page).click();
  await expect(status(page)).toHaveText(
    "Não foi possível copiar. Selecione o texto abaixo e copie manualmente.",
  );
  const manual = painel(page).getByRole("textbox", {
    name: "Resumo do resultado",
  });
  await expect(manual).toBeVisible();
  await expect(manual).toHaveJSProperty("readOnly", true);
  await expect(manual).toHaveValue(RESUMO_C1);
  await expect(manual).toBeFocused();
  const selecionado = await manual.evaluate((el: HTMLTextAreaElement) =>
    el.value.slice(el.selectionStart, el.selectionEnd),
  );
  expect(selecionado).toBe(RESUMO_C1);
  // Operável por teclado: o foco volta ao botão com Shift+Tab e o texto segue ali.
  await page.keyboard.press("Shift+Tab");
  await expect(botaoCopiar(page)).toBeFocused();
  await verificarAcessibilidade(page);
});

test("cenário 6: sem custo total, a ação de copiar não existe", async ({
  page,
}) => {
  await expect(botaoCopiar(page)).toHaveCount(0);
  await preencher(page, { precoRolo: "100", pesoRolo: "1000" });
  await expect(botaoCopiar(page)).toHaveCount(0);
  await preencher(page, { consumo: "80" });
  await expect(botaoCopiar(page)).toBeVisible();
  await preencher(page, { consumo: "abc" });
  await expect(botaoCopiar(page)).toHaveCount(0);
});
