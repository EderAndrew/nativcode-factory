import { expect, test, type Page } from "@playwright/test";

import {
  campo,
  lerResultado,
  preencher,
  resultado,
  verificarAcessibilidade,
} from "./helpers";

const AVISO =
  "Estimativa baseada nos valores informados. Não é lucro líquido contábil.";

function valor(page: Page, id: string) {
  return resultado(page).getByTestId(id);
}

function centavos(texto: string): number {
  return Number(texto.replace(/[^\d]/g, ""));
}

function anuncio(page: Page) {
  return page.locator("#anuncio-resultado");
}

test.describe("composição do preço (US4, cenários 2 e 3)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  for (const c of [
    {
      n: 1,
      entrada: { materiaPrima: "100", margem: "20", taxas: "0" },
      valores: ["R$ 125,00", "R$ 100,00", "R$ 0,00", "R$ 25,00", "20,00%"],
    },
    {
      n: 2,
      entrada: { materiaPrima: "100", margem: "30", taxas: "10" },
      valores: ["R$ 166,67", "R$ 100,00", "R$ 16,67", "R$ 50,00", "30,00%"],
    },
    {
      n: 4,
      entrada: { materiaPrima: "100", margem: "0", taxas: "20" },
      valores: ["R$ 125,00", "R$ 100,00", "R$ 25,00", "R$ 0,00", "0,00%"],
    },
    {
      n: 8,
      entrada: { materiaPrima: "10", margem: "30", taxas: "0" },
      valores: ["R$ 14,29", "R$ 10,00", "R$ 0,00", "R$ 4,29", "30,02%"],
    },
  ]) {
    test(`Cenário ${c.n}: valores exatos e soma = preço`, async ({ page }) => {
      await preencher(page, c.entrada);
      const ids = [
        "preco",
        "custo-total",
        "taxas-estimadas",
        "lucro-estimado",
        "margem-efetiva",
      ];
      for (const [i, id] of ids.entries()) {
        await expect(valor(page, id)).toHaveText(c.valores[i] ?? "");
      }
      const [preco, custo, taxas, lucro] = await Promise.all(
        ids.slice(0, 4).map((id) => valor(page, id).innerText()),
      );
      expect(
        centavos(custo ?? "") + centavos(taxas ?? "") + centavos(lucro ?? ""),
      ).toBe(centavos(preco ?? ""));
      await expect(resultado(page)).toContainText(AVISO);
    });
  }

  test("rótulos da composição e atualização sem botão (US4, cenário 1)", async ({
    page,
  }) => {
    await preencher(page, { materiaPrima: "100", margem: "30", taxas: "10" });
    for (const rotulo of [
      "Preço sugerido",
      "Custo total",
      "Taxas estimadas",
      "Lucro estimado",
      "Margem efetiva",
    ]) {
      await expect(
        resultado(page).getByRole("term").filter({ hasText: rotulo }),
      ).toHaveCount(1);
    }
    await preencher(page, { embalagem: "50" });
    await expect(valor(page, "preco")).toHaveText("R$ 250,00");
    await expect(valor(page, "custo-total")).toHaveText("R$ 150,00");
    await verificarAcessibilidade(page);
  });

  test("sem preço fora do estado ok: nem composição, nem aviso (US4, cenário 5)", async ({
    page,
  }) => {
    await preencher(page, { materiaPrima: "100", margem: "20" });
    await expect(valor(page, "preco")).toBeVisible();
    await preencher(page, { margem: "" });
    await expect(resultado(page).getByRole("term")).toHaveCount(0);
    await expect(resultado(page)).not.toContainText("R$");
    await expect(resultado(page)).not.toContainText(AVISO);
  });

  test("acima do limite: mensagem e nenhum preço", async ({ page }) => {
    await preencher(page, {
      materiaPrima: "1000000",
      embalagem: "1000000",
      maoDeObra: "1000000",
      outrosCustos: "1000000",
      margem: "96,01",
    });
    expect(await lerResultado(page)).toBe(
      "Resultado O preço calculado passa de R$ 100.000.000,00. Revise os valores informados.",
    );
    await expect(valor(page, "preco")).toHaveCount(0);
  });

  test("axe sem violações com erro de campo visível", async ({ page }) => {
    await preencher(page, { materiaPrima: "abc", margem: "20" });
    await campo(page, "materiaPrima").blur();
    await expect(page.locator("#materia-prima-erro")).toBeVisible();
    await verificarAcessibilidade(page);
  });
});

test.describe("Como calculamos (FR-019)", () => {
  test("abre pelo teclado e explica fórmula, margem e arredondamento", async ({
    page,
  }) => {
    await page.goto("/");
    const resumo = page.getByText("Como calculamos", { exact: true });
    await campo(page, "taxas").focus();
    await page.keyboard.press("Tab");
    await expect(resumo).toBeFocused();
    await page.keyboard.press("Enter");
    const detalhes = page.locator("details");
    await expect(detalhes).toHaveAttribute("open", "");
    await expect(detalhes).toContainText(
      "Preço = Custo ÷ (1 − (Margem + Taxas) ÷ 100)",
    );
    await expect(detalhes).toContainText("acréscimo sobre o custo");
    await expect(detalhes).toContainText("para cima");
  });

  test("rodapé resume a metodologia e avisa que é estimativa", async ({
    page,
  }) => {
    await page.goto("/");
    const rodape = page.getByRole("contentinfo");
    await expect(rodape).toContainText("margem");
    await expect(rodape).toContainText("estimativa");
    await expect(rodape).toContainText("Uma ferramenta NativCode");
  });
});

test.describe("anúncio do resultado (NFR-017)", () => {
  test.beforeEach(async ({ page }) => {
    // Relógio parado: só `runFor` avança o tempo, e as esperas do `expect` não contam.
    const inicio = new Date("2026-12-03T12:00:00Z").getTime();
    await page.clock.install({ time: inicio });
    await page.goto("/");
    await page.clock.pauseAt(inicio + 60_000);
  });

  test("anuncia só após 1.000 ms sem mudança", async ({ page }) => {
    await expect(anuncio(page)).toHaveAttribute("role", "status");
    await expect(anuncio(page)).toHaveText("");

    await preencher(page, { materiaPrima: "100", margem: "20" });
    // Avança o relógio só depois que a tela refletiu a mudança.
    await expect(valor(page, "preco")).toHaveText("R$ 125,00");
    await page.clock.runFor(999);
    await expect(anuncio(page)).toHaveText("");

    // Nova mudança reinicia a espera.
    await preencher(page, { margem: "30" });
    await expect(valor(page, "preco")).toHaveText("R$ 142,86");
    await page.clock.runFor(999);
    await expect(anuncio(page)).toHaveText("");
    await page.clock.runFor(2);
    await expect(anuncio(page)).toHaveText("Preço sugerido: R$ 142,86");
  });

  test("não repete quando o texto anunciado não muda", async ({ page }) => {
    await preencher(page, { materiaPrima: "100", margem: "20" });
    await expect(valor(page, "preco")).toHaveText("R$ 125,00");
    await page.clock.runFor(1_100);
    await expect(anuncio(page)).toHaveText("Preço sugerido: R$ 125,00");

    await anuncio(page).evaluate((el) => {
      const w = window as unknown as { mudancas: number };
      w.mudancas = 0;
      new MutationObserver((lista) => {
        w.mudancas += lista.length;
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });

    // Mesmo preço com outro texto digitado: nada novo a anunciar.
    await preencher(page, { materiaPrima: "100,00" });
    await expect(campo(page, "materiaPrima")).toHaveValue("100,00");
    await page.clock.runFor(1_100);
    expect(
      await page.evaluate(
        () => (window as unknown as { mudancas: number }).mudancas,
      ),
    ).toBe(0);

    // Estado sem preço: anuncia a orientação.
    await preencher(page, { margem: "" });
    await expect(valor(page, "preco")).toHaveCount(0);
    await page.clock.runFor(1_100);
    await expect(anuncio(page)).toHaveText(
      "Informe a margem de lucro desejada (pode ser 0%) para ver o preço sugerido.",
    );
  });
});
