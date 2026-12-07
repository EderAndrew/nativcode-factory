import { readFile } from "node:fs/promises";

import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  anuncio,
  CAMPOS,
  item,
  lerPdf,
  preencherObrigatorios,
  verificarAcessibilidade,
} from "./helpers";

// T062 — US9: imprimir o orçamento (spec US9, cenários 1 e 2; FR-048, FR-061;
// contracts/documento.md, "Prévia e impressão"; contracts/ui.md, "Prévia e exportação").
// `window.print` é trocado por um registro: cada chamada guarda as folhas que estavam
// prontas para impressão naquele momento. Sem o `afterprint` do navegador, elas ficam no
// DOM, e `emulateMedia({ media: "print" })` mostra o que seria impresso. O `page.pdf()`
// do Chromium imprime de fato, com o CSS de impressão: dá o número de folhas e o tamanho.
// Dados fictícios.

/** Itens de descrição longa: com eles, o orçamento ocupa 3 folhas A4. */
const ITENS = 30;

const previa = (page: Page) => page.locator("#previa");
const botaoImprimir = (page: Page) =>
  previa(page).getByRole("button", { name: "Imprimir orçamento" });
const folhasImpressas = (page: Page) => page.locator(".impressao article");
const compacto = (t: string) => t.replace(/\s+/g, "");

declare global {
  interface Window {
    __impressoes: { folhas: number; imagensProntas: boolean }[];
  }
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__impressoes = [];
    window.print = () => {
      const imagens = [
        ...document.querySelectorAll<HTMLImageElement>(".impressao img"),
      ];
      window.__impressoes.push({
        folhas: document.querySelectorAll(".impressao article").length,
        imagensProntas: imagens.every((i) => i.complete && i.naturalWidth > 0),
      });
    };
  });
  await page.goto("/");
});

const impressoes = (page: Page) => page.evaluate(() => window.__impressoes);

/** Obrigatórios + `n` itens; do segundo em diante, descrições de várias linhas. */
async function comItens(page: Page, n: number): Promise<void> {
  await preencherObrigatorios(page);
  const adicionar = page.getByRole("button", {
    name: "Adicionar item",
    exact: true,
  });
  for (let i = 2; i <= n; i++) {
    await adicionar.click();
    const it = item(page, i);
    await it
      .getByLabel("Descrição", { exact: true })
      .fill(
        `Instalação e revisão completa do quadro de distribuição ${i}, com troca de disjuntores, identificação dos circuitos e teste de todas as tomadas`,
      );
    await it.getByLabel("Quantidade", { exact: true }).fill(String(i));
    await it.getByLabel("Valor unitário", { exact: true }).fill("1.234,56");
  }
  await expect(page.locator("#previa-paginas")).toHaveText("A4 · 3 páginas");
}

async function baixarPdf(page: Page) {
  const download = page.waitForEvent("download");
  await previa(page).getByRole("button", { name: "Baixar PDF" }).click();
  return lerPdf(await readFile(await (await download).path()));
}

/** Imprime de fato (Chromium, CSS de impressão) e lê o PDF resultante. */
async function imprimirEmPdf(page: Page) {
  const bytes = await page.pdf({
    preferCSSPageSize: true,
    printBackground: true,
  });
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const tarefa = getDocument({ data: new Uint8Array(bytes) });
  const pdf = await tarefa.promise;
  const tamanhos: string[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const [, , largura = 0, altura = 0] = (await pdf.getPage(n)).view;
    tamanhos.push(`${Math.round(largura)}x${Math.round(altura)}`);
  }
  await tarefa.destroy();
  return { tamanhos, ...(await lerPdf(bytes)) };
}

async function visiveis(locator: Locator): Promise<number> {
  let n = 0;
  for (const l of await locator.all()) if (await l.isVisible()) n++;
  return n;
}

test('a ação secundária fica logo depois de "Baixar PDF"', async ({ page }) => {
  const nomes = await previa(page)
    .getByRole("button")
    .evaluateAll((botoes) => botoes.map((b) => b.textContent?.trim() ?? ""));
  const pdf = nomes.indexOf("Baixar PDF");
  expect(pdf).toBeGreaterThan(-1);
  expect(nomes[pdf + 1]).toBe("Imprimir orçamento");
  await expect(botaoImprimir(page)).toBeVisible();
});

test("cenário 1: orçamento válido de 3 páginas imprime só as folhas, 3 páginas A4 com quebra entre elas", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await comItens(page, ITENS);
  await page.evaluate(() => document.fonts.ready);
  const pdf = await baixarPdf(page);
  expect(pdf.paginas).toBe(3);

  await botaoImprimir(page).click();
  // `window.print` só depois de validar e com as 3 folhas prontas (FR-048).
  await expect
    .poll(() => impressoes(page))
    .toEqual([{ folhas: 3, imagensProntas: true }]);

  // Na tela, as folhas de impressão não aparecem.
  await expect(folhasImpressas(page)).toHaveCount(3);
  expect(await visiveis(folhasImpressas(page))).toBe(0);

  await page.emulateMedia({ media: "print" });
  // Só o documento: nenhum campo, botão, título ou prévia.
  expect(await visiveis(folhasImpressas(page))).toBe(3);
  await expect(page.locator(CAMPOS.fornecedorNome)).toBeHidden();
  await expect(previa(page)).toBeHidden();
  await expect(page.locator("header").first()).toBeHidden();
  expect(await visiveis(page.getByRole("button"))).toBe(0);
  expect(await visiveis(page.getByText("Exemplo", { exact: true }))).toBe(0);

  const folhas = await folhasImpressas(page).evaluateAll((artigos) =>
    artigos.map((a) => {
      const r = a.getBoundingClientRect();
      const moldura = a.parentElement ?? a;
      return {
        rotulo: a.getAttribute("aria-label"),
        // 210 × 297 mm a 96 px/pol.
        largura: Math.round((r.width * 25.4) / 96),
        altura: Math.round((r.height * 25.4) / 96),
        quebra: getComputedStyle(moldura).breakAfter,
        fundo: getComputedStyle(a).backgroundColor,
      };
    }),
  );
  expect(folhas).toEqual([
    {
      rotulo: "Página 1 de 3",
      largura: 210,
      altura: 297,
      quebra: "page",
      fundo: "rgb(255, 255, 255)",
    },
    {
      rotulo: "Página 2 de 3",
      largura: 210,
      altura: 297,
      quebra: "page",
      fundo: "rgb(255, 255, 255)",
    },
    // A última não força uma folha em branco no fim.
    {
      rotulo: "Página 3 de 3",
      largura: 210,
      altura: 297,
      quebra: "auto",
      fundo: "rgb(255, 255, 255)",
    },
  ]);

  // A mesma paginação e o mesmo texto do PDF, página a página.
  const impresso = await imprimirEmPdf(page);
  expect(impresso.paginas).toBe(3);
  expect(impresso.tamanhos).toEqual(["595x842", "595x842", "595x842"]);
  for (let n = 0; n < 3; n++) {
    expect(compacto(impresso.porPagina[n] ?? "")).toBe(
      compacto(pdf.porPagina[n] ?? ""),
    );
  }
});

test("cenário 1: no tema escuro, a folha impressa continua branca", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await preencherObrigatorios(page);
  await botaoImprimir(page).click();
  await expect
    .poll(() => impressoes(page))
    .toEqual([{ folhas: 1, imagensProntas: true }]);
  await page.emulateMedia({ media: "print", colorScheme: "dark" });
  const folha = folhasImpressas(page);
  await expect(folha).toBeVisible();
  expect(
    await folha.evaluate((a) => [
      getComputedStyle(a).backgroundColor,
      getComputedStyle(a).color,
    ]),
  ).toEqual(["rgb(255, 255, 255)", "rgb(41, 37, 36)"]);
  const impresso = await imprimirEmPdf(page);
  expect(impresso.paginas).toBe(1);
  expect(impresso.texto).toContain("Mário Araújo");
});

test("cenário 1: com logotipo, a imagem está carregada quando a impressão abre", async ({
  page,
}) => {
  await preencherObrigatorios(page);
  await page.locator("summary", { hasText: "Personalização" }).click();
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 120;
    c.height = 60;
    const g = c.getContext("2d");
    if (g) {
      g.fillStyle = "#1d4ed8";
      g.fillRect(0, 0, 120, 60);
    }
    return c.toDataURL("image/png").split(",")[1] ?? "";
  });
  const escolha = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Enviar logotipo" }).click();
  await (
    await escolha
  ).setFiles({
    name: "logo.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await expect(page.getByAltText("Logotipo carregado")).toBeVisible();

  await botaoImprimir(page).click();
  await expect
    .poll(() => impressoes(page))
    .toEqual([{ folhas: 1, imagensProntas: true }]);
  await page.emulateMedia({ media: "print" });
  await expect(
    folhasImpressas(page).getByAltText("Logotipo do fornecedor"),
  ).toBeVisible();
});

test("cenário 2: orçamento inválido não imprime e tem a mesma validação do PDF", async ({
  page,
}) => {
  await botaoImprimir(page).click();

  const nome = page.locator(CAMPOS.fornecedorNome);
  await expect(nome).toBeFocused();
  await expect(nome).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Adicione pelo menos um item.")).toBeVisible();
  await expect(anuncio(page)).toHaveText(
    "Revise 3 campos antes de gerar o orçamento.",
  );
  expect(await impressoes(page)).toEqual([]);
  await expect(folhasImpressas(page)).toHaveCount(0);

  // Corrigido um campo, ainda inválido: nada é impresso.
  await nome.fill("Conceição Reformas Ltda.");
  await botaoImprimir(page).click();
  await expect(anuncio(page)).toHaveText(
    "Revise 2 campos antes de gerar o orçamento.",
  );
  expect(await impressoes(page)).toEqual([]);

  // Com tudo válido, imprime uma vez.
  await page.locator(CAMPOS.clienteNome).fill("Mário Araújo");
  const primeiro = item(page, 1);
  await primeiro.getByLabel("Descrição", { exact: true }).fill("Pintura");
  await primeiro.getByLabel("Quantidade", { exact: true }).fill("1");
  await primeiro.getByLabel("Valor unitário", { exact: true }).fill("100,00");
  await botaoImprimir(page).click();
  await expect
    .poll(() => impressoes(page))
    .toEqual([{ folhas: 1, imagensProntas: true }]);
});

test("depois da impressão, as folhas saem do DOM; imprimir não conta como salvar (FR-061)", async ({
  page,
}) => {
  await preencherObrigatorios(page);
  await botaoImprimir(page).click();
  await expect.poll(() => impressoes(page)).toHaveLength(1);
  await expect(folhasImpressas(page)).toHaveCount(1);

  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await expect(folhasImpressas(page)).toHaveCount(0);
  await expect(botaoImprimir(page)).toBeFocused();

  // As alterações continuam não salvas: sair da página ainda pede confirmação.
  let avisos = 0;
  page.on("dialog", (d) => {
    if (d.type() === "beforeunload") avisos++;
    void d.accept();
  });
  await page.close({ runBeforeUnload: true });
  await expect.poll(() => avisos).toBe(1);
});

test("axe: sem violações com a ação de imprimir", async ({ page }) => {
  await preencherObrigatorios(page);
  await botaoImprimir(page).click();
  await expect.poll(() => impressoes(page)).toHaveLength(1);
  await verificarAcessibilidade(page);
});
