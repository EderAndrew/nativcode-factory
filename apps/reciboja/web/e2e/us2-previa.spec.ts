import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import { CAMPOS, preencherObrigatorios, textoDoPdf } from "./helpers";

// US2 — visualizar o recibo (spec US2, FR-038–FR-042; contracts/documento.md "Dados de
// exemplo"). Dados fictícios.

const documento = (page: Page) =>
  page.getByRole("article", { name: "Documento do recibo" });
const selo = (page: Page) =>
  page.getByText("Dados de exemplo", { exact: true });

/** Texto de um item da prévia (`data-item` no documento). */
const item = (page: Page, nome: string) =>
  documento(page).locator(`[data-item="${nome}"]`);

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("página nova: exemplos identificados pelo selo, em destaque próprio", async ({
  page,
}) => {
  await expect(selo(page)).toBeVisible();
  const doc = documento(page);
  await expect(doc).toContainText("ESTÚDIO HORIZONTE");
  await expect(doc).toContainText("Mariana Costa");
  await expect(doc).toContainText("R$ 850,00");
  await expect(doc).toContainText("Oitocentos e cinquenta reais");
  await expect(doc).toContainText(
    "Criação de identidade visual para lançamento de marca.",
  );
  await expect(doc).toContainText("Forma de pagamento: Pix");
  await expect(doc).toContainText("Curitiba, PR");
  await expect(doc).toContainText("Recibo de pagamento");
  await expect(page.getByText("1 página · Formato A4")).toBeVisible();

  // Exemplo: cor secundária e itálico (FR-040).
  const exemplo = item(page, "pagador").first();
  await expect(exemplo).toHaveAttribute("data-exemplo", "");
  await expect(exemplo).toHaveCSS("font-style", "italic");
  await expect(exemplo).toHaveCSS("color", "rgb(100, 116, 139)");
});

test("cada campo preenchido substitui o exemplo na hora", async ({ page }) => {
  const doc = documento(page);

  await page.locator(CAMPOS.emitenteNome).fill("João da Silva");
  await expect(doc).toContainText("JOÃO DA SILVA");
  await expect(doc).not.toContainText("Estúdio Horizonte");
  await expect(item(page, "emitente").first()).not.toHaveAttribute(
    "data-exemplo",
  );
  await expect(item(page, "emitente").first()).toHaveCSS(
    "font-style",
    "normal",
  );

  await page.locator(CAMPOS.pagadorNome).fill("Maria Oliveira");
  await expect(doc).toContainText("Recebi de Maria Oliveira");
  await expect(doc).not.toContainText("Mariana Costa");

  await page.locator(CAMPOS.valor).fill("1234,56");
  await expect(doc).toContainText("R$ 1.234,56");
  await expect(doc).toContainText(
    "Mil duzentos e trinta e quatro reais e cinquenta e seis centavos",
  );
  await expect(doc).toContainText(
    "(mil duzentos e trinta e quatro reais e cinquenta e seis centavos)",
  );

  await page.locator(CAMPOS.formaPagamento).selectOption("dinheiro");
  await expect(doc).toContainText("Forma de pagamento: Dinheiro");

  await page.locator(CAMPOS.descricao).fill("Aulas de violão\nem novembro.");
  await expect(doc).toContainText("referente a Aulas de violão em novembro.");
  await expect(doc).not.toContainText("identidade visual");

  await page.locator(CAMPOS.cidade).fill("Recife");
  await page.locator(CAMPOS.uf).selectOption("PE");
  await expect(doc).toContainText("Recife, PE");

  await page.locator(CAMPOS.data).fill("2026-03-09");
  await expect(doc).toContainText("9 de março de 2026");
});

test("valor inválido continua com o exemplo", async ({ page }) => {
  await page.locator(CAMPOS.valor).fill("abc");
  await expect(documento(page)).toContainText("R$ 850,00");
  await expect(item(page, "valor").first()).toHaveAttribute("data-exemplo", "");
});

test("opcionais vazios não aparecem nem deixam rótulo", async ({ page }) => {
  const doc = documento(page);
  await expect(doc).not.toContainText("CPF");
  await expect(doc).not.toContainText("CNPJ");
  await expect(doc).not.toContainText("Nº");
  await expect(doc.locator("img")).toHaveCount(0);

  await page.locator(CAMPOS.emitenteDocumento).fill("529.982.247-25");
  await page.locator(CAMPOS.numero).fill("007");
  await expect(doc).toContainText("CPF 529.982.247-25");
  await expect(doc).toContainText("Nº 007");

  await page.locator(CAMPOS.numero).fill("");
  await expect(doc).not.toContainText("Nº");
});

test("o selo some quando todos os obrigatórios ficam válidos", async ({
  page,
}) => {
  await preencherObrigatorios(page, { valor: "10" });
  await expect(selo(page)).toHaveCount(0);
  await expect(documento(page).locator("[data-exemplo]")).toHaveCount(0);

  await page.locator(CAMPOS.cidade).fill("");
  await expect(selo(page)).toBeVisible();
});

test("o PDF baixado tem os mesmos blocos e textos da prévia", async ({
  page,
}) => {
  await preencherObrigatorios(page, {
    descricao: "Manutenção do jardim\ne poda das árvores",
  });
  await page.locator(CAMPOS.pagadorDocumento).fill("11.222.333/0001-81");
  await page.locator(CAMPOS.numero).fill("042");

  const blocos = await documento(page)
    .locator("[data-bloco]")
    .evaluateAll((els) =>
      els.map((el) => ({
        bloco: el.getAttribute("data-bloco") ?? "",
        texto: (el as HTMLElement).innerText,
      })),
    );
  expect(blocos.map((b) => b.bloco)).toEqual([
    "cabecalho",
    "titulo",
    "localData",
    "valor",
    "partes",
    "declaracao",
    "referente",
    "assinatura",
  ]);

  const download = page.waitForEvent("download");
  await page
    .locator("#previa")
    .getByRole("button", { name: "Baixar PDF" })
    .click();
  const caminho = await (await download).path();
  const pdf = await textoDoPdf(await readFile(caminho));

  // Quebras de linha diferem entre o navegador e o PDF; conteúdo e ordem, não
  // (research §6). Compara sem espaços em branco.
  const semEspaco = (t: string) => t.replace(/\s+/g, "");
  const textoPdf = semEspaco(pdf);
  let posicao = 0;
  for (const { bloco, texto } of blocos) {
    const trecho = semEspaco(texto);
    const achado = textoPdf.indexOf(trecho, posicao);
    expect(
      achado,
      `bloco "${bloco}" no PDF, na ordem: ${texto}`,
    ).toBeGreaterThanOrEqual(posicao);
    posicao = achado + trecho.length;
  }
  // E nada além disso no PDF.
  expect(posicao).toBe(textoPdf.length);
});
