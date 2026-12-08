import { readFile } from "node:fs/promises";

import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  CAMPOS,
  contarDownloads,
  item,
  lerPdf,
  preencherObrigatorios,
  verificarAcessibilidade,
} from "./helpers";

// T048 — US4: ver a prévia enquanto preenche (spec US4, cenários 1–5; FR-035–FR-039;
// contracts/documento.md, "Prévia e impressão"; contracts/ui.md, "Prévia e exportação" e
// "Diálogos"). Dados fictícios.

const previa = (page: Page) => page.locator("#previa");
const folha = (page: Page) => page.locator("#previa-folha article");
const selo = (page: Page) => previa(page).getByText("Exemplo", { exact: true });
const contagem = (page: Page) => page.locator("#previa-paginas");
const situacao = (page: Page) => page.locator("#previa-pagina-atual");
const proxima = (escopo: Page | Locator) =>
  escopo.getByRole("button", { name: "Próxima página", exact: true });
const anterior = (escopo: Page | Locator) =>
  escopo.getByRole("button", { name: "Página anterior", exact: true });
const ampliar = (page: Page) =>
  page.getByRole("button", { name: "Ampliar pré-visualização", exact: true });
const dialogo = (page: Page) =>
  page.getByRole("dialog", { name: "Pré-visualização ampliada" });
const compacto = (t: string) => t.replace(/\s+/g, "");

async function baixarPdf(page: Page) {
  const download = page.waitForEvent("download");
  await previa(page).getByRole("button", { name: "Baixar PDF" }).click();
  return lerPdf(await readFile(await (await download).path()));
}

/** Descrições de larguras variadas: curta, longa (várias linhas) e de letras largas. */
function descricao(n: number): string {
  switch (n % 3) {
    case 0:
      return `Serviço ${n}`;
    case 1:
      return `Instalação e revisão completa do quadro de distribuição ${n}, com troca de disjuntores, identificação dos circuitos e teste de todas as tomadas`;
    default:
      return `MMMMWWWW ${n} MMMMWWWWMMMMWWWW MMMMWWWWMMMM WWWWMMMMWWWW MMMMWWWW`;
  }
}

/** Obrigatórios + `n` itens (o primeiro é o de `preencherObrigatorios`). */
async function comItens(page: Page, n: number): Promise<void> {
  await preencherObrigatorios(page);
  const adicionar = page.getByRole("button", {
    name: "Adicionar item",
    exact: true,
  });
  for (let i = 2; i <= n; i++) {
    await adicionar.click();
    const it = item(page, i);
    await it.getByLabel("Descrição", { exact: true }).fill(descricao(i));
    await it.getByLabel("Quantidade", { exact: true }).fill(String(i));
    await it.getByLabel("Valor unitário", { exact: true }).fill("99.999,99");
  }
}

/** Número de páginas anunciado em "A4 · N páginas". */
async function totalDePaginas(page: Page): Promise<number> {
  const texto = (await contagem(page).textContent()) ?? "";
  const n = /A4 · (\d+) página/.exec(texto)?.[1];
  if (!n) throw new Error(`Contagem de páginas inesperada: ${texto}`);
  return Number(n);
}

/**
 * Linhas de texto que passam da largura medida pela fonte do PDF mais a folga de 1,5%
 * (contracts/documento.md): uma linha assim transbordaria a coluna. Também confere que
 * nenhuma sai da área útil (16 a 194 mm).
 */
async function linhasTransbordando(page: Page): Promise<string[]> {
  return folha(page).evaluate((artigo) => {
    const mm = artigo.getBoundingClientRect().width / 210;
    const esquerda = artigo.getBoundingClientRect().left;
    const problemas: string[] = [];
    for (const linha of artigo.querySelectorAll<HTMLElement>(
      "[data-largura]",
    )) {
      const r = linha.getBoundingClientRect();
      const larguraMm = r.width / mm;
      const limite = Number(linha.dataset.largura) / (1 - 0.015) + 0.05;
      const inicio = (r.left - esquerda) / mm;
      const fim = (r.right - esquerda) / mm;
      if (larguraMm > limite || inicio < 15.95 || fim > 194.05) {
        problemas.push(
          `${linha.textContent} (${larguraMm.toFixed(2)} mm de ${limite.toFixed(2)}; ${inicio.toFixed(2)}–${fim.toFixed(2)})`,
        );
      }
    }
    return problemas;
  });
}

test.describe("com a página aberta", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("cenário 1: sem dados, a prévia mostra o exemplo com o selo, e o exemplo nunca vai ao PDF", async ({
    page,
  }) => {
    await expect(folha(page)).toHaveAttribute("aria-label", "Página 1 de 1");
    await expect(folha(page)).toContainText("Sofia Costa");
    await expect(selo(page)).toBeVisible();
    // O selo fica fora da folha (não é impresso nem baixado).
    await expect(folha(page).getByText("Exemplo", { exact: true })).toHaveCount(
      0,
    );
    await expect(contagem(page)).toHaveText("A4 · 1 página");

    // Pedir o PDF com o exemplo na tela valida o orçamento real: nada é baixado.
    const downloads = contarDownloads(page);
    await previa(page).getByRole("button", { name: "Baixar PDF" }).click();
    await expect(page.locator(CAMPOS.fornecedorNome)).toBeFocused();
    expect(downloads()).toBe(0);
    await expect(folha(page)).toContainText("Sofia Costa");

    // Com dados reais, o exemplo some da prévia e do PDF.
    await preencherObrigatorios(page);
    await expect(selo(page)).toHaveCount(0);
    await expect(folha(page)).not.toContainText("Sofia Costa");
    const { texto } = await baixarPdf(page);
    expect(texto).not.toContain("Sofia Costa");
    expect(texto).not.toContain("Exemplo");
    expect(texto).toContain("Conceição Reformas Ltda.");
  });

  test("cenário 2: cada alteração aparece na prévia na hora", async ({
    page,
  }) => {
    await page.locator(CAMPOS.fornecedorNome).fill("Conceição Reformas Ltda.");
    await expect(folha(page)).toContainText("Conceição Reformas Ltda.");
    await expect(selo(page)).toHaveCount(0);
    await page.locator(CAMPOS.clienteNome).fill("Mário Araújo");
    await expect(folha(page)).toContainText("Mário Araújo");
    const primeiro = item(page, 1);
    await primeiro.getByLabel("Descrição", { exact: true }).fill("Pintura");
    await primeiro
      .getByLabel("Valor unitário", { exact: true })
      .fill("1.234,56");
    await expect(folha(page)).toContainText("Pintura");
    await expect(folha(page)).toContainText("R$ 1.234,56");
    await page.locator(CAMPOS.numero).fill("ORC-77");
    await expect(folha(page)).toContainText("ORC-77");
  });

  test("cenário 3: com 40 itens, a prévia tem as páginas do PDF, com o mesmo texto, e nenhuma linha transborda", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await comItens(page, 40);
    await page.evaluate(() => document.fonts.ready);

    const total = await totalDePaginas(page);
    expect(total).toBeGreaterThan(1);
    await expect(situacao(page)).toHaveText(`Página 1 de ${total}`);
    await expect(situacao(page)).toHaveAttribute("role", "status");
    await expect(anterior(page)).toHaveAttribute("aria-disabled", "true");

    const pdf = await baixarPdf(page);
    expect(pdf.paginas).toBe(total);

    for (let n = 1; n <= total; n++) {
      await expect(folha(page)).toHaveAttribute(
        "aria-label",
        `Página ${n} de ${total}`,
      );
      await expect(situacao(page)).toHaveText(`Página ${n} de ${total}`);
      expect(compacto((await folha(page).textContent()) ?? "")).toBe(
        compacto(pdf.porPagina[n - 1] ?? ""),
      );
      expect(await linhasTransbordando(page)).toEqual([]);
      if (n < total) await proxima(page).click();
    }
    await expect(proxima(page)).toHaveAttribute("aria-disabled", "true");
    await proxima(page).click({ force: true });
    await expect(situacao(page)).toHaveText(`Página ${total} de ${total}`);
    await expect(proxima(page)).toBeFocused();

    await anterior(page).click();
    await expect(situacao(page)).toHaveText(`Página ${total - 1} de ${total}`);
  });

  test("cenário 3: a página atual se ajusta quando o número de páginas diminui", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await comItens(page, 30);
    const total = await totalDePaginas(page);
    expect(total).toBeGreaterThan(2);
    for (let n = 1; n < total; n++) await proxima(page).click();
    await expect(situacao(page)).toHaveText(`Página ${total} de ${total}`);

    // Sem as descrições longas, tudo cabe em menos páginas.
    for (let i = 2; i <= 30; i++) {
      await item(page, i)
        .getByLabel("Descrição", { exact: true })
        .fill(`Serviço ${i}`);
    }
    await expect.poll(() => totalDePaginas(page)).toBeLessThan(total);
    const menos = await totalDePaginas(page);
    await expect(folha(page)).toHaveAttribute(
      "aria-label",
      `Página ${menos} de ${menos}`,
    );
    if (menos > 1)
      await expect(situacao(page)).toHaveText(`Página ${menos} de ${menos}`);
  });

  test("cenário 4: a ampliação abre maior, navega, fecha com Esc e devolve o foco", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await comItens(page, 20);
    const total = await totalDePaginas(page);
    const larguraNaPrevia = (await folha(page).boundingBox())?.width ?? 0;

    await ampliar(page).click();
    const d = dialogo(page);
    await expect(d).toBeVisible();
    await expect(
      d.getByRole("heading", { name: "Pré-visualização ampliada" }),
    ).toBeVisible();
    const folhaAmpliada = d.locator("article");
    await expect(folhaAmpliada).toHaveAttribute(
      "aria-label",
      `Página 1 de ${total}`,
    );
    const larguraAmpliada = (await folhaAmpliada.boundingBox())?.width ?? 0;
    expect(larguraAmpliada).toBeGreaterThanOrEqual(larguraNaPrevia);

    // Os mesmos controles de página, dentro do diálogo.
    await proxima(d).click();
    await expect(folhaAmpliada).toHaveAttribute(
      "aria-label",
      `Página 2 de ${total}`,
    );
    await expect(d.getByRole("status")).toHaveText(`Página 2 de ${total}`);

    await page.keyboard.press("Escape");
    await expect(d).toHaveCount(0);
    await expect(ampliar(page)).toBeFocused();
    // A prévia continua na página vista por último.
    await expect(folha(page)).toHaveAttribute(
      "aria-label",
      `Página 2 de ${total}`,
    );

    // "Fechar" também fecha e devolve o foco.
    await ampliar(page).click();
    await dialogo(page)
      .getByRole("button", { name: "Fechar", exact: true })
      .click();
    await expect(dialogo(page)).toHaveCount(0);
    await expect(ampliar(page)).toBeFocused();
  });

  test("cenário 4: na ampliação, a folha é legível em qualquer largura de tela", async ({
    page,
  }) => {
    await ampliar(page).click();
    await expect(dialogo(page).locator("article")).toBeVisible();
    const tamanhos = await dialogo(page)
      .locator("article [data-largura]")
      .evaluateAll((linhas) =>
        linhas.map((l) => parseFloat(getComputedStyle(l).fontSize)),
      );
    // Mesmo em 320 px (com rolagem própria), o menor texto do documento (7 pt) tem pelo
    // menos 9 px e o corpo (9 pt), 12 px.
    expect(Math.min(...tamanhos)).toBeGreaterThanOrEqual(9);
    expect(Math.max(...tamanhos)).toBeGreaterThanOrEqual(12);
  });

  test("acessibilidade (axe) com a ampliação aberta", async ({ page }) => {
    await ampliar(page).click();
    await expect(dialogo(page)).toBeVisible();
    await verificarAcessibilidade(page);
  });
});

test.describe("no tema escuro", () => {
  test.use({ colorScheme: "dark" });

  test("cenário 5: o documento continua com fundo branco", async ({ page }) => {
    await page.goto("/");
    await expect(folha(page)).toHaveCSS(
      "background-color",
      "rgb(255, 255, 255)",
    );
    await expect(folha(page)).toHaveCSS("color-scheme", "light only");
    // O fundo da página é escuro, para confirmar que o tema mudou.
    const fundo = await page.evaluate(
      () => getComputedStyle(document.documentElement).backgroundColor,
    );
    expect(fundo).not.toBe("rgb(255, 255, 255)");
    await verificarAcessibilidade(page);
  });
});
