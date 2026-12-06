import { expect, test, type Locator, type Page } from "@playwright/test";

import { CAMPOS, preencherObrigatorios } from "./helpers";

// US5 — usar pelo celular (spec US5, FR-044; contracts/ui.md "Layout"). Só no projeto
// `celular` (320 × 640). Dados fictícios.

const previa = (page: Page) => page.locator("#previa");
const barra = (page: Page) =>
  page.getByRole("region", { name: "Ações do recibo" });
const documento = (page: Page) =>
  page.getByRole("article", { name: "Documento do recibo" });

async function semRolagemHorizontal(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

/** Zoom de texto de 200% (WCAG 1.4.4), como no Precifica. */
async function textoA200(page: Page): Promise<void> {
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
}

/** `alvo` está inteiro acima da barra fixa (ou a barra não está visível). */
async function naoCoberto(page: Page, alvo: Locator): Promise<void> {
  const caixa = await alvo.boundingBox();
  expect(caixa).not.toBeNull();
  if (!(await barra(page).isVisible())) return;
  const topoBarra = (await barra(page).boundingBox())!.y;
  expect(caixa!.y + caixa!.height).toBeLessThanOrEqual(topoBarra);
}

const longo = (n: number) => "Mw".repeat(n).slice(0, n);

test.beforeEach(async ({ page }, info) => {
  test.skip(
    info.project.name !== "celular",
    "layout de uma coluna: só no projeto celular",
  );
  await page.goto("/");
});

test("sem rolagem horizontal: no início, com erros e com textos longos", async ({
  page,
}) => {
  await semRolagemHorizontal(page);

  await previa(page).getByRole("button", { name: "Baixar PDF" }).click();
  await expect(page.locator(CAMPOS.emitenteNome)).toBeFocused();
  await semRolagemHorizontal(page);

  await preencherObrigatorios(page, { descricao: longo(300) });
  await page.locator(CAMPOS.emitenteNome).fill(longo(120));
  await page.locator(CAMPOS.pagadorNome).fill(longo(120));
  await page.locator(CAMPOS.emitenteDocumento).fill("12.ABC.345/01DE-35");
  await page.locator(CAMPOS.valor).fill("999.999.999,99");
  await page.locator(CAMPOS.cidade).fill(longo(60));
  await page.locator(CAMPOS.numero).fill(longo(20));
  await page.locator(CAMPOS.numero).blur();
  await semRolagemHorizontal(page);
  await previa(page).scrollIntoViewIfNeeded();
  await semRolagemHorizontal(page);
});

test("“Ver prévia” no bloco 02 leva à prévia com foco, numa ação", async ({
  page,
}) => {
  const link = page
    .locator("section[aria-labelledby=secao-pagamento]")
    .getByRole("link", { name: "Ver prévia" });
  await link.click();
  await expect(previa(page)).toBeFocused();
  await expect(previa(page)).toBeInViewport();
  expect(new URL(page.url()).hash).toBe("");
});

test("barra fixa: só enquanto a prévia não aparece e nunca sobre o campo em foco", async ({
  page,
}) => {
  await expect(barra(page)).toBeVisible();
  await expect(
    barra(page).getByRole("button", { name: "Baixar PDF" }),
  ).toBeVisible();

  // Com foco num campo, a barra sai (teclado virtual, campo e mensagem livres).
  const nome = page.locator(CAMPOS.emitenteNome);
  await nome.focus();
  await expect(barra(page)).toBeHidden();
  await nome.blur();
  await expect(barra(page)).toBeVisible();

  // Prévia visível: a barra sai.
  await previa(page).scrollIntoViewIfNeeded();
  await expect(barra(page)).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(barra(page)).toBeVisible();

  // "Ver prévia" da barra.
  await barra(page).getByRole("link", { name: "Ver prévia" }).click();
  await expect(previa(page)).toBeFocused();
  await expect(barra(page)).toBeHidden();
});

test("com erros, a barra não cobre o campo inválido nem a mensagem", async ({
  page,
}) => {
  await barra(page).getByRole("button", { name: "Baixar PDF" }).click();
  const nome = page.locator(CAMPOS.emitenteNome);
  await expect(nome).toBeFocused();
  await expect(barra(page)).toBeHidden();
  const mensagem = page.getByText("Informe o nome de quem recebeu.");
  await expect(mensagem).toBeVisible();
  await naoCoberto(page, nome);
  await naoCoberto(page, mensagem);

  // Percorrendo os campos pelo teclado, cada um e a mensagem ficam livres.
  for (const seletor of [CAMPOS.pagadorNome, CAMPOS.valor, CAMPOS.descricao]) {
    await page.locator(seletor).focus();
    await expect(barra(page)).toBeHidden();
    await naoCoberto(page, page.locator(seletor));
  }

  // No fim da página a prévia aparece: a barra sai e a última nota fica livre.
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  await expect(barra(page)).toBeHidden();
  await expect(
    page.getByText("Este recibo não substitui a nota fiscal", { exact: false }),
  ).toBeInViewport();
});

test("texto a 200%: campos e prévia sem rolagem horizontal, documento inteiro visível", async ({
  page,
}) => {
  await textoA200(page);
  await semRolagemHorizontal(page);
  await preencherObrigatorios(page);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await semRolagemHorizontal(page);

  await page.getByRole("link", { name: "Ver prévia" }).first().click();
  await semRolagemHorizontal(page);
  const doc = documento(page);
  const caixa = (await doc.boundingBox())!;
  const largura = page.viewportSize()!.width;
  expect(caixa.x).toBeGreaterThanOrEqual(0);
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(largura);
  // Nada cortado dentro da folha: conteúdo cabe na largura e na altura dela.
  const corte = await doc.evaluate((el) => ({
    largura: el.scrollWidth - el.clientWidth,
    altura: el.scrollHeight - el.clientHeight,
  }));
  expect(corte.largura).toBeLessThanOrEqual(0);
  expect(corte.altura).toBeLessThanOrEqual(0);
  const assinatura = doc.getByText("Assinatura do emitente");
  const caixaAssinatura = (await assinatura.boundingBox())!;
  expect(caixaAssinatura.y + caixaAssinatura.height).toBeLessThanOrEqual(
    caixa.y + caixa.height,
  );
});

test("PDF gerado pelo celular, pela barra fixa", async ({ page }) => {
  await preencherObrigatorios(page);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(barra(page)).toBeVisible();

  const download = page.waitForEvent("download");
  await barra(page).getByRole("button", { name: "Baixar PDF" }).click();
  const arquivo = await download;
  expect(arquivo.suggestedFilename()).toMatch(
    /^recibo-\d{4}-\d{2}-\d{2}\.pdf$/,
  );
  await expect(page.locator("p[role=status]")).toHaveText("PDF gerado.");
});
