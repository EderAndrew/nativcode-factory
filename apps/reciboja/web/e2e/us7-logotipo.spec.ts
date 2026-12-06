import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { expect, test, type Page } from "@playwright/test";

import {
  imagensDoPdf,
  preencherObrigatorios,
  verificarAcessibilidade,
} from "./helpers";

// US7 — personalizar com logotipo (spec US7, E17, E18; FR-028–FR-036, FR-051;
// research §4; contracts/ui.md "Campos" e "Erros e mensagens"). Fixtures em
// e2e/fixtures/ (T044); o arquivo de 3 MB é gerado aqui.

const fixture = (nome: string) =>
  fileURLToPath(new URL(`./fixtures/${nome}`, import.meta.url));

const MENSAGENS = {
  formato: "Este arquivo não é PNG, JPEG nem WebP.",
  tamanho: "O arquivo tem mais de 2 MB. Escolha uma imagem menor.",
  dimensoes: "A imagem é grande demais (máximo de 6000 px de lado).",
  corrompido: "Não foi possível abrir esta imagem. Tente outro arquivo.",
} as const;

/** Lado maior × lado menor de cada fixture válida (proporção de origem). */
const VALIDAS = {
  "transparente.png": { largura: 300, altura: 120 },
  "foto.jpg": { largura: 400, altura: 300 },
  "logo.webp": { largura: 400, altura: 300 },
  "largo.png": { largura: 1200, altura: 40 },
  "alto.png": { largura: 40, altura: 800 },
} as const;

const controle = (page: Page) => page.locator("#logotipo");
const mensagem = (page: Page) => page.locator("#logotipo-mensagem");
const documento = (page: Page) =>
  page.getByRole("article", { name: "Documento do recibo" });
const logoNaPrevia = (page: Page) =>
  documento(page).getByRole("img", { name: "Logotipo do emitente" });
const remover = (page: Page) =>
  page.getByRole("button", { name: "Remover logotipo" });

async function escolher(page: Page, nome: string): Promise<void> {
  await controle(page).setInputFiles(fixture(nome));
}

async function baixarPdf(page: Page): Promise<Uint8Array> {
  const download = page.waitForEvent("download");
  await page
    .locator("#previa")
    .getByRole("button", { name: "Baixar PDF" })
    .click();
  return new Uint8Array(await readFile(await (await download).path()));
}

/** Tamanho do logotipo na prévia, em mm do documento (a folha tem 210 mm). */
async function logoNaPreviaEmMm(page: Page) {
  const folha = await documento(page).boundingBox();
  const img = await logoNaPrevia(page).boundingBox();
  if (!folha || !img) throw new Error("Prévia sem logotipo.");
  const mm = folha.width / 210;
  return { largura: img.width / mm, altura: img.height / mm };
}

const proporcao = (d: { largura: number; altura: number }) =>
  d.largura / d.altura;

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("controle: aceita PNG, JPEG e WebP; ajuda com formatos e limite", async ({
  page,
}) => {
  await expect(controle(page)).toHaveAttribute("type", "file");
  await expect(controle(page)).toHaveAttribute(
    "accept",
    "image/png,image/jpeg,image/webp",
  );
  await expect(page.getByText("PNG, JPEG ou WebP, até 2 MB")).toBeVisible();
  await expect(logoNaPrevia(page)).toHaveCount(0);
  await expect(remover(page)).toHaveCount(0);
});

for (const [nome, origem] of Object.entries(VALIDAS)) {
  test(`${nome}: aparece na prévia e no PDF, proporção preservada, contido em 48 × 20 mm`, async ({
    page,
  }) => {
    await escolher(page, nome);
    await expect(logoNaPrevia(page)).toBeVisible();
    await expect(mensagem(page)).toHaveText("");

    // PNG reencodado, lado maior ≤ 1000 px, mesma proporção (research §4).
    const src = await logoNaPrevia(page).getAttribute("src");
    expect(src).toMatch(/^data:image\/png;base64,/);
    const natural = await logoNaPrevia(page).evaluate((img) => ({
      largura: (img as HTMLImageElement).naturalWidth,
      altura: (img as HTMLImageElement).naturalHeight,
    }));
    expect(Math.max(natural.largura, natural.altura)).toBeLessThanOrEqual(1000);
    expect(Math.abs(proporcao(natural) / proporcao(origem) - 1)).toBeLessThan(
      0.04,
    );

    const previa = await logoNaPreviaEmMm(page);
    expect(previa.largura).toBeLessThanOrEqual(48.5);
    expect(previa.altura).toBeLessThanOrEqual(20.5);
    expect(Math.abs(proporcao(previa) / proporcao(origem) - 1)).toBeLessThan(
      0.05,
    );
    // Encosta num dos limites (contido, não encolhido à toa).
    expect(Math.max(previa.largura / 48, previa.altura / 20)).toBeGreaterThan(
      0.97,
    );

    await preencherObrigatorios(page);
    const imagens = await imagensDoPdf(await baixarPdf(page));
    expect(imagens).toHaveLength(1);
    const [pdf] = imagens as [{ largura: number; altura: number }];
    expect(pdf.largura).toBeLessThanOrEqual(48.01);
    expect(pdf.altura).toBeLessThanOrEqual(20.01);
    expect(Math.max(pdf.largura / 48, pdf.altura / 20)).toBeGreaterThan(0.99);
    expect(Math.abs(proporcao(pdf) / proporcao(origem) - 1)).toBeLessThan(0.04);
  });
}

const INVALIDOS = [
  ["logo.svg", "formato"],
  ["texto.png", "formato"],
  ["truncado.png", "corrompido"],
  ["gigante.png", "dimensoes"],
] as const;

for (const [nome, erro] of INVALIDOS) {
  test(`${nome}: recusado com o motivo; o logotipo anterior continua`, async ({
    page,
  }) => {
    await escolher(page, "transparente.png");
    await expect(logoNaPrevia(page)).toBeVisible();
    const antes = await logoNaPrevia(page).getAttribute("src");

    await escolher(page, nome);
    await expect(mensagem(page)).toHaveText(MENSAGENS[erro]);
    await expect(mensagem(page)).toHaveAttribute("role", "status");
    await expect(logoNaPrevia(page)).toHaveAttribute("src", antes!);

    // Sem logotipo anterior: continua sem.
    await page.reload();
    await escolher(page, nome);
    await expect(mensagem(page)).toHaveText(MENSAGENS[erro]);
    await expect(logoNaPrevia(page)).toHaveCount(0);
  });
}

test("arquivo de 3 MB: recusado pelo tamanho, antes de ler", async ({
  page,
}) => {
  await escolher(page, "foto.jpg");
  const antes = await logoNaPrevia(page).getAttribute("src");
  const grande = Buffer.alloc(3 * 1024 * 1024, 0);
  grande.set(await readFile(fixture("transparente.png")));
  await controle(page).setInputFiles({
    name: "grande.png",
    mimeType: "image/png",
    buffer: grande,
  });
  await expect(mensagem(page)).toHaveText(MENSAGENS.tamanho);
  await expect(logoNaPrevia(page)).toHaveAttribute("src", antes!);
});

test("uma imagem válida depois de uma recusa limpa a mensagem", async ({
  page,
}) => {
  await escolher(page, "logo.svg");
  await expect(mensagem(page)).toHaveText(MENSAGENS.formato);
  await escolher(page, "logo.webp");
  await expect(logoNaPrevia(page)).toBeVisible();
  await expect(mensagem(page)).toHaveText("");
});

test("trocar e remover atualizam a prévia e o próximo PDF", async ({
  page,
}) => {
  await preencherObrigatorios(page);

  await escolher(page, "largo.png");
  await expect(page.getByText("largo.png")).toBeVisible();
  let [pdf] = await imagensDoPdf(await baixarPdf(page));
  expect(proporcao(pdf!)).toBeGreaterThan(10);

  // Trocar: o mesmo controle, agora rotulado "Trocar".
  await expect(page.getByText("Trocar", { exact: true })).toBeVisible();
  await escolher(page, "alto.png");
  await expect(page.getByText("alto.png")).toBeVisible();
  await expect(page.getByText("largo.png")).toHaveCount(0);
  const natural = await logoNaPrevia(page).evaluate(
    (img) => (img as HTMLImageElement).naturalHeight,
  );
  expect(natural).toBe(800);
  [pdf] = await imagensDoPdf(await baixarPdf(page));
  expect(proporcao(pdf!)).toBeLessThan(0.1);

  // Remover: some da prévia e do PDF; o foco vai para o controle de arquivo.
  await remover(page).click();
  await expect(logoNaPrevia(page)).toHaveCount(0);
  await expect(remover(page)).toHaveCount(0);
  await expect(controle(page)).toBeFocused();
  expect(await imagensDoPdf(await baixarPdf(page))).toEqual([]);
});

test("acessibilidade: com logotipo e com recusa (axe)", async ({ page }) => {
  await escolher(page, "transparente.png");
  await expect(logoNaPrevia(page)).toBeVisible();
  await verificarAcessibilidade(page);

  await escolher(page, "texto.png");
  await expect(mensagem(page)).toHaveText(MENSAGENS.formato);
  await verificarAcessibilidade(page);
});
