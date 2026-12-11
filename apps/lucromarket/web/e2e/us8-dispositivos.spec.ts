import { expect, type Page, test } from "@playwright/test";

import { areaResultado, campo, verificarAcessibilidade } from "./helpers";

// T039 — User Story 8 (spec): celular (320 e 390 px) e computador (1440 px) nos modos já
// existentes. Layout de research §16; acessibilidade de contracts/ui.md
// ("Acessibilidade"). A comparação (cenário 3) é coberta em `us4-comparar.spec.ts` (sem
// rolagem em 320 px, cenários empilhados no celular e lado a lado no computador); a troca
// de tema (cenário 5) entra com a US7.

const MODOS = ["Quanto eu lucro", "Que preço cobrar"] as const;

function modo(page: Page, nome: string) {
  return page
    .getByRole("group", { name: "Modo de cálculo" })
    .getByRole("radio", { name: nome, exact: true });
}

const ehCelular = (largura: number) => largura < 1024;

async function semRolagemHorizontal(page: Page) {
  const { rolagem, janela } = await page.evaluate(() => ({
    rolagem: document.documentElement.scrollWidth,
    janela: document.documentElement.clientWidth,
  }));
  expect(rolagem).toBeLessThanOrEqual(janela);
}

/** Estados da página em cada modo: exemplo, vazio, erro de campo. */
async function percorrerEstados(page: Page, verificar: () => Promise<void>) {
  for (const nome of MODOS) {
    await page.goto("/");
    await modo(page, nome).check();
    await verificar(); // exemplo
    await page.getByRole("button", { name: "Limpar", exact: true }).click();
    await verificar(); // vazio
    const custo = campo(page, "Custo do produto");
    await custo.fill("1.234.567,891");
    await custo.blur();
    await expect(page.locator('[aria-invalid="true"]')).toHaveCount(1);
    await verificar(); // erro
  }
}

test("cenário 1: nenhum modo nem estado exige rolagem horizontal da página", async ({
  page,
}) => {
  await percorrerEstados(page, () => semRolagemHorizontal(page));
});

test("cenário 2: uma coluna no celular com o resultado depois do formulário; duas colunas com resultado sticky a partir de 1024 px", async ({
  page,
}) => {
  await page.goto("/");
  const largura = page.viewportSize()!.width;
  const dados = page.getByRole("region", { name: "Dados da venda" });
  const resultado = areaResultado(page);
  const [caixaDados, caixaResultado] = await Promise.all([
    dados.boundingBox(),
    resultado.boundingBox(),
  ]);
  const posicao = await resultado.evaluate(
    (el) => getComputedStyle(el).position,
  );
  if (ehCelular(largura)) {
    expect(caixaResultado!.y).toBeGreaterThanOrEqual(
      caixaDados!.y + caixaDados!.height,
    );
    expect(Math.abs(caixaResultado!.x - caixaDados!.x)).toBeLessThan(1);
    expect(posicao).toBe("static");
  } else {
    expect(caixaResultado!.x).toBeGreaterThan(
      caixaDados!.x + caixaDados!.width,
    );
    expect(Math.abs(caixaResultado!.y - caixaDados!.y)).toBeLessThan(4);
    // ~ 7/12 e 5/12 (research §16).
    const proporcao =
      caixaDados!.width / (caixaDados!.width + caixaResultado!.width);
    expect(proporcao).toBeGreaterThan(0.54);
    expect(proporcao).toBeLessThan(0.62);
    expect(posicao).toBe("sticky");
    // Largura máxima ~ 1200 px: o conteúdo não encosta nas bordas em 1440 px.
    expect(caixaDados!.x).toBeGreaterThan(100);
    // Rolando dentro do formulário, o resultado fica preso no topo (`top-4`, 16 px).
    await page.evaluate((y) => window.scrollTo(0, y), caixaDados!.y + 100);
    await expect
      .poll(() => resultado.evaluate((el) => el.getBoundingClientRect().top))
      .toBe(16);
  }
});

test("rótulos dos campos alinhados à esquerda do campo nos três modos", async ({
  page,
}) => {
  // Regressão: no celular o campo é uma pilha flex, e um `self-end` no rótulo o levava
  // para a direita (achado da Phase 8).
  await page.goto("/");
  for (const nome of [...MODOS, "Comparar marketplaces"]) {
    await modo(page, nome).check();
    const desvios = await page
      .locator("form label, article label")
      .evaluateAll((rotulos) =>
        rotulos.map((l) =>
          Math.abs(
            l.getBoundingClientRect().left -
              l.parentElement!.getBoundingClientRect().left,
          ),
        ),
      );
    expect(desvios.length).toBeGreaterThan(0);
    for (const desvio of desvios) expect(desvio).toBeLessThan(1);
  }
});

/**
 * Elementos alcançáveis por Tab desde o início da página, na ordem do teclado, com a
 * posição de cada um. A troca de modo também é feita só pelo teclado (setas no rádio).
 */
async function percursoTeclado(page: Page, nome: (typeof MODOS)[number]) {
  const passos: {
    chave: string;
    x: number;
    y: number;
    contorno: boolean;
  }[] = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    if (nome === "Que preço cobrar") {
      const id = await page.evaluate(() => document.activeElement?.id);
      if (id === "modo-lucro") await page.keyboard.press("ArrowRight");
    }
    const passo = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const r = el.getBoundingClientRect();
      const estilo = getComputedStyle(el);
      return {
        chave: el.id || el.getAttribute("href") || el.textContent?.trim() || "",
        x: r.left + window.scrollX,
        y: r.top + window.scrollY,
        contorno:
          estilo.outlineStyle !== "none" && parseFloat(estilo.outlineWidth) > 0,
      };
    });
    if (!passo || passos.some((p) => p.chave === passo.chave)) break;
    passos.push(passo);
  }
  return passos;
}

test("cenário 4: só teclado alcança todos os controles na ordem visual, com foco visível", async ({
  page,
}) => {
  for (const nome of MODOS) {
    await page.goto("/");
    const passos = await percursoTeclado(page, nome);
    const chaves = passos.map((p) => p.chave);
    // Ordem do documento: marca, tema, modo (só o rádio marcado), Limpar, marketplace,
    // campos, links do rodapé.
    const esperados = [
      "/",
      "Tema escuro",
      nome === "Quanto eu lucro" ? "modo-lucro" : "modo-preco",
      "Limpar",
      "marketplace-0",
      nome === "Quanto eu lucro" ? "precoVenda" : "margem",
      "comissao-0",
      "tarifaFixa-0",
      "impostos-0",
      "custoProduto",
      "frete-0",
      "embalagem-0",
      "publicidade-0",
      "outros-0",
    ];
    expect(chaves.slice(0, esperados.length)).toEqual(esperados);
    for (const href of [
      "/perguntas-frequentes/",
      "/privacidade/",
      "/termos/",
      "https://nativcode.com.br/",
    ]) {
      expect(chaves).toContain(href);
    }
    // Ordem visual: de cima para baixo e, na mesma linha, da esquerda para a direita.
    for (let i = 1; i < passos.length; i++) {
      const [antes, agora] = [passos[i - 1]!, passos[i]!];
      const mesmaLinha = Math.abs(agora.y - antes.y) < 8;
      if (mesmaLinha) expect(agora.x).toBeGreaterThan(antes.x);
      else if (agora.y < antes.y) {
        // Só volta para cima ao passar do formulário para o resultado lateral.
        expect(ehCelular(page.viewportSize()!.width)).toBe(false);
      }
    }
    // Foco visível: o anel global (`:focus-visible`) em cada parada.
    expect(passos.filter((p) => !p.contorno).map((p) => p.chave)).toEqual([]);
  }
});

test("alvos de toque de pelo menos 44 px no celular", async ({ page }) => {
  test.skip(!ehCelular(page.viewportSize()!.width), "só no celular");
  for (const nome of MODOS) {
    await page.goto("/");
    await modo(page, nome).check();
    const pequenos = await page
      .locator("a[href], button, input, select")
      .evaluateAll((els) =>
        els
          .filter((el) => (el as HTMLElement).offsetParent !== null)
          .map((el) => {
            const r = el.getBoundingClientRect();
            return {
              chave: el.id || el.getAttribute("href") || el.textContent?.trim(),
              altura: Math.round(r.height),
              largura: Math.round(r.width),
            };
          })
          .filter((r) => r.altura < 44 || r.largura < 44),
      );
    expect(pequenos).toEqual([]);
  }
});

// O `javaScriptEnabled: false` do Playwright não liga o modo "sem scripts" do parser
// (o conteúdo do `<noscript>` fica como texto cru): a conferência é no HTML servido. As
// páginas de texto (FAQ, privacidade, termos) entram em fases posteriores.
test("sem JavaScript: <noscript> com o aviso no HTML exportado", async ({
  request,
}) => {
  const html = await (await request.get("/")).text();
  expect(html).toMatch(
    /<noscript>[^<]*<p[^>]*>A calculadora precisa de JavaScript ativado\.<\/p><\/noscript>/,
  );
});

test("axe sem violações nos dois modos", async ({ page }) => {
  for (const nome of MODOS) {
    await page.goto("/");
    await modo(page, nome).check();
    await verificarAcessibilidade(page);
  }
});
