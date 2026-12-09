import { expect, test, type Locator, type Page } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// T034 — User Story 7 (spec 008): celular e computador, teclado e leitor de tela.
// Roda nos três projetos (320, 390 e 1440 px); os testes de grade e de uma coluna se
// restringem à largura que verificam.

const LARGURA_GRADE = 1024;

/** Os campos que existem hoje, na ordem do formulário (contracts/ui.md). */
const CAMPOS_ORDEM = [
  "precoRolo",
  "pesoRolo",
  "consumo",
  "horas",
  "minutos",
  "potencia",
  "tarifa",
  "summary:03",
  "margem",
] as const;

/** Teclado de cada campo (US7, cenário 2): decimal, exceto horas e minutos. */
const INPUTMODE: Readonly<Record<string, string>> = {
  precoRolo: "decimal",
  pesoRolo: "decimal",
  consumo: "decimal",
  horas: "numeric",
  minutos: "numeric",
  potencia: "decimal",
  tarifa: "decimal",
  valorImpressora: "decimal",
  vidaUtil: "decimal",
  maoDeObra: "decimal",
  embalagem: "decimal",
  outros: "decimal",
  margem: "decimal",
  taxas: "decimal",
};

/** C1 só com material, energia e preço (custo, preço, lucro, taxas e componentes). */
const COMPLETO: Readonly<Record<string, string>> = {
  precoRolo: "100",
  pesoRolo: "1000",
  consumo: "162,5",
  horas: "5",
  minutos: "30",
  potencia: "150",
  tarifa: "0,95",
  margem: "30",
  taxas: "10",
};

function formulario(page: Page): Locator {
  return page.getByRole("region", { name: "Sua impressão" });
}

function painel(page: Page): Locator {
  return page.getByRole("region", { name: "Seu resultado" });
}

async function abrirSecoes(page: Page) {
  await page
    .locator("details")
    .evaluateAll((todos) =>
      todos.forEach((d) => ((d as HTMLDetailsElement).open = true)),
    );
  // Com o desgaste marcado, todos os campos da seção 03 ficam visíveis.
  const desgaste = page.getByRole("checkbox", {
    name: "Incluir desgaste da impressora",
  });
  if ((await desgaste.count()) > 0) await desgaste.check();
}

async function preencher(
  page: Page,
  valores: Readonly<Record<string, string>>,
) {
  await abrirSecoes(page);
  for (const [id, texto] of Object.entries(valores))
    await page.locator(`#${id}`).fill(texto);
}

/** Largura do documento além da janela (rolagem horizontal), em px. */
async function excessoHorizontal(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test.describe("cenário 1: sem rolagem horizontal", () => {
  test("com todas as seções abertas e as mensagens de erro visíveis", async ({
    page,
  }) => {
    await abrirSecoes(page);
    for (const id of Object.keys(INPUTMODE)) {
      await page.locator(`#${id}`).fill("valor-invalido-muito-comprido-12,345");
      await page.locator(`#${id}`).blur();
    }
    await expect(page.locator('[id$="-erro"]')).toHaveCount(
      Object.keys(INPUTMODE).length,
    );
    expect(await excessoHorizontal(page)).toBeLessThanOrEqual(0);
    await verificarAcessibilidade(page);
  });

  test("com o resultado completo e valores longos", async ({ page }) => {
    await preencher(page, {
      ...COMPLETO,
      precoRolo: "9999,99",
      pesoRolo: "1",
      consumo: "999,9",
    });
    await expect(painel(page)).toContainText("Preço de venda sugerido");
    expect(await excessoHorizontal(page)).toBeLessThanOrEqual(0);
    // Se o painel rola (tela larga, conteúdo maior que a janela), ele recebe foco.
    const rola = await painel(page).evaluate(
      (el) => el.scrollHeight > el.clientHeight,
    );
    if (rola) await expect(painel(page)).toHaveAttribute("tabindex", "0");
    else await expect(painel(page)).not.toHaveAttribute("tabindex");
    await verificarAcessibilidade(page);
  });
});

test("cenário 2: teclado numérico com separador decimal em cada campo", async ({
  page,
}) => {
  await abrirSecoes(page);
  for (const [id, modo] of Object.entries(INPUTMODE)) {
    const campo = page.locator(`#${id}`);
    await expect(campo, id).toHaveAttribute("inputmode", modo);
    await expect(campo, id).toHaveAttribute("type", "text");
  }
});

test.describe("cenário 3: disposição", () => {
  test("lado a lado com o resultado fixo a partir de 1024 px", async ({
    page,
  }) => {
    test.skip(
      (page.viewportSize()?.width ?? 0) < LARGURA_GRADE,
      "só na tela larga",
    );
    await preencher(page, COMPLETO);
    await page.evaluate(() => window.scrollTo(0, 0));

    const form = await formulario(page).boundingBox();
    const resultado = await painel(page).boundingBox();
    expect(form && resultado).toBeTruthy();
    if (!form || !resultado) return;
    // Resultado à direita do formulário, começando na mesma altura.
    expect(resultado.x).toBeGreaterThanOrEqual(form.x + form.width);
    expect(Math.abs(resultado.y - form.y)).toBeLessThan(80);
    // Formulário ~ 3/5 e resultado ~ 2/5 (research §16).
    expect(form.width).toBeGreaterThan(resultado.width);

    await expect(painel(page)).toHaveCSS("position", "sticky");
    const altura = page.viewportSize()?.height ?? 0;
    expect(resultado.height).toBeLessThanOrEqual(altura);

    // Rolando até o último campo, o resultado continua inteiro na janela.
    await page.locator("#taxas").focus();
    await page.evaluate(() => window.scrollBy(0, 400));
    const depois = await painel(page).boundingBox();
    expect(depois).toBeTruthy();
    if (!depois) return;
    expect(depois.y).toBeGreaterThanOrEqual(0);
    expect(depois.y + depois.height).toBeLessThanOrEqual(altura);
    await verificarAcessibilidade(page);
  });

  test("uma coluna abaixo de 1024 px, resultado depois do formulário", async ({
    page,
  }) => {
    test.skip(
      (page.viewportSize()?.width ?? 0) >= LARGURA_GRADE,
      "só no celular",
    );
    await preencher(page, COMPLETO);
    const form = await formulario(page).boundingBox();
    const resultado = await painel(page).boundingBox();
    expect(form && resultado).toBeTruthy();
    if (!form || !resultado) return;
    expect(resultado.y).toBeGreaterThanOrEqual(form.y + form.height);
    await expect(painel(page)).not.toHaveCSS("position", "sticky");
    await expect(painel(page)).not.toHaveCSS("position", "fixed");
  });
});

/** Identificação do elemento em foco: `id`, "summary:…" ou o texto do link. */
async function focado(page: Page): Promise<string> {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return "body";
    if (el.id) return el.id;
    if (el.tagName === "SUMMARY") return `summary:${el.textContent ?? ""}`;
    return `${el.tagName.toLowerCase()}:${el.textContent?.trim() ?? ""}`;
  });
}

/** Percorre a página com Tab e devolve a sequência de focos até voltar ao início. */
async function percorrer(page: Page, limite = 60): Promise<string[]> {
  const vistos: string[] = [];
  for (let i = 0; i < limite; i++) {
    await page.keyboard.press("Tab");
    const atual = await focado(page);
    if (atual === "body" || atual === vistos[0]) break;
    vistos.push(atual);
  }
  return vistos;
}

function subsequencia(esperada: readonly string[], obtida: readonly string[]) {
  let i = 0;
  for (const item of obtida) {
    const alvo = esperada[i];
    if (alvo !== undefined && item.startsWith(alvo)) i++;
  }
  return i === esperada.length;
}

test.describe("cenário 4: teclado", () => {
  test("ordem de foco de contracts/ui.md", async ({ page }) => {
    // Página recém-aberta: o foco sequencial começa no topo.
    const ordem = await percorrer(page);
    expect(ordem[0]).toBe("a:Pular para a calculadora");
    // Em "Sua impressão", a barra de ações vem antes das seções 01–04 (T041, T045).
    const esperada = [
      "a:Pular para a calculadora",
      "button:Tema escuro",
      "button:Nova impressão",
      "button:Ver um exemplo",
      "button:Restaurar tudo",
      "lembrar",
      ...CAMPOS_ORDEM,
      "summary:Taxas comerciais (opcional)",
    ];
    expect(subsequencia(esperada, ordem), ordem.join(" → ")).toBe(true);
  });

  test('"Pular para a calculadora" aparece no foco e leva ao formulário', async ({
    page,
  }) => {
    await page.keyboard.press("Tab");
    const pular = page.getByRole("link", { name: "Pular para a calculadora" });
    await expect(pular).toBeFocused();
    const caixa = await pular.boundingBox();
    expect(caixa).toBeTruthy();
    if (!caixa) return;
    expect(caixa.width).toBeGreaterThanOrEqual(44);
    expect(caixa.height).toBeGreaterThanOrEqual(44);
    expect(caixa.y).toBeGreaterThanOrEqual(0);

    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    const dentro = await page.evaluate(
      () =>
        document
          .getElementById("calculadora")
          ?.contains(document.activeElement) ?? false,
    );
    expect(dentro).toBe(true);
    // Primeira parada do formulário: a barra de ações (contracts/ui.md).
    expect(await focado(page)).toBe("button:Nova impressão");
  });

  test("seção expansível abre e fecha pelo teclado", async ({ page }) => {
    const resumo = page.locator("summary", { hasText: "Taxas comerciais" });
    await resumo.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#taxas")).toBeVisible();
    await page.keyboard.press("Space");
    await expect(page.locator("#taxas")).toBeHidden();
  });

  test("foco visível: anel de 2 px com contraste ≥ 3:1 em cada parada", async ({
    page,
  }) => {
    // Página recém-aberta: o foco sequencial começa no topo.
    let paradas = 0;
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press("Tab");
      const anel = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const estilo = getComputedStyle(el);
        const rgb = (cor: string) => {
          const m = cor.match(/[\d.]+/g)?.map(Number) ?? [];
          return { r: m[0] ?? 0, g: m[1] ?? 0, b: m[2] ?? 0, a: m[3] ?? 1 };
        };
        // Fundo efetivo: o primeiro ancestral (ou o próprio) com fundo opaco, fora
        // do elemento quando o anel fica afastado dele.
        let fundo = "rgb(255, 255, 255)";
        for (let p = el.parentElement; p; p = p.parentElement) {
          const cor = getComputedStyle(p).backgroundColor;
          if (rgb(cor).a > 0) {
            fundo = cor;
            break;
          }
          if (p === document.documentElement) break;
        }
        const lum = (cor: string) => {
          const { r, g, b } = rgb(cor);
          const canal = (v: number) => {
            const s = v / 255;
            return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
          };
          return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
        };
        const [a, b] = [lum(estilo.outlineColor), lum(fundo)];
        return {
          nome: el.id || el.tagName,
          estilo: estilo.outlineStyle,
          largura: parseFloat(estilo.outlineWidth),
          contraste: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
        };
      });
      if (!anel) break;
      paradas++;
      expect(anel.estilo, anel.nome).toBe("solid");
      expect(anel.largura, anel.nome).toBeGreaterThanOrEqual(2);
      expect(anel.contraste, anel.nome).toBeGreaterThanOrEqual(3);
    }
    expect(paradas).toBeGreaterThanOrEqual(CAMPOS_ORDEM.length);
  });
});

test("alvos de toque com pelo menos 44 × 44 px", async ({ page }) => {
  await preencher(page, COMPLETO);
  const pequenos = await page
    .locator("input:visible, button:visible, summary:visible, select:visible")
    .evaluateAll((todos) =>
      todos
        .map((el) => {
          // O alvo do checkbox é o rótulo em volta dele (guia `checkbox`).
          const alvo =
            el instanceof HTMLInputElement && el.type === "checkbox"
              ? (el.closest("label") ?? el)
              : el;
          const r = alvo.getBoundingClientRect();
          return { nome: el.id || el.textContent, w: r.width, h: r.height };
        })
        .filter((c) => c.w < 44 || c.h < 44),
    );
  expect(pequenos).toEqual([]);
});

test("cenário 5: o resultado é anunciado uma vez por digitação, não a cada tecla", async ({
  page,
}) => {
  await preencher(page, COMPLETO);
  const status = page.locator("#anuncio-resultado");
  await expect(status).toContainText("Custo total", { timeout: 3_000 });

  // Conta cada mudança de texto do `role="status"` enquanto a pessoa digita.
  await status.evaluate((el) => {
    const w = window as unknown as { mudancas: string[] };
    w.mudancas = [];
    new MutationObserver(() => w.mudancas.push(el.textContent ?? "")).observe(
      el,
      { childList: true, characterData: true, subtree: true },
    );
  });
  const consumo = page.locator("#consumo");
  await consumo.fill("");
  await consumo.pressSequentially("200,75", { delay: 150 });
  await expect(status).toHaveText(/^Custo total R\$\s\S+\. Preço sugerido/, {
    timeout: 3_000,
  });
  await page.waitForTimeout(1_500);

  const mudancas = await page.evaluate(
    () => (window as unknown as { mudancas: string[] }).mudancas,
  );
  const textos = mudancas.filter((t) => t !== "");
  expect(textos).toHaveLength(1);
  expect(textos[0]).not.toContain("R$ 16,25");
});
