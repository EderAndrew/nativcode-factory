import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import {
  anuncio,
  CAMPOS,
  contarDownloads,
  hojeNoNavegador,
  item,
  lerPdf,
  preencherObrigatorios,
  secao,
  SECOES,
  segurarFontes,
  verificarAcessibilidade,
} from "./helpers";

// T036 — US1: montar um orçamento e baixar em PDF (spec US1, cenários 1–3; FR-009,
// FR-010, FR-033, FR-044–FR-047; E31–E33; contracts/ui.md). Dados fictícios.

const botaoPdf = (page: Page) =>
  page
    .locator("#previa")
    .getByRole("button", { name: /^(Baixar PDF|Gerando PDF…)$/ });
const MENSAGEM_FALHA =
  "Não foi possível gerar o PDF. Seus dados continuam aqui.";
/** O aviso visível junto às ações (a região de anúncios repete o texto). */
const avisoFalha = (page: Page) =>
  page.locator("#previa").getByText(MENSAGEM_FALHA, { exact: true });
const compacto = (t: string) => t.replace(/\s+/g, "");

test.describe("com a página aberta", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("cenário 1: obrigatórios e um item geram o PDF com dados, contas e total", async ({
    page,
  }) => {
    await preencherObrigatorios(page);
    await expect(item(page, 1).locator("output")).toHaveText("R$ 300,00");

    const download = page.waitForEvent("download");
    await botaoPdf(page).click();
    const arquivo = await download;

    // FR-045: sem número, o nome leva a data de emissão.
    expect(arquivo.suggestedFilename()).toBe(
      `orcamento-${await hojeNoNavegador(page)}.pdf`,
    );
    const bytes = await readFile(await arquivo.path());
    expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    const { paginas, texto } = await lerPdf(bytes);
    expect(paginas).toBe(1);
    for (const trecho of [
      "Conceição Reformas Ltda.",
      "Mário Araújo",
      "Instalação elétrica — revisão",
      "2,5 h",
      "R$ 120,00",
      "R$ 300,00",
      "Página 1 de 1",
    ]) {
      expect(texto).toContain(trecho);
    }
    expect(compacto(texto)).toContain("VALORTOTAL");
    await expect(anuncio(page)).toHaveText("PDF gerado.");
  });

  test("FR-045: com número, o nome do arquivo usa o número reduzido a caracteres seguros", async ({
    page,
  }) => {
    await preencherObrigatorios(page);
    await page.locator(CAMPOS.numero).fill("ORC 12/Ação");
    const download = page.waitForEvent("download");
    await botaoPdf(page).click();
    expect((await download).suggestedFilename()).toBe(
      "orcamento-ORC-12-Acao.pdf",
    );
  });

  test("cenário 2: obrigatório vazio bloqueia, abre a seção e foca o primeiro campo", async ({
    page,
  }) => {
    const downloads = contarDownloads(page);
    // Fecha a seção 1 para conferir que o pedido a reabre.
    await secao(page, SECOES[0]).locator(":scope > summary").click();
    await expect(secao(page, SECOES[0])).not.toHaveAttribute("open");

    await botaoPdf(page).click();

    await expect(secao(page, SECOES[0])).toHaveAttribute("open");
    const nome = page.locator(CAMPOS.fornecedorNome);
    await expect(nome).toBeFocused();
    await expect(nome).toHaveAttribute("aria-invalid", "true");
    const descrita = (await nome.getAttribute("aria-describedby")) ?? "";
    await expect(page.locator(`#${descrita.split(" ").at(-1)}`)).toHaveText(
      "Informe o nome ou a razão social.",
    );
    await expect(
      secao(page, SECOES[1]).getByText("Informe o nome ou a razão social."),
    ).toBeVisible();
    await expect(page.getByText("Adicione pelo menos um item.")).toBeVisible();
    await expect(anuncio(page)).toHaveText(
      "Revise 3 campos antes de gerar o orçamento.",
    );
    // O resumo da seção indica o erro em texto (FR-009).
    await secao(page, SECOES[1]).locator(":scope > summary").click();
    await expect(
      secao(page, SECOES[1]).locator(":scope > summary"),
    ).toContainText("Revise 1 campo");

    await page.waitForTimeout(500);
    expect(downloads()).toBe(0);
  });

  test("cenário 2: valor inválido no item bloqueia e foca o campo do item", async ({
    page,
  }) => {
    await preencherObrigatorios(page);
    const valor = item(page, 1).getByLabel("Valor unitário", { exact: true });
    await valor.fill("12,345");
    await botaoPdf(page).click();
    await expect(valor).toBeFocused();
    await expect(valor).toHaveAttribute("aria-invalid", "true");
    await expect(
      item(page, 1).getByText("Use um valor como 1.234,56 ou 1234,56."),
    ).toBeVisible();
    await expect(anuncio(page)).toHaveText(
      "Revise 1 campo antes de gerar o orçamento.",
    );
  });

  test("o erro aparece ao sair do campo editado e some ao corrigir", async ({
    page,
  }) => {
    const email = page.locator(CAMPOS.fornecedorEmail);
    await expect(email).toHaveAttribute("aria-invalid", "false");
    // Sair sem editar não mostra erro.
    await page.locator(CAMPOS.fornecedorNome).focus();
    await page.locator(CAMPOS.fornecedorNome).blur();
    await expect(
      page.getByText("Informe o nome ou a razão social."),
    ).toHaveCount(0);

    await email.fill("nome@");
    await expect(
      page.getByText("Use um e-mail como nome@exemplo.com."),
    ).toHaveCount(0);
    await email.blur();
    await expect(
      page.getByText("Use um e-mail como nome@exemplo.com."),
    ).toBeVisible();
    await expect(email).toHaveAttribute("aria-invalid", "true");

    await email.fill("nome@exemplo.com");
    await expect(
      page.getByText("Use um e-mail como nome@exemplo.com."),
    ).toHaveCount(0);
    await expect(email).toHaveAttribute("aria-invalid", "false");
  });

  test("cenário 3: sem cadastro, login nem pagamento", async ({ page }) => {
    await expect(
      page.getByText(/cadastr(e-se|ar)|entrar|login|assinatura mensal/i),
    ).toHaveCount(0);
    const destinos = await page
      .locator("a[href]")
      .evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
    for (const href of destinos) {
      expect(href).not.toMatch(/login|entrar|cadastro|conta|signup/i);
    }
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
  });

  test("FR-010: seções 1–4 abertas e as demais fechadas na abertura", async ({
    page,
  }) => {
    const secoes = page.locator("details");
    const total = await secoes.count();
    expect(total).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < total; i++) {
      const nome = SECOES[i];
      if (nome === undefined) throw new Error("Seção a mais.");
      await expect(secoes.nth(i).locator(":scope > summary")).toContainText(
        nome,
      );
      if (i < 4) await expect(secoes.nth(i)).toHaveAttribute("open");
      else await expect(secoes.nth(i)).not.toHaveAttribute("open");
    }
    // Várias abertas ao mesmo tempo: fechar uma não fecha as outras.
    await secoes.nth(0).locator(":scope > summary").click();
    await expect(secoes.nth(1)).toHaveAttribute("open");
  });

  test("FR-009: resumo das seções 1–3 quando fechadas", async ({ page }) => {
    await page.locator(CAMPOS.fornecedorNome).fill("Conceição Reformas Ltda.");
    await page.locator(CAMPOS.fornecedorNomeFantasia).fill("Casa Elétrica");
    await page.locator(CAMPOS.fornecedorEmail).fill("contato@exemplo.test");
    await page.locator(CAMPOS.clienteNome).fill("Mário Araújo");
    await page.locator(CAMPOS.clienteEmail).fill("mario@exemplo.test");
    await page.locator(CAMPOS.numero).fill("ORC-001");
    await page.locator(CAMPOS.emissao).fill("2026-12-06");
    await page.locator(CAMPOS.validade).fill("15");
    await expect(page.locator(CAMPOS.vencimento)).toHaveText("21/12/2026");

    for (const nome of SECOES.slice(0, 3)) {
      await secao(page, nome).locator(":scope > summary").click();
    }
    await expect(
      secao(page, SECOES[0]).locator(":scope > summary"),
    ).toContainText("Casa Elétrica · contato@exemplo.test");
    await expect(
      secao(page, SECOES[1]).locator(":scope > summary"),
    ).toContainText("Mário Araújo · mario@exemplo.test");
    await expect(
      secao(page, SECOES[2]).locator(":scope > summary"),
    ).toContainText("Nº ORC-001 · válido até 21/12/2026");
  });

  test("acessibilidade: página inicial e com erros", async ({ page }) => {
    await verificarAcessibilidade(page);
    await botaoPdf(page).click();
    await expect(page.locator(CAMPOS.fornecedorNome)).toBeFocused();
    await verificarAcessibilidade(page);
  });
});

test.describe("estados da geração", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await preencherObrigatorios(page);
  });

  test("E31: “Gerando PDF…”, aria-busy e pedidos repetidos ignorados", async ({
    page,
  }) => {
    const downloads = contarDownloads(page);
    const liberar = await segurarFontes(page);
    const botao = botaoPdf(page);

    await botao.click();
    await expect(botao).toHaveText("Gerando PDF…");
    await expect(botao).toHaveAttribute("aria-busy", "true");
    await expect(anuncio(page)).toHaveText("Gerando PDF…");
    await botao.click();
    await botao.click();

    const download = page.waitForEvent("download");
    liberar();
    await download;
    await expect(botao).toHaveText("Baixar PDF");
    await expect(botao).toHaveAttribute("aria-busy", "false");
    await expect(anuncio(page)).toHaveText("PDF gerado.");
    await page.waitForTimeout(1000);
    expect(downloads()).toBe(1);
  });

  test("E32: falha mostra “Tentar de novo”, mantém os dados e a nova tentativa funciona", async ({
    page,
  }) => {
    const downloads = contarDownloads(page);
    await page.route("**/fontes/**", (rota) => rota.abort("failed"));

    await botaoPdf(page).click();
    await expect(avisoFalha(page)).toBeVisible();
    await expect(anuncio(page)).toHaveText(MENSAGEM_FALHA);
    await expect(botaoPdf(page)).toHaveText("Baixar PDF");
    expect(downloads()).toBe(0);
    await expect(page.locator(CAMPOS.fornecedorNome)).toHaveValue(
      "Conceição Reformas Ltda.",
    );
    await expect(
      item(page, 1).getByLabel("Valor unitário", { exact: true }),
    ).toHaveValue("120,00");

    await page.unroute("**/fontes/**");
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Tentar de novo" }).click();
    await download;
    await expect(botaoPdf(page)).toBeFocused();
    await expect(avisoFalha(page)).toHaveCount(0);
    await expect(anuncio(page)).toHaveText("PDF gerado.");
  });
});

test("E33: passados 20 s, a geração vira falha e o resultado tardio é descartado", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  await preencherObrigatorios(page);
  const downloads = contarDownloads(page);
  const liberar = await segurarFontes(page);

  await botaoPdf(page).click();
  await page.clock.runFor(100);
  await expect(botaoPdf(page)).toHaveText("Gerando PDF…");

  await page.clock.runFor(20_000);
  await expect(avisoFalha(page)).toBeVisible();
  await expect(botaoPdf(page)).toHaveText("Baixar PDF");
  await expect(botaoPdf(page)).toHaveAttribute("aria-busy", "false");

  // As fontes chegam depois do limite: nenhum download.
  liberar();
  await page.clock.runFor(2000);
  await page.waitForTimeout(1500);
  expect(downloads()).toBe(0);
  await expect(avisoFalha(page)).toBeVisible();
});
