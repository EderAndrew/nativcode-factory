import { readFile } from "node:fs/promises";

import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  anuncio,
  item,
  lerPdf,
  preencherObrigatorios,
  secao,
  verificarAcessibilidade,
} from "./helpers";

// T043 — US2: adicionar e organizar itens (spec US2, cenários 1–4; FR-009, FR-015–FR-021;
// E9; NFR-008, NFR-010, NFR-011; contracts/ui.md, "Itens"; data-model.md Removido).
// Dados fictícios.

type Acao = "Mover" | "Duplicar" | "Remover";

const lista = (page: Page) =>
  page.getByRole("list", { name: "Itens do orçamento" });
const adicionar = (page: Page) =>
  page.getByRole("button", { name: "Adicionar item", exact: true });
const descricao = (page: Page, n: number) =>
  item(page, n).getByLabel("Descrição", { exact: true });
const desfazer = (page: Page) =>
  lista(page).getByRole("button", { name: "Desfazer", exact: true });
const subtotal = (page: Page) => page.locator("#itens-subtotal");
const compacto = (t: string) => t.replace(/\s+/g, "");

/** Rótulo acessível da ação (contracts/ui.md): "Mover item N para cima" etc. */
function rotulo(acao: Acao, n: number, sentido?: "cima" | "baixo"): string {
  if (acao === "Mover") return `Mover item ${n} para ${sentido}`;
  return `${acao} item ${n}`;
}

/**
 * Executa a ação do item N pelo controle visível: os botões do item (contêiner largo) ou
 * o menu "Ações do item N" (contêiner < 520 px). Antes, marca o controle que deve ficar
 * com o foco depois de mover (o próprio botão ou o botão do menu) com `data-teste-foco`.
 */
async function agir(
  page: Page,
  acao: Acao,
  n: number,
  sentido?: "cima" | "baixo",
): Promise<void> {
  const nome = rotulo(acao, n, sentido);
  await page.evaluate(() =>
    document
      .querySelectorAll("[data-teste-foco]")
      .forEach((e) => e.removeAttribute("data-teste-foco")),
  );
  const menu = page.getByRole("button", {
    name: `Ações do item ${n}`,
    exact: true,
  });
  if (await menu.isVisible()) {
    await menu.evaluate((b) => b.setAttribute("data-teste-foco", ""));
    await menu.click();
    await page.locator(`[popover]:popover-open [aria-label="${nome}"]`).click();
    return;
  }
  const direto = page.locator(`button[aria-label="${nome}"]:visible`);
  await direto.evaluate((b) => b.setAttribute("data-teste-foco", ""));
  await direto.click();
}

/** O foco está no controle marcado por `agir`, dentro do item N. */
const focoNoControleDoItem = (page: Page, n: number) =>
  expect(item(page, n).locator("[data-teste-foco]")).toBeFocused();

/** Grava cada texto escrito na região de anúncios. */
async function gravarAnuncios(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __anuncios: string[] };
    w.__anuncios = [];
    const regiao = document.getElementById("anuncio")!;
    new MutationObserver(() => {
      const texto = regiao.textContent ?? "";
      if (texto) w.__anuncios.push(texto);
    }).observe(regiao, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
}

/** Espera o anúncio e confere que foi o único desde a última leitura. */
async function anuncioUnico(page: Page, mensagem: string): Promise<void> {
  await expect(anuncio(page)).toHaveText(mensagem);
  // Passa da espera dos anúncios de erro (500 ms): nada mais pode ser escrito.
  await page.waitForTimeout(700);
  const anuncios = await page.evaluate(() => {
    const w = window as unknown as { __anuncios: string[] };
    const lidos = w.__anuncios;
    w.__anuncios = [];
    return lidos;
  });
  expect(anuncios).toEqual([mensagem]);
}

async function preencherItem(
  page: Page,
  n: number,
  dados: {
    descricao: string;
    unidade?: string;
    quantidade?: string;
    valor: string;
  },
): Promise<void> {
  const grupo = item(page, n);
  await grupo.getByLabel("Descrição", { exact: true }).fill(dados.descricao);
  if (dados.unidade !== undefined)
    await grupo.getByLabel("Unidade", { exact: true }).fill(dados.unidade);
  if (dados.quantidade !== undefined)
    await grupo
      .getByLabel("Quantidade", { exact: true })
      .fill(dados.quantidade);
  await grupo.getByLabel("Valor unitário", { exact: true }).fill(dados.valor);
}

const descricoes = (page: Page) =>
  lista(page)
    .getByLabel("Descrição", { exact: true })
    .evaluateAll((campos) =>
      campos.map((c) => (c as HTMLTextAreaElement).value),
    );

test.describe("com a página aberta", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("cenário 1: total do item e subtotal recalculam a cada mudança", async ({
    page,
  }) => {
    await preencherItem(page, 1, {
      descricao: "Pintura",
      quantidade: "2",
      valor: "100",
    });
    await expect(item(page, 1).locator("output")).toHaveText("R$ 200,00");
    await expect(subtotal(page)).toHaveText("R$ 200,00");

    await item(page, 1).getByLabel("Quantidade", { exact: true }).fill("3");
    await expect(item(page, 1).locator("output")).toHaveText("R$ 300,00");
    await expect(subtotal(page)).toHaveText("R$ 300,00");

    await adicionar(page).click();
    await preencherItem(page, 2, { descricao: "Massa corrida", valor: "50" });
    await expect(subtotal(page)).toHaveText("R$ 350,00");
    await item(page, 2)
      .getByLabel("Valor unitário", { exact: true })
      .fill("75,50");
    await expect(item(page, 2).locator("output")).toHaveText("R$ 75,50");
    await expect(subtotal(page)).toHaveText("R$ 375,50");
  });

  test("cenário 2: adicionar, duplicar, remover e mover com foco previsível e um anúncio por ação", async ({
    page,
  }) => {
    await gravarAnuncios(page);
    await preencherItem(page, 1, { descricao: "Primeiro", valor: "10" });

    // Adicionar: foco na descrição do item novo.
    await adicionar(page).click();
    await expect(descricao(page, 2)).toBeFocused();
    await anuncioUnico(page, "Item 2 adicionado.");
    await preencherItem(page, 2, { descricao: "Segundo", valor: "20" });

    // Duplicar: cópia logo abaixo, foco na descrição da cópia.
    await agir(page, "Duplicar", 1);
    await expect(descricao(page, 2)).toBeFocused();
    await expect(descricao(page, 2)).toHaveValue("Primeiro");
    await expect
      .poll(() => descricoes(page))
      .toEqual(["Primeiro", "Primeiro", "Segundo"]);
    await anuncioUnico(page, "Item 1 duplicado.");
    await descricao(page, 2).fill("Cópia");

    // Mover: o foco fica no controle usado, que acompanha o item.
    await agir(page, "Mover", 3, "cima");
    await expect
      .poll(() => descricoes(page))
      .toEqual(["Primeiro", "Segundo", "Cópia"]);
    await focoNoControleDoItem(page, 2);
    await anuncioUnico(page, "Item 3 movido para a posição 2.");

    await agir(page, "Mover", 1, "baixo");
    await expect
      .poll(() => descricoes(page))
      .toEqual(["Segundo", "Primeiro", "Cópia"]);
    await focoNoControleDoItem(page, 2);
    await anuncioUnico(page, "Item 1 movido para a posição 2.");

    // Remover: aviso em linha no lugar do item e foco em "Desfazer".
    await agir(page, "Remover", 2);
    await expect.poll(() => descricoes(page)).toEqual(["Segundo", "Cópia"]);
    await expect(desfazer(page)).toBeFocused();
    await expect(
      lista(page).getByText("Item 2 removido.", { exact: true }),
    ).toBeVisible();
    await anuncioUnico(page, "Item 2 removido.");

    // Desfazer: volta à mesma posição, com foco na descrição.
    await desfazer(page).click();
    await expect
      .poll(() => descricoes(page))
      .toEqual(["Segundo", "Primeiro", "Cópia"]);
    await expect(descricao(page, 2)).toBeFocused();
    await expect(desfazer(page)).toHaveCount(0);
    await anuncioUnico(page, "Item restaurado.");
  });

  test("FR-018: o aviso de desfazer some na próxima mudança da lista, não ao editar", async ({
    page,
  }) => {
    await preencherItem(page, 1, { descricao: "Primeiro", valor: "10" });
    await adicionar(page).click();
    await preencherItem(page, 2, { descricao: "Segundo", valor: "20" });
    await agir(page, "Remover", 1);
    await expect(desfazer(page)).toBeVisible();

    // Editar um campo não é mudança da lista.
    await descricao(page, 1).fill("Segundo, revisto");
    await expect(desfazer(page)).toBeVisible();

    await adicionar(page).click();
    await expect(desfazer(page)).toHaveCount(0);
    await expect.poll(() => descricoes(page)).toEqual(["Segundo, revisto", ""]);
  });

  test("remover um item vazio não deixa aviso; o foco vai ao vizinho", async ({
    page,
  }) => {
    await gravarAnuncios(page);
    await preencherItem(page, 1, { descricao: "Primeiro", valor: "10" });
    await adicionar(page).click();
    await anuncioUnico(page, "Item 2 adicionado.");
    await agir(page, "Remover", 2);
    await expect(desfazer(page)).toHaveCount(0);
    await expect(descricao(page, 1)).toBeFocused();
    await anuncioUnico(page, "Item 2 removido.");
  });

  test("o primeiro item não sobe e o último não desce", async ({ page }) => {
    await adicionar(page).click();
    for (const [n, nome] of [
      [1, rotulo("Mover", 1, "cima")],
      [2, rotulo("Mover", 2, "baixo")],
    ] as const) {
      const menu = page.getByRole("button", {
        name: `Ações do item ${n}`,
        exact: true,
      });
      const comMenu = await menu.isVisible();
      if (comMenu) await menu.click();
      const botao = page.locator(`[aria-label="${nome}"]:visible`);
      await expect(botao).toHaveAttribute("aria-disabled", "true");
      await botao.click({ force: true }); // `aria-disabled`: o clique não faz nada
      await expect.poll(() => descricoes(page)).toHaveLength(2);
      if (comMenu && (await page.locator("[popover]:popover-open").count()))
        await page.keyboard.press("Escape");
    }
  });

  test("cenário 3: quantidade fracionada e unidade personalizada no PDF, com totais", async ({
    page,
  }) => {
    await preencherObrigatorios(page); // item 1: 2,5 h × R$ 120,00
    await adicionar(page).click();
    await preencherItem(page, 2, {
      descricao: "Piso cerâmico",
      unidade: "m²",
      quantidade: "2,5",
      valor: "80,00",
    });
    await adicionar(page).click();
    await preencherItem(page, 3, {
      descricao: "Rodapé",
      unidade: "m",
      quantidade: "4",
      valor: "12,50",
    });
    await expect(item(page, 2).locator("output")).toHaveText("R$ 200,00");
    await expect(subtotal(page)).toHaveText("R$ 550,00");

    // Duplicar, remover, mover: a ordem e as contas acompanham.
    await agir(page, "Duplicar", 3);
    await agir(page, "Remover", 4);
    await agir(page, "Mover", 3, "cima");
    await expect
      .poll(() => descricoes(page))
      .toEqual(["Instalação elétrica — revisão", "Rodapé", "Piso cerâmico"]);
    await expect(subtotal(page)).toHaveText("R$ 550,00");

    const download = page.waitForEvent("download");
    await page
      .locator("#previa")
      .getByRole("button", { name: "Baixar PDF" })
      .click();
    const { texto } = await lerPdf(
      await readFile(await (await download).path()),
    );
    expect(texto).toContain("2,5 m²");
    expect(texto).toContain("R$ 200,00");
    expect(texto).toContain("R$ 550,00");
    const c = compacto(texto);
    expect(c.indexOf("Rodapé")).toBeLessThan(c.indexOf("Pisocerâmico"));
  });

  test("cenário 4 (FR-020): cada item num bloco, sem rolagem horizontal", async ({
    page,
  }) => {
    for (let n = 0; n < 2; n++) await adicionar(page).click();
    await preencherItem(page, 3, {
      descricao: "Descrição longa ".repeat(10),
      unidade: "serviço",
      valor: "1.234.567,89",
    });
    const rolagem = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(rolagem).toBeLessThanOrEqual(0);
    await expect(lista(page).locator(":scope > li")).toHaveCount(3);
  });

  test("E9: com 100 itens, adicionar e duplicar ficam indisponíveis, com a explicação", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const botao = [...document.querySelectorAll("button")].find(
        (b) => b.textContent?.trim() === "Adicionar item",
      )!;
      for (let i = 0; i < 99; i++) botao.click();
    });
    await expect(lista(page).locator(":scope > li")).toHaveCount(100);
    await expect(adicionar(page)).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByText("Limite de 100 itens atingido.")).toBeVisible();
    await adicionar(page).click({ force: true });
    await expect(lista(page).locator(":scope > li")).toHaveCount(100);

    const menu = page.getByRole("button", {
      name: "Ações do item 1",
      exact: true,
    });
    if (await menu.isVisible()) await menu.click();
    const duplicar = page.locator(`[aria-label="Duplicar item 1"]:visible`);
    await expect(duplicar).toHaveAttribute("aria-disabled", "true");
    await duplicar.click({ force: true });
    await expect(lista(page).locator(":scope > li")).toHaveCount(100);
  });

  test("FR-009: a seção fechada resume a quantidade de itens e o subtotal", async ({
    page,
  }) => {
    await preencherItem(page, 1, { descricao: "Um", valor: "1.000,00" });
    await adicionar(page).click();
    await preencherItem(page, 2, {
      descricao: "Dois",
      quantidade: "2",
      valor: "1.850,00",
    });
    await adicionar(page).click(); // item vazio: não conta
    const sumario = secao(page, "Produtos e serviços").locator(
      ":scope > summary",
    );
    await sumario.click();
    await expect(sumario).toContainText("2 itens · subtotal R$ 4.700,00");
  });

  test("NFR-011: sem animação de reordenação com movimento reduzido", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => {
      const w = window as unknown as { __transicoes: number };
      w.__transicoes = 0;
      const contar = (alvo: { startViewTransition?: unknown }) => {
        const original = alvo.startViewTransition;
        if (typeof original !== "function") return;
        alvo.startViewTransition = function (
          this: unknown,
          ...args: unknown[]
        ) {
          w.__transicoes++;
          return (original as (...a: unknown[]) => unknown).apply(this, args);
        };
      };
      contar(document as never);
      contar(Element.prototype as never);
    });
    const transicoes = () =>
      page.evaluate(
        () => (window as unknown as { __transicoes: number }).__transicoes,
      );

    await preencherItem(page, 1, { descricao: "Primeiro", valor: "1" });
    await adicionar(page).click();
    await preencherItem(page, 2, { descricao: "Segundo", valor: "2" });
    await agir(page, "Mover", 2, "cima");
    await expect.poll(() => descricoes(page)).toEqual(["Segundo", "Primeiro"]);
    expect(await transicoes()).toBe(0);

    // Sem a preferência, a reordenação é animada (onde houver suporte).
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await agir(page, "Mover", 2, "cima");
    await expect.poll(() => descricoes(page)).toEqual(["Primeiro", "Segundo"]);
    expect(await transicoes()).toBeGreaterThan(0);
  });

  test("acessibilidade (axe) com 5 itens", async ({ page }) => {
    for (let n = 0; n < 4; n++) await adicionar(page).click();
    await preencherItem(page, 5, { descricao: "Quinto", valor: "5" });
    await agir(page, "Remover", 3);
    await verificarAcessibilidade(page);
  });
});

test("NFR-010: ações dos itens com pelo menos 44 × 44 px no celular", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "celular", "medido em 320 px");
  await page.goto("/");
  await adicionar(page).click();
  const controles: Locator[] = [adicionar(page)];
  const menu = page.getByRole("button", {
    name: "Ações do item 2",
    exact: true,
  });
  await expect(menu).toBeVisible();
  controles.push(menu);
  await menu.click();
  for (const nome of [
    rotulo("Mover", 2, "cima"),
    rotulo("Mover", 2, "baixo"),
    rotulo("Duplicar", 2),
    rotulo("Remover", 2),
  ]) {
    controles.push(
      page.locator(`[popover]:popover-open [aria-label="${nome}"]`),
    );
  }
  for (const controle of controles) {
    const caixa = await controle.boundingBox();
    expect(caixa).not.toBeNull();
    expect(caixa!.width).toBeGreaterThanOrEqual(44);
    expect(caixa!.height).toBeGreaterThanOrEqual(44);
  }
  // O menu cabe na tela e não cria rolagem horizontal.
  const rolagem = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(rolagem).toBeLessThanOrEqual(0);
  await verificarAcessibilidade(page);

  // Teclado: Esc fecha o menu e devolve o foco ao botão.
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
});

test("menu de ações pelo teclado: Enter entra, setas percorrem, Esc e Tab fecham", async ({
  page,
}, info) => {
  test.skip(
    info.project.name === "computador",
    "o menu só aparece abaixo de 520 px",
  );
  await page.goto("/");
  await adicionar(page).click();
  const menu = page.getByRole("button", {
    name: "Ações do item 1",
    exact: true,
  });
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  // "Mover item 1 para cima" está indisponível: o primeiro item habilitado recebe o foco.
  const aberto = page.locator("[popover]:popover-open");
  await expect(
    aberto.locator('[aria-label="Mover item 1 para baixo"]'),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(aberto.locator('[aria-label="Duplicar item 1"]')).toBeFocused();
  await page.keyboard.press("End");
  await expect(aberto.locator('[aria-label="Remover item 1"]')).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(page.locator("[popover]:popover-open")).toHaveCount(0);

  // Seta para baixo no botão também abre e entra; Tab sai e fecha.
  await page.keyboard.press("ArrowDown");
  await expect(
    aberto.locator('[aria-label="Mover item 1 para baixo"]'),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("[popover]:popover-open")).toHaveCount(0);

  // Escolher pelo teclado executa a ação e devolve o foco conforme o contrato.
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(
    aberto.locator('[aria-label="Mover item 1 para baixo"]'),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown"); // Duplicar
  await page.keyboard.press("Enter");
  await expect(lista(page).locator(":scope > li")).toHaveCount(3);
  await expect(descricao(page, 2)).toBeFocused();
});
