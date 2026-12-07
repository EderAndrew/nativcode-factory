import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import {
  CAMPOS,
  item,
  lerPdf,
  preencherObrigatorios,
  secao,
  SECOES,
  verificarAcessibilidade,
} from "./helpers";

// T052 — US5: usar pelo celular (spec US5, cenários 1–3; FR-006; NFR-015;
// contracts/ui.md, "Layout"; research §16). Projetos `celular` (320 px) e
// `celular-390`; no `computador`, só a ausência da barra. Dados fictícios.

const barra = (page: Page) =>
  page.getByRole("region", { name: "Ações do orçamento" });
const previa = (page: Page) => page.locator("#previa");
const verPrevia = (page: Page) =>
  barra(page).getByRole("link", { name: "Ver prévia" });

/** Tira o foco de qualquer campo (toque numa área sem controles). */
async function soltarFoco(page: Page): Promise<void> {
  await page.getByRole("heading", { level: 1 }).click();
}

/** Elementos visíveis que passam da largura da janela (NFR-015). */
async function foraDaJanela(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const largura = document.documentElement.clientWidth;
    const problemas: string[] = [];
    if (document.documentElement.scrollWidth > largura)
      problemas.push(`scrollWidth ${document.documentElement.scrollWidth}`);
    for (const el of document.body.querySelectorAll<HTMLElement>("*")) {
      // A folha ampliada rola dentro do próprio diálogo (fora deste teste).
      if (el.closest("dialog")) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right > largura + 0.5 || r.left < -0.5) {
        const nome = `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}`;
        problemas.push(`${nome} (${r.left.toFixed(1)}–${r.right.toFixed(1)})`);
      }
    }
    return problemas;
  });
}

test.describe("no celular", () => {
  test.skip(
    ({ isMobile }) => !isMobile,
    "A barra fixa e o layout de uma coluna são do celular.",
  );

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("cenário 1: sem rolagem horizontal, do início ao PDF com três itens", async ({
    page,
  }) => {
    expect(await foraDaJanela(page)).toEqual([]);

    // Todas as seções abertas.
    for (const nome of SECOES) {
      const s = secao(page, nome);
      if ((await s.count()) === 0) continue; // seções de histórias futuras
      if ((await s.getAttribute("open")) === null)
        await s.locator(":scope > summary").click();
    }
    await preencherObrigatorios(page);
    const adicionar = page.getByRole("button", {
      name: "Adicionar item",
      exact: true,
    });
    for (const [n, descricao, valor] of [
      [2, "Troca de tomadas e interruptores da cozinha", "35,00"],
      [3, "Material elétrico", "180,00"],
    ] as const) {
      await adicionar.click();
      await item(page, n)
        .getByLabel("Descrição", { exact: true })
        .fill(descricao);
      await item(page, n)
        .getByLabel("Valor unitário", { exact: true })
        .fill(valor);
    }
    await page
      .locator(CAMPOS.fornecedorEndereco)
      .fill(
        "Avenida Engenheiro Luís Carlos Berrini, 1500, conjunto 101\nSão Paulo, SP",
      );
    expect(await foraDaJanela(page)).toEqual([]);

    // Pela barra fixa: "Baixar PDF" sem precisar rolar até a prévia.
    await soltarFoco(page);
    await expect(barra(page)).toBeVisible();
    const download = page.waitForEvent("download");
    await barra(page).getByRole("button", { name: "Baixar PDF" }).click();
    const { texto } = await lerPdf(
      await readFile(await (await download).path()),
    );
    for (const trecho of [
      "Instalação elétrica — revisão",
      "Troca de tomadas e interruptores da cozinha",
      "Material elétrico",
    ])
      expect(texto).toContain(trecho);
    expect(await foraDaJanela(page)).toEqual([]);
  });

  test("cenário 2: com um campo em foco, nenhuma barra fixa cobre o campo nem a mensagem", async ({
    page,
  }) => {
    await expect(barra(page)).toBeVisible();
    const email = page.locator(CAMPOS.fornecedorEmail);
    await email.focus();
    await expect(barra(page)).toBeHidden();
    await email.fill("sem-arroba");

    // Do campo para outro campo: a barra continua escondida, e o erro aparece.
    await page.locator(CAMPOS.fornecedorTelefone).focus();
    await expect(barra(page)).toBeHidden();
    await expect(
      page.getByText("Use um e-mail como nome@exemplo.com."),
    ).toBeVisible();
    // Nenhum outro elemento fixo visível na página.
    const fixos = await page.evaluate(
      () =>
        [...document.body.querySelectorAll<HTMLElement>("*")].filter(
          (el) =>
            getComputedStyle(el).position === "fixed" &&
            el.getBoundingClientRect().height > 0,
        ).length,
    );
    expect(fixos).toBe(0);

    // Sem campo em foco, a barra volta.
    await soltarFoco(page);
    await expect(barra(page)).toBeVisible();
  });

  test("cenário 3: “Ver prévia” rola até a prévia e põe o foco nela; com a prévia visível, a barra some", async ({
    page,
  }) => {
    await expect(barra(page)).toBeVisible();
    await expect(previa(page)).not.toBeInViewport();
    await verPrevia(page).click();
    await expect(previa(page)).toBeFocused();
    await expect(previa(page)).toBeInViewport();
    await expect(barra(page)).toBeHidden();

    // Voltar ao topo traz a barra de novo.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(barra(page)).toBeVisible();
  });

  test("a barra é compacta, fica no fim da janela e a página reserva o espaço dela", async ({
    page,
  }) => {
    const caixa = await barra(page).boundingBox();
    const janela = page.viewportSize();
    if (!caixa || !janela) throw new Error("Sem medidas.");
    expect(caixa.height).toBeLessThanOrEqual(janela.height * 0.12);
    expect(Math.round(caixa.y + caixa.height)).toBe(janela.height);
    for (const alvo of [
      barra(page).getByRole("button", { name: "Baixar PDF" }),
      verPrevia(page),
    ]) {
      const b = await alvo.boundingBox();
      expect(b?.height ?? 0).toBeGreaterThanOrEqual(44);
    }

    // Espaço reservado no fim da página, da altura da barra: o rodapé pode rolar
    // inteiro para cima dela.
    const sobra = await page.evaluate(() => {
      const rodape = document.querySelector("footer");
      if (!rodape) return -1;
      const fim = rodape.getBoundingClientRect().bottom + window.scrollY;
      return document.documentElement.scrollHeight - fim;
    });
    expect(sobra).toBeGreaterThanOrEqual(caixa.height);
  });

  test("acessibilidade (axe) com a barra visível", async ({ page }) => {
    await expect(barra(page)).toBeVisible();
    await verificarAcessibilidade(page);
  });
});

test.describe("no computador", () => {
  test.skip(({ isMobile }) => isMobile, "Só no layout de duas colunas.");

  test("não há barra fixa: a prévia fica ao lado do formulário", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(barra(page)).toBeHidden();
    await expect(previa(page)).toBeInViewport();
  });
});
