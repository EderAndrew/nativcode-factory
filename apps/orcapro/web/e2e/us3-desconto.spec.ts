import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import {
  item,
  lerPdf,
  preencherObrigatorios,
  secao,
  verificarAcessibilidade,
} from "./helpers";

// T046 — US3: aplicar desconto e despesas adicionais (spec US3, cenários 1–4; FR-022–
// FR-026; E10–E14; contracts/ui.md, "Seções" 5 e 6). Dados fictícios.

const ajustes = (page: Page) => secao(page, "Descontos e despesas adicionais");
const tipo = (page: Page, nome: "Sem desconto" | "Percentual" | "Valor fixo") =>
  ajustes(page).getByRole("radio", { name: nome, exact: true });
const percentual = (page: Page) =>
  ajustes(page).getByLabel("Desconto (%)", { exact: true });
const fixo = (page: Page) =>
  ajustes(page).getByLabel("Desconto (R$)", { exact: true });
const despesasDescricao = (page: Page) =>
  ajustes(page).getByLabel("Descrição das despesas (opcional)", {
    exact: true,
  });
const despesasValor = (page: Page) =>
  ajustes(page).getByLabel("Valor das despesas (opcional)", { exact: true });
const linha = (page: Page, id: string) => page.locator(`#financeiro-${id}`);
const botaoPdf = (page: Page) =>
  page.locator("#previa").getByRole("button", { name: "Baixar PDF" });
const compacto = (t: string) => t.replace(/\s+/g, "");

/** Obrigatórios + itens com subtotal de R$ 4.700,00 (1 × 1.000 + 2 × 1.850). */
async function subtotal4700(page: Page): Promise<void> {
  await preencherObrigatorios(page);
  const primeiro = item(page, 1);
  await primeiro.getByLabel("Quantidade", { exact: true }).fill("1");
  await primeiro.getByLabel("Valor unitário", { exact: true }).fill("1.000,00");
  await page
    .getByRole("button", { name: "Adicionar item", exact: true })
    .click();
  const segundo = item(page, 2);
  await segundo.getByLabel("Descrição", { exact: true }).fill("Projeto");
  await segundo.getByLabel("Quantidade", { exact: true }).fill("2");
  await segundo.getByLabel("Valor unitário", { exact: true }).fill("1.850,00");
  await ajustes(page).locator(":scope > summary").click();
  await expect(linha(page, "subtotal")).toHaveText("R$ 4.700,00");
}

async function textoDoPdf(page: Page): Promise<string> {
  const download = page.waitForEvent("download");
  await botaoPdf(page).click();
  const { texto } = await lerPdf(await readFile(await (await download).path()));
  return texto;
}

test.describe("com a página aberta", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("a seção 5 começa fechada, com “Sem desconto” marcado", async ({
    page,
  }) => {
    await expect(ajustes(page)).not.toHaveAttribute("open");
    await expect(secao(page, "Condições comerciais")).not.toHaveAttribute(
      "open",
    );
    await ajustes(page).locator(":scope > summary").click();
    await expect(tipo(page, "Sem desconto")).toBeChecked();
    await expect(percentual(page)).toHaveCount(0);
    await expect(fixo(page)).toHaveCount(0);
  });

  test("cenário 1: 5% sobre R$ 4.700,00 dá − R$ 235,00 e total R$ 4.465,00, no formulário e no PDF", async ({
    page,
  }) => {
    await subtotal4700(page);
    await tipo(page, "Percentual").check();
    await percentual(page).fill("5");
    await expect(linha(page, "desconto")).toHaveText("– R$ 235,00");
    await expect(linha(page, "total")).toHaveText("R$ 4.465,00");

    // FR-009: resumo da seção fechada.
    const sumario = ajustes(page).locator(":scope > summary");
    await sumario.click();
    await expect(sumario).toContainText("Desconto 5% · total R$ 4.465,00");

    const texto = await textoDoPdf(page);
    expect(texto).toContain("R$ 4.700,00");
    expect(texto).toContain("– R$ 235,00");
    expect(texto).toContain("R$ 4.465,00");
    expect(compacto(texto)).toContain("Desconto(5%)");
  });

  test("cenário 2: desconto fixo maior que o subtotal é inválido ao sair e ao pedir o PDF", async ({
    page,
  }) => {
    await subtotal4700(page);
    await tipo(page, "Valor fixo").check();
    await fixo(page).fill("5.000,00");
    await expect(fixo(page)).toHaveAttribute("aria-invalid", "false");
    await fixo(page).blur();
    const mensagem =
      "O desconto não pode ser maior que o subtotal (R$ 4.700,00).";
    await expect(fixo(page)).toHaveAttribute("aria-invalid", "true");
    await expect(ajustes(page).getByText(mensagem)).toBeVisible();

    // E11: igual ao subtotal é aceito.
    await fixo(page).fill("4.700,00");
    await expect(fixo(page)).toHaveAttribute("aria-invalid", "false");
    await expect(linha(page, "total")).toHaveText("R$ 0,00");

    // Fechada, a seção avisa; o PDF não sai e o foco volta ao campo.
    await fixo(page).fill("4.700,01");
    const sumario = ajustes(page).locator(":scope > summary");
    await sumario.click();
    await expect(sumario).toContainText("Revise 1 campo");
    let downloads = 0;
    page.on("download", () => downloads++);
    await botaoPdf(page).click();
    await expect(fixo(page)).toBeFocused();
    await expect(page.locator("#anuncio")).toHaveText(
      "Revise 1 campo antes de gerar o orçamento.",
    );
    expect(downloads).toBe(0);
  });

  test("cenário 2: percentual acima de 100% é inválido", async ({ page }) => {
    await subtotal4700(page);
    await tipo(page, "Percentual").check();
    await percentual(page).fill("100,01");
    await percentual(page).blur();
    await expect(percentual(page)).toHaveAttribute("aria-invalid", "true");
    await expect(
      ajustes(page).getByText(
        "Use um percentual de 0 a 100, com até 2 casas decimais.",
      ),
    ).toBeVisible();
    // E10: 100% deixa o total igual às despesas.
    await percentual(page).fill("100");
    await despesasValor(page).fill("150,00");
    await expect(linha(page, "total")).toHaveText("R$ 150,00");
  });

  test("cenário 3 (E14): despesas descritas somam ao total; sem descrição, “Despesas adicionais”", async ({
    page,
  }) => {
    await subtotal4700(page);
    await despesasDescricao(page).fill("Deslocamento");
    await despesasValor(page).fill("150,00");
    await expect(page.locator("#financeiro-despesas-rotulo")).toHaveText(
      "Deslocamento",
    );
    await expect(linha(page, "despesas")).toHaveText("+ R$ 150,00");
    await expect(linha(page, "total")).toHaveText("R$ 4.850,00");

    let texto = await textoDoPdf(page);
    expect(texto).toContain("Deslocamento");
    expect(texto).toContain("+ R$ 150,00");
    expect(texto).toContain("R$ 4.850,00");

    await despesasDescricao(page).fill("");
    await expect(page.locator("#financeiro-despesas-rotulo")).toHaveText(
      "Despesas adicionais",
    );
    texto = await textoDoPdf(page);
    expect(texto).toContain("Despesas adicionais");

    // Com descrição e sem valor (ou zero), a linha não aparece.
    await despesasDescricao(page).fill("Frete");
    await despesasValor(page).fill("0");
    await expect(linha(page, "despesas")).toHaveCount(0);
    texto = await textoDoPdf(page);
    expect(texto).not.toContain("Frete");
  });

  test("cenário 4: sem desconto e sem despesas, as linhas não aparecem", async ({
    page,
  }) => {
    await subtotal4700(page);
    await expect(linha(page, "desconto")).toHaveCount(0);
    await expect(linha(page, "despesas")).toHaveCount(0);
    await expect(linha(page, "total")).toHaveText("R$ 4.700,00");
    const texto = await textoDoPdf(page);
    expect(texto).not.toContain("Desconto");
    expect(texto).not.toContain("Despesas");
    expect(texto).toContain("R$ 4.700,00");
  });

  test("E12: trocar o tipo preserva os valores, mas só o escolhido conta", async ({
    page,
  }) => {
    await subtotal4700(page);
    await tipo(page, "Percentual").check();
    await percentual(page).fill("10");
    await tipo(page, "Valor fixo").check();
    await fixo(page).fill("100,00");
    await expect(linha(page, "desconto")).toHaveText("– R$ 100,00");
    await tipo(page, "Percentual").check();
    await expect(percentual(page)).toHaveValue("10");
    await expect(linha(page, "desconto")).toHaveText("– R$ 470,00");
    await tipo(page, "Valor fixo").check();
    await expect(fixo(page)).toHaveValue("100,00");
    await tipo(page, "Sem desconto").check();
    await expect(linha(page, "desconto")).toHaveCount(0);
    await expect(linha(page, "total")).toHaveText("R$ 4.700,00");
  });

  test("E13: remover itens deixa o desconto fixo inválido, sem mudá-lo sozinho", async ({
    page,
  }) => {
    await subtotal4700(page);
    await tipo(page, "Valor fixo").check();
    await fixo(page).fill("2.000,00");
    await fixo(page).blur();
    await expect(fixo(page)).toHaveAttribute("aria-invalid", "false");

    const remover = page.locator('button[aria-label="Remover item 2"]:visible');
    const menu = page.getByRole("button", {
      name: "Ações do item 2",
      exact: true,
    });
    if (await menu.isVisible()) {
      await menu.click();
      await page
        .locator('[popover]:popover-open [aria-label="Remover item 2"]')
        .click();
    } else {
      await remover.click();
    }
    await expect(fixo(page)).toHaveValue("2.000,00");
    await expect(fixo(page)).toHaveAttribute("aria-invalid", "true");
    await expect(
      ajustes(page).getByText(
        "O desconto não pode ser maior que o subtotal (R$ 1.000,00).",
      ),
    ).toBeVisible();
  });

  test("seção 6: condições comerciais opcionais vão ao PDF e resumem a seção", async ({
    page,
  }) => {
    await preencherObrigatorios(page);
    const condicoes = secao(page, "Condições comerciais");
    const sumario = condicoes.locator(":scope > summary");
    await sumario.click();
    for (const [rotulo, valor] of [
      ["Condições de pagamento", "50% na aprovação e 50% na entrega"],
      ["Prazo de entrega ou execução", "10 dias úteis"],
      ["Garantia", "90 dias"],
      ["Observações", "Material incluso."],
    ] as const) {
      await condicoes.getByLabel(rotulo, { exact: true }).fill(valor);
    }
    await sumario.click();
    await expect(sumario).toContainText("50% na aprovação e 50% na entrega");
    const texto = await textoDoPdf(page);
    for (const trecho of [
      "50% na aprovação e 50% na entrega",
      "10 dias úteis",
      "90 dias",
      "Material incluso.",
    ])
      expect(texto).toContain(trecho);
  });

  test("acessibilidade (axe) com as seções 5 e 6 abertas e um erro", async ({
    page,
  }) => {
    await subtotal4700(page);
    await tipo(page, "Valor fixo").check();
    await fixo(page).fill("9.999,00");
    await fixo(page).blur();
    await secao(page, "Condições comerciais")
      .locator(":scope > summary")
      .click();
    await verificarAcessibilidade(page);
  });
});
