import { expect, test, type Page, type Response } from "@playwright/test";

import {
  abrir,
  rolagemHorizontal,
  textoA200,
  verificarAcessibilidade,
} from "./helpers";

// US4 — Navegar pelo celular (spec.md, cenários 1–4; contracts/ui.md, "Cabeçalho";
// research.md §6–7; NFR-005, NFR-007, NFR-009, NFR-010). O projeto `celular` tem 320 px
// e o `computador`, 1280 px.

const SECOES = ["Produtos", "Sobre", "Contato"] as const;

const ehCelular = () => test.info().project.name === "celular";
const botaoMenu = (page: Page) => page.getByRole("button", { name: "Menu" });
const navPrincipal = (page: Page) =>
  page.getByRole("navigation", { name: "Principal" });
const linkSecao = (page: Page, nome: string) =>
  navPrincipal(page).getByRole("link", { name: nome, exact: true });

/**
 * Estado "expandido" do botão Menu na árvore de acessibilidade do Chromium (o que um
 * leitor de tela recebe). O Playwright só lê `aria-expanded`; com `popovertarget` o estado
 * vem do navegador, então a leitura é pelo CDP.
 */
async function menuExpandido(page: Page): Promise<boolean | undefined> {
  const cdp = await page.context().newCDPSession(page);
  try {
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    const botao = nodes.find(
      (n) => n.role?.value === "button" && n.name?.value === "Menu",
    );
    if (!botao)
      throw new Error("botão Menu ausente da árvore de acessibilidade");
    const prop = botao.properties?.find((p) => p.name === "expanded");
    return prop === undefined ? undefined : Boolean(prop.value.value);
  } finally {
    await cdp.detach();
  }
}

/** Nome do elemento com foco e a espessura do contorno de foco. */
async function focoAtual(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return null;
    const estilo = getComputedStyle(el);
    return {
      nome: (el.getAttribute("aria-label") ?? el.textContent ?? "").trim(),
      contorno:
        estilo.outlineStyle === "none" ? 0 : parseFloat(estilo.outlineWidth),
    };
  });
}

test.describe("com JavaScript", () => {
  test.beforeEach(async ({ page }) => {
    await abrir(page);
  });

  test("forma do cabeçalho conforme a largura", async ({ page }) => {
    if (ehCelular()) {
      await expect(botaoMenu(page)).toBeVisible();
      for (const nome of SECOES)
        await expect(linkSecao(page, nome)).toBeHidden();
    } else {
      await expect(botaoMenu(page)).toBeHidden();
      for (const nome of SECOES)
        await expect(linkSecao(page, nome)).toBeVisible();
      // Na forma larga a lista não é popover (research.md §6).
      await expect(page.locator("#menu-principal")).not.toHaveAttribute(
        "popover",
      );
    }
  });

  test("recolhe quando a linha deixa de caber e volta quando cabe", async ({
    page,
  }) => {
    test.skip(ehCelular(), "a largura muda a partir do computador");
    await page.setViewportSize({ width: 360, height: 800 });
    await expect(botaoMenu(page)).toBeVisible();
    await expect(linkSecao(page, "Sobre")).toBeHidden();
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(botaoMenu(page)).toBeHidden();
    await expect(linkSecao(page, "Sobre")).toBeVisible();
  });

  test("o botão Menu informa o estado do menu (cenário 2)", async ({
    page,
  }) => {
    test.skip(!ehCelular(), "botão Menu só existe na forma recolhida");
    expect(await menuExpandido(page)).toBe(false);
    await botaoMenu(page).click();
    for (const nome of SECOES)
      await expect(linkSecao(page, nome)).toBeVisible();
    expect(await menuExpandido(page)).toBe(true);
  });

  test("escolher uma seção fecha o menu e leva até ela (cenário 2)", async ({
    page,
  }) => {
    test.skip(!ehCelular(), "botão Menu só existe na forma recolhida");
    await botaoMenu(page).click();
    await linkSecao(page, "Sobre").click();
    await expect(linkSecao(page, "Sobre")).toBeHidden();
    await expect(page).toHaveURL(/\/#sobre$/);
    await expect(page.locator("#sobre")).toBeInViewport();
    expect(await menuExpandido(page)).toBe(false);
  });

  test("Esc fecha o menu e o foco volta ao botão (cenário 3)", async ({
    page,
  }) => {
    test.skip(!ehCelular(), "botão Menu só existe na forma recolhida");
    await botaoMenu(page).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(linkSecao(page, "Produtos")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(linkSecao(page, "Produtos")).toBeHidden();
    await expect(botaoMenu(page)).toBeFocused();
    expect(await menuExpandido(page)).toBe(false);
  });

  test("ordem de foco do contrato, com foco visível ≥ 2 px (cenário 4)", async ({
    page,
  }) => {
    const esperado = [
      "Pular para o conteúdo",
      "NativCode factory, início",
      ...(ehCelular() ? ["Menu"] : []),
      ...SECOES,
    ];
    const obtido: string[] = [];
    for (const nome of esperado) {
      await page.keyboard.press("Tab");
      const foco = await focoAtual(page);
      expect(foco, `foco em "${nome}"`).not.toBeNull();
      obtido.push(foco?.nome ?? "");
      expect(
        foco?.contorno ?? 0,
        `contorno de "${nome}"`,
      ).toBeGreaterThanOrEqual(2);
      // Na forma recolhida, o teclado abre o menu e segue para os links.
      if (nome === "Menu") await page.keyboard.press("Enter");
    }
    expect(obtido).toEqual(esperado);
  });

  test("alvos de toque com pelo menos 44 × 44 px (NFR-007)", async ({
    page,
  }) => {
    if (ehCelular()) await botaoMenu(page).click();
    const pequenos = await page.locator("a[href], button").evaluateAll((els) =>
      els
        .filter(
          (el) =>
            el.checkVisibility() &&
            // O link de pular só aparece com foco (e então tem 44 px de altura).
            !el.classList.contains("visually-hidden"),
        )
        .map((el) => {
          const r = el.getBoundingClientRect();
          return {
            nome: (el.textContent ?? "").trim(),
            largura: Math.round(r.width),
            altura: Math.round(r.height),
          };
        })
        .filter((a) => a.largura < 44 || a.altura < 44),
    );
    expect(pequenos).toEqual([]);
  });

  test("sem rolagem horizontal, também com texto a 200% (cenário 1)", async ({
    page,
  }) => {
    expect(await rolagemHorizontal(page)).toBe(0);
    await textoA200(page);
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => r(null))),
    );
    // A 1280 px a linha ainda cabe a 200% e os links seguem em linha; a 320 px, recolhida.
    if (ehCelular()) {
      await expect(botaoMenu(page)).toBeVisible();
      expect(await rolagemHorizontal(page)).toBe(0);
      await botaoMenu(page).click();
    }
    for (const nome of SECOES)
      await expect(linkSecao(page, nome)).toBeVisible();
    expect(await rolagemHorizontal(page)).toBe(0);
  });

  test("rolagem suave só sem preferência por movimento reduzido (NFR-009)", async ({
    page,
  }) => {
    const rolagem = () =>
      page.evaluate(
        () => getComputedStyle(document.documentElement).scrollBehavior,
      );
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await rolagem()).toBe("auto");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    expect(await rolagem()).toBe("smooth");
  });

  test("acessibilidade (axe), com o menu fechado e aberto", async ({
    page,
  }) => {
    await verificarAcessibilidade(page);
    if (ehCelular()) {
      await botaoMenu(page).click();
      await verificarAcessibilidade(page);
    }
  });
});

test.describe("polyfill do Popover (research.md §6)", () => {
  /** O corpo da resposta é um script com o código do polyfill? */
  async function ehPolyfill(resposta: Response): Promise<boolean> {
    if (resposta.request().resourceType() !== "script") return false;
    const corpo = await resposta.text().catch(() => "");
    return corpo.includes("popover-polyfill");
  }

  /**
   * Scripts baixados pela página que contêm o código do polyfill. Com `esperarPolyfill`,
   * espera a resposta do polyfill antes de contar: ele só é pedido depois que o
   * JavaScript da página roda, e com a CPU disputada (CI) isso pode passar dos 500 ms
   * sem rede que o `networkidle` aceita.
   */
  async function scriptsDoPolyfill(
    page: Page,
    esperarPolyfill = false,
  ): Promise<string[]> {
    const polyfill = esperarPolyfill
      ? page.waitForResponse(ehPolyfill)
      : Promise.resolve();
    const encontrados: string[] = [];
    const pendentes: Promise<void>[] = [];
    page.on("response", (resposta) => {
      if (resposta.request().resourceType() !== "script") return;
      pendentes.push(
        resposta.text().then(
          (corpo) => {
            if (corpo.includes("popover-polyfill"))
              encontrados.push(resposta.url());
          },
          () => undefined,
        ),
      );
    });
    await abrir(page);
    await polyfill;
    await page.waitForLoadState("networkidle");
    await Promise.all(pendentes);
    return encontrados;
  }

  test("não é baixado quando o navegador tem Popover nativo", async ({
    page,
  }) => {
    expect(await scriptsDoPolyfill(page)).toEqual([]);
  });

  test("é baixado quando o navegador não tem Popover", async ({ page }) => {
    await page.addInitScript(() => {
      // Simula um navegador sem a API: a detecção olha `HTMLElement.prototype`.
      delete (HTMLElement.prototype as { popover?: unknown }).popover;
    });
    expect(await scriptsDoPolyfill(page, true)).toHaveLength(1);
  });
});

test.describe("sem JavaScript (spec.md, Edge Cases)", () => {
  test.use({ javaScriptEnabled: false });

  test("conteúdo visível e o menu recolhido abre pelo popover nativo", async ({
    page,
  }) => {
    await abrir(page);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // Sem script nada mede a linha: o cabeçalho fica recolhido em qualquer largura.
    await expect(botaoMenu(page)).toBeVisible();
    await botaoMenu(page).click();
    await linkSecao(page, "Sobre").click();
    await expect(page).toHaveURL(/\/#sobre$/);
    await expect(page.locator("#sobre")).toBeInViewport();
  });
});
