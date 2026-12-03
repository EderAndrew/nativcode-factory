import { expect, test, type Page } from "@playwright/test";

import {
  CAMPOS,
  campo,
  preencher,
  resultado,
  verificarAcessibilidade,
} from "./helpers";

/** Texto do Cenário 2 (contracts/copy-text.md). */
const TEXTO_CENARIO_2 = [
  "Preço sugerido: R$ 166,67",
  "Custo total: R$ 100,00",
  "Taxas estimadas: R$ 16,67",
  "Lucro estimado: R$ 50,00",
  "Margem desejada: 30,00%",
].join("\n");

const CENARIO_2 = { materiaPrima: "100", margem: "30", taxas: "10" } as const;

const ORIENTACAO_CENARIO_7 =
  "Informe pelo menos um custo maior que zero para ver o preço sugerido.";

function copiar(page: Page) {
  return page.getByRole("button", { name: "Copiar resultado" });
}

function limpar(page: Page) {
  return page.getByRole("button", { name: "Limpar campos" });
}

function mensagemCopia(page: Page) {
  return page.locator("#mensagem-copia");
}

function textoManual(page: Page) {
  return page.getByRole("textbox", { name: "Texto do resultado" });
}

/** Relógio parado: só `runFor` avança o tempo. */
async function abrirComRelogio(page: Page): Promise<void> {
  const inicio = new Date("2026-12-03T12:00:00Z").getTime();
  await page.clock.install({ time: inicio });
  await page.goto("/");
  await page.clock.pauseAt(inicio + 60_000);
}

test.describe("copiar o resultado (US5)", () => {
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  });

  test("copia o texto do Cenário 2 e confirma em role=status (cenários 1 e 2)", async ({
    page,
  }) => {
    await page.goto("/");
    await preencher(page, CENARIO_2);
    await expect(resultado(page).getByTestId("preco")).toHaveText("R$ 166,67");
    await expect(copiar(page)).toHaveAttribute("type", "button");
    await copiar(page).click();

    await expect(mensagemCopia(page)).toHaveAttribute("role", "status");
    await expect(mensagemCopia(page)).toHaveText("Resultado copiado.");
    const colado = await page.evaluate(() => navigator.clipboard.readText());
    expect(colado).toBe(TEXTO_CENARIO_2);
    await expect(copiar(page)).toBeEnabled();
    await expect(textoManual(page)).toHaveCount(0);
    await verificarAcessibilidade(page);
  });

  test("a mensagem some em 4 s e muda na repetição (VoiceOver)", async ({
    page,
  }) => {
    await abrirComRelogio(page);
    await preencher(page, CENARIO_2);
    await expect(resultado(page).getByTestId("preco")).toHaveText("R$ 166,67");

    await copiar(page).click();
    await expect(mensagemCopia(page)).toHaveText("Resultado copiado.");
    await page.clock.runFor(3_900);
    await expect(mensagemCopia(page)).toHaveText("Resultado copiado.");
    await page.clock.runFor(200);
    await expect(mensagemCopia(page)).toHaveText("");

    // Repetida, a mensagem ganha um espaço não separável para ser anunciada de novo.
    await copiar(page).click();
    // `toHaveText` normaliza espaços; o texto exato é conferido pelo `textContent`.
    await expect
      .poll(() => mensagemCopia(page).textContent())
      .toBe("Resultado copiado. ");
  });

  test("botão só no estado ok", async ({ page }) => {
    await page.goto("/");
    await expect(copiar(page)).toHaveCount(0);
    await preencher(page, { materiaPrima: "100" });
    await expect(copiar(page)).toHaveCount(0);
    await preencher(page, { margem: "20" });
    await expect(copiar(page)).toBeVisible();
    await preencher(page, { margem: "80", taxas: "20" });
    await expect(copiar(page)).toHaveCount(0);
  });

  test("teclado: depois de 'Como calculamos' vêm copiar e limpar, com 48 px", async ({
    page,
  }) => {
    await page.goto("/");
    await preencher(page, CENARIO_2);
    await page.getByText("Como calculamos", { exact: true }).focus();
    await page.keyboard.press("Tab");
    await expect(copiar(page)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(mensagemCopia(page)).toHaveText("Resultado copiado.");
    await page.keyboard.press("Tab");
    await expect(limpar(page)).toBeFocused();
    for (const botao of [copiar(page), limpar(page)]) {
      const caixa = await botao.boundingBox();
      expect(caixa?.height ?? 0).toBeGreaterThanOrEqual(48);
    }
  });
});

test.describe("cópia negada (US5, cenário 3)", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Clipboard.prototype, "writeText", {
        configurable: true,
        value: () =>
          Promise.reject(
            new DOMException("Negado no teste", "NotAllowedError"),
          ),
      });
    });
    await page.goto("/");
    await preencher(page, CENARIO_2);
    await expect(resultado(page).getByTestId("preco")).toHaveText("R$ 166,67");
  });

  test("mostra o texto para cópia manual, selecionado e com foco", async ({
    page,
  }) => {
    await copiar(page).click();
    await expect(mensagemCopia(page)).toHaveText(
      "Não foi possível copiar. Copie o texto abaixo.",
    );
    const manual = textoManual(page);
    await expect(manual).toBeVisible();
    await expect(manual).toHaveAttribute("readonly", "");
    await expect(manual).toHaveValue(TEXTO_CENARIO_2);
    await expect(manual).toBeFocused();
    const selecionado = await manual.evaluate((el) => {
      const t = el as HTMLTextAreaElement;
      return t.value.slice(t.selectionStart, t.selectionEnd);
    });
    expect(selecionado).toBe(TEXTO_CENARIO_2);
    await expect(copiar(page)).toBeEnabled();
    await verificarAcessibilidade(page);
  });

  test("o texto manual some quando o resultado deixa de ser ok", async ({
    page,
  }) => {
    await copiar(page).click();
    await expect(textoManual(page)).toBeVisible();
    await preencher(page, { margem: "" });
    await expect(textoManual(page)).toHaveCount(0);
  });
});

test.describe("limpar campos (RN-012)", () => {
  test("volta ao estado inicial e põe o foco no primeiro campo, sem confirmação", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(limpar(page)).toBeVisible();
    await preencher(page, { ...CENARIO_2, embalagem: "abc" });
    await campo(page, "embalagem").blur();
    await expect(page.locator("#embalagem-erro")).toBeVisible();

    await limpar(page).click();
    for (const id of Object.values(CAMPOS)) {
      await expect(page.locator(`#${id}`)).toHaveValue("");
    }
    await expect(page.locator("#embalagem-erro")).toHaveCount(0);
    await expect(campo(page, "materiaPrima")).toBeFocused();
    await expect(resultado(page)).toContainText(ORIENTACAO_CENARIO_7);
    await expect(copiar(page)).toHaveCount(0);
  });

  test("limpa a mensagem de cópia e o texto manual", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Clipboard.prototype, "writeText", {
        configurable: true,
        value: () =>
          Promise.reject(new DOMException("Negado", "NotAllowedError")),
      });
    });
    await page.goto("/");
    await preencher(page, CENARIO_2);
    await copiar(page).click();
    await expect(textoManual(page)).toBeVisible();
    await limpar(page).click();
    await expect(textoManual(page)).toHaveCount(0);
    await expect(mensagemCopia(page)).toHaveCount(0);
  });
});
