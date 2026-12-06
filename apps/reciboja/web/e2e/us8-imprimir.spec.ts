import { expect, test, type Page } from "@playwright/test";

import { CAMPOS, preencherObrigatorios } from "./helpers";

// US8 — imprimir o recibo (spec US8; FR-058, FR-062; contracts/documento.md
// "Impressão"; contracts/ui.md "Ações e estados"; research §6). A impressão é emulada
// pela mídia `print`; `window.print` é trocado por um espião antes de a página carregar.

/** 1 mm em px CSS (96 px por polegada). */
const MM = 96 / 25.4;

const documento = (page: Page) =>
  page.getByRole("article", { name: "Documento do recibo" });
const imprimir = (page: Page) =>
  page.locator("#previa").getByRole("button", { name: "Imprimir" });
const impressoes = (page: Page) =>
  page.evaluate(() => (window as unknown as { impressoes: number }).impressoes);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { impressoes: number };
    w.impressoes = 0;
    window.print = () => {
      w.impressoes++;
    };
  });
  await page.goto("/");
});

test("na impressão só o documento aparece, em A4 (210 × 297 mm), no canto da página", async ({
  page,
}) => {
  await preencherObrigatorios(page);
  await page.emulateMedia({ media: "print" });

  const doc = documento(page);
  await expect(doc).toBeVisible();
  await expect(doc).toContainText("JOÃO DA SILVA");
  const caixa = await doc.boundingBox();
  expect(caixa).not.toBeNull();
  expect(caixa!.width).toBeCloseTo(210 * MM, 0);
  expect(caixa!.height).toBeCloseTo(297 * MM, 0);
  // Nada antes dele ocupa espaço: começa no topo e na esquerda da página (em
  // coordenadas da página, independente da rolagem).
  const posicao = await doc.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + window.scrollX, y: r.top + window.scrollY };
  });
  expect(posicao.x).toBeCloseTo(0, 0);
  expect(posicao.y).toBeCloseTo(0, 0);

  // Nenhum botão, campo, cabeçalho, título da página, texto da prévia nem selo.
  await expect(page.locator("button:visible")).toHaveCount(0);
  await expect(page.locator("a:visible")).toHaveCount(0);
  await expect(
    page.locator("input:visible, select:visible, textarea:visible"),
  ).toHaveCount(0);
  await expect(
    page.getByRole("form", { name: "Dados do recibo" }),
  ).toBeHidden();
  await expect(page.locator("header")).toBeHidden();
  await expect(page.locator("footer")).toBeHidden();
  // Nenhum título: nem o da página nem o do diálogo de limpeza (fechado).
  await expect(page.locator("h1:visible")).toHaveCount(0);
  await expect(page.getByText("Prévia do recibo")).toBeHidden();
  await expect(page.getByText("1 página · Formato A4")).toBeHidden();
  await expect(
    page.getByText("Dados de exemplo", { exact: true }),
  ).toBeHidden();
  await expect(
    page.getByText(
      "O PDF inclui apenas o recibo, sem os campos do formulário.",
    ),
  ).toBeHidden();

  // Só o documento tem altura: o conteúdo impresso cabe numa folha. Mede o `body`: no
  // celular a janela de layout cresce com a folha, mais larga que a tela.
  const altura = await page.evaluate(() => document.body.scrollHeight);
  expect(altura).toBeLessThanOrEqual(Math.ceil(297 * MM) + 1);

  // A tela volta ao normal.
  await page.emulateMedia({ media: "screen" });
  await expect(page.locator(CAMPOS.emitenteNome)).toBeVisible();
  await expect(imprimir(page)).toBeVisible();
});

test("“Imprimir” com campos inválidos não abre a impressão e mostra os erros", async ({
  page,
}) => {
  await page.locator(CAMPOS.emitenteNome).fill("João da Silva");
  await imprimir(page).click();

  expect(await impressoes(page)).toBe(0);
  await expect(page.locator(CAMPOS.pagadorNome)).toBeFocused();
  await expect(page.locator(CAMPOS.pagadorNome)).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.getByText("Informe o nome de quem pagou.")).toBeVisible();
  await expect(page.locator("#anuncio")).toHaveText(
    /^Corrija \d+ campos para gerar o recibo\.$/,
  );
  await expect(page.locator(CAMPOS.emitenteNome)).toHaveValue("João da Silva");
});

test("“Imprimir” com dados válidos abre a impressão uma vez; os dados continuam", async ({
  page,
}) => {
  await preencherObrigatorios(page);
  await page.locator(CAMPOS.numero).fill("001");
  await imprimir(page).click();

  await expect.poll(() => impressoes(page)).toBe(1);
  // Margem para uma segunda chamada, se houvesse.
  await page.waitForTimeout(300);
  expect(await impressoes(page)).toBe(1);

  await expect(page.locator(CAMPOS.emitenteNome)).toHaveValue("João da Silva");
  await expect(page.locator(CAMPOS.pagadorNome)).toHaveValue("Maria Oliveira");
  await expect(page.locator(CAMPOS.valor)).toHaveValue("850");
  await expect(page.locator(CAMPOS.numero)).toHaveValue("001");
  await expect(documento(page)).toContainText("Nº 001");
  await expect(page.getByText("Dados de exemplo", { exact: true })).toHaveCount(
    0,
  );
});
