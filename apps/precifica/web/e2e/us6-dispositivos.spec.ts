import { expect, test, type Locator, type Page } from "@playwright/test";

import { CAMPOS, campo, preencher, resultado } from "./helpers";

/** Valores do Cenário 2 e o preço esperado. */
const CENARIO_2 = { materiaPrima: "100", margem: "30", taxas: "10" } as const;
const PRECO_CENARIO_2 = "R$ 166,67";

/** Preço longo (R$ 40.000.000,00, margem + taxas = 90%), pior caso de largura do destaque. */
const PRECO_LONGO = {
  materiaPrima: "1000000",
  embalagem: "1000000",
  maoDeObra: "1000000",
  outrosCustos: "1000000",
  margem: "90",
  taxas: "0",
} as const;

async function semRolagemHorizontal(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

/** Dobra o tamanho do texto do documento (zoom de texto de 200%, WCAG 1.4.4). */
async function textoA200(page: Page): Promise<void> {
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
}

function resumoMetodologia(page: Page): Locator {
  return page.getByText("Como calculamos", { exact: true });
}

test.describe("diferentes dispositivos (US6)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("sem rolagem horizontal no início, com resultado e com preço longo", async ({
    page,
  }) => {
    await semRolagemHorizontal(page);
    await preencher(page, CENARIO_2);
    await expect(resultado(page).getByTestId("preco")).toHaveText(
      PRECO_CENARIO_2,
    );
    await semRolagemHorizontal(page);
    await preencher(page, PRECO_LONGO);
    await expect(resultado(page).getByTestId("preco")).toHaveText(
      "R$ 40.000.000,00",
    );
    await semRolagemHorizontal(page);
  });

  test("texto a 200% sem rolagem horizontal, com erro e com preço longo", async ({
    page,
  }) => {
    await textoA200(page);
    await semRolagemHorizontal(page);
    await preencher(page, { materiaPrima: "1.234,56", margem: "20" });
    await campo(page, "materiaPrima").blur();
    await expect(page.locator("#materia-prima-erro")).toBeVisible();
    await semRolagemHorizontal(page);
    await preencher(page, PRECO_LONGO);
    await expect(resultado(page).getByTestId("preco")).toHaveText(
      "R$ 40.000.000,00",
    );
    await semRolagemHorizontal(page);
    // O preço cabe inteiro na área de resultado.
    const area = await resultado(page).boundingBox();
    const preco = await resultado(page).getByTestId("preco").boundingBox();
    expect(area).not.toBeNull();
    expect(preco).not.toBeNull();
    if (area && preco) {
      expect(preco.x + preco.width).toBeLessThanOrEqual(area.x + area.width);
    }
  });

  test("fluxo completo só com teclado, na ordem de contracts/ui.md", async ({
    page,
  }) => {
    const valores: Record<string, string> = {
      [CAMPOS.materiaPrima]: CENARIO_2.materiaPrima,
      [CAMPOS.margem]: CENARIO_2.margem,
      [CAMPOS.taxas]: CENARIO_2.taxas,
    };
    // Ordem: custos, margem, taxas, "Como calculamos" (copiar e limpar entram na US5).
    for (const id of Object.values(CAMPOS)) {
      await page.keyboard.press("Tab");
      await expect(page.locator(`#${id}`)).toBeFocused();
      const valor = valores[id];
      if (valor !== undefined) await page.keyboard.type(valor);
    }
    await expect(resultado(page).getByTestId("preco")).toHaveText(
      PRECO_CENARIO_2,
    );
    await page.keyboard.press("Tab");
    await expect(resumoMetodologia(page)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("details")).toHaveAttribute("open", "");
  });

  test("foco visível: contorno de pelo menos 2 px em todos os controles", async ({
    page,
  }) => {
    const controles = [
      ...Object.values(CAMPOS).map((id) => page.locator(`#${id}`)),
      resumoMetodologia(page),
    ];
    for (const controle of controles) {
      await page.keyboard.press("Tab");
      await expect(controle).toBeFocused();
      const contorno = await controle.evaluate((el) => {
        const estilo = getComputedStyle(el);
        return {
          largura: Number.parseFloat(estilo.outlineWidth),
          tipo: estilo.outlineStyle,
        };
      });
      expect(contorno.tipo).not.toBe("none");
      expect(contorno.largura).toBeGreaterThanOrEqual(2);
    }
  });

  test("alvos com pelo menos 48 px de altura", async ({ page }) => {
    const controles = [
      ...Object.values(CAMPOS).map((id) => page.locator(`#${id}`)),
      resumoMetodologia(page),
    ];
    for (const controle of controles) {
      const caixa = await controle.boundingBox();
      expect(caixa).not.toBeNull();
      expect(caixa?.height ?? 0).toBeGreaterThanOrEqual(48);
    }
  });
});

test.describe("layout por largura (US6, research.md §9)", () => {
  test("coluna única no celular e duas colunas no computador", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    const formulario = page.getByRole("form", { name: "Dados do produto" });
    const [form, area] = await Promise.all([
      formulario.boundingBox(),
      resultado(page).boundingBox(),
    ]);
    expect(form).not.toBeNull();
    expect(area).not.toBeNull();
    if (!form || !area) return;
    if (testInfo.project.name === "celular") {
      // Resultado abaixo dos dados.
      expect(area.y).toBeGreaterThanOrEqual(form.y + form.height);
    } else {
      // Resultado ao lado dos dados, na mesma faixa vertical.
      expect(area.x).toBeGreaterThanOrEqual(form.x + form.width);
      expect(area.y).toBeLessThan(form.y + form.height);
    }
  });
});
