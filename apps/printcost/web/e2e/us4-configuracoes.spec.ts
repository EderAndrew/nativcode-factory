import { expect, test, type Locator, type Page } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// T039 — User Story 4 (spec 008): lembrar as configurações neste dispositivo, "Nova
// impressão" e "Restaurar tudo" (cenários 1–6; FR-014, FR-015; research §11 e §12).

const CHAVE = "printcost-configuracoes";

const CONFIGURACOES = {
  precoRolo: "100",
  pesoRolo: "1000",
  potencia: "150",
  tarifa: "0,812345",
  valorImpressora: "2500",
  vidaUtil: "5000",
};

const IMPRESSAO = {
  consumo: "80",
  horas: "5",
  minutos: "0",
  maoDeObra: "3",
  embalagem: "2",
  outros: "1",
  margem: "30",
  taxas: "10",
};

const IMPRESSAO_IDS = Object.keys(IMPRESSAO);
const CONFIGURACAO_IDS = Object.keys(CONFIGURACOES);

function lembrar(page: Page): Locator {
  return page.getByRole("checkbox", {
    name: "Lembrar configurações neste dispositivo",
  });
}

function desgaste(page: Page): Locator {
  return page.getByRole("checkbox", { name: "Incluir desgaste da impressora" });
}

function avancados(page: Page): Locator {
  return page.locator("details", {
    has: page.locator("summary", { hasText: "Custos avançados" }),
  });
}

function taxasComerciais(page: Page): Locator {
  return page.locator("details", {
    has: page.locator("summary", { hasText: "Taxas comerciais" }),
  });
}

async function abrirDetalhes(detalhes: Locator) {
  if ((await detalhes.getAttribute("open")) === null)
    await detalhes.locator("summary").click();
}

async function preencher(page: Page, valores: Record<string, string>) {
  for (const [id, texto] of Object.entries(valores))
    await page.locator(`#${id}`).fill(texto);
}

/** Tudo preenchido: configurações com desgaste e os dados da impressão. */
async function preencherTudo(page: Page) {
  await abrirDetalhes(avancados(page));
  await desgaste(page).check();
  await abrirDetalhes(taxasComerciais(page));
  await preencher(page, { ...CONFIGURACOES, ...IMPRESSAO });
}

const guardado = (page: Page) =>
  page.evaluate((chave) => localStorage.getItem(chave), CHAVE);

const custoTotal = (page: Page) =>
  page
    .getByRole("region", { name: "Seu resultado" })
    .locator("dt", { hasText: "Custo total de produção" })
    .locator("xpath=following-sibling::dd[1]");

async function valores(page: Page, ids: readonly string[]) {
  const lidos: Record<string, string> = {};
  for (const id of ids) lidos[id] = await page.locator(`#${id}`).inputValue();
  return lidos;
}

const vazios = (ids: readonly string[]) =>
  Object.fromEntries(ids.map((id) => [id, ""]));

/** Erros da página (exceções não tratadas), para conferir "sem erro". */
function coletarErros(page: Page): string[] {
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));
  return erros;
}

test("cenário 1: nada é guardado sem a opção de lembrar", async ({ page }) => {
  await page.goto("/");
  await expect(lembrar(page)).not.toBeChecked();
  await expect(
    page.getByText(
      "Guarda preço e peso do rolo, potência, tarifa e dados da impressora. Os dados da peça nunca são guardados.",
    ),
  ).toBeVisible();
  await preencherTudo(page);
  await expect(custoTotal(page)).toBeVisible();
  expect(await guardado(page)).toBeNull();
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).filter((k) => k.startsWith("printcost")),
    ),
  ).toEqual([]);
  await verificarAcessibilidade(page);
});

test.describe("cenário 2: configurações voltam ao recarregar", () => {
  test("repõe as sete configurações e não os dados da peça", async ({
    page,
  }) => {
    await page.goto("/");
    await preencherTudo(page);
    await lembrar(page).check();
    await expect
      .poll(() => guardado(page).then((t) => (t ? JSON.parse(t) : null)))
      .toEqual({ versao: 1, campos: CONFIGURACOES, desgaste: true });

    await page.reload();
    await expect(lembrar(page)).toBeChecked();
    expect(await valores(page, CONFIGURACAO_IDS.slice(0, 4))).toEqual(
      Object.fromEntries(Object.entries(CONFIGURACOES).slice(0, 4)),
    );
    // A seção continua recolhida; o resumo diz que o desgaste está em uso.
    await expect(avancados(page)).not.toHaveAttribute("open");
    await expect(avancados(page).locator("summary")).toContainText(
      "Desgaste incluído",
    );
    await abrirDetalhes(avancados(page));
    await expect(desgaste(page)).toBeChecked();
    expect(await valores(page, CONFIGURACAO_IDS)).toEqual(CONFIGURACOES);
    await abrirDetalhes(taxasComerciais(page));
    expect(await valores(page, IMPRESSAO_IDS)).toEqual(vazios(IMPRESSAO_IDS));
  });

  test("grava a cada alteração válida; valor inválido mantém o último válido", async ({
    page,
  }) => {
    await page.goto("/");
    await lembrar(page).check();
    await preencher(page, { precoRolo: "120" });
    await expect
      .poll(async () => JSON.parse((await guardado(page)) ?? "{}").campos)
      .toMatchObject({ precoRolo: "120" });
    await preencher(page, { precoRolo: "12,345", pesoRolo: "800" });
    await expect
      .poll(async () => JSON.parse((await guardado(page)) ?? "{}").campos)
      .toMatchObject({ precoRolo: "120", pesoRolo: "800" });
    // Dados da peça nunca vão para o armazenamento.
    await preencher(page, { consumo: "80", margem: "30" });
    const texto = (await guardado(page)) ?? "";
    expect(Object.keys(JSON.parse(texto).campos).sort()).toEqual(
      [...CONFIGURACAO_IDS].sort(),
    );
    expect(texto).not.toContain("consumo");
  });

  test("restauração sem deslocamento, sem anúncio e sem mensagens de campo", async ({
    page,
  }) => {
    await page.addInitScript(
      ([chave, valor]) => {
        if (!sessionStorage.getItem("semeado")) {
          localStorage.setItem(chave, valor);
          sessionStorage.setItem("semeado", "1");
        }
        // Soma os deslocamentos de layout desde o início do carregamento.
        const janela = window as unknown as { __cls: number };
        janela.__cls = 0;
        new PerformanceObserver((lista) => {
          for (const e of lista.getEntries() as unknown as {
            value: number;
            hadRecentInput: boolean;
          }[])
            if (!e.hadRecentInput) janela.__cls += e.value;
        }).observe({ type: "layout-shift", buffered: true });
      },
      [
        CHAVE,
        JSON.stringify({ versao: 1, campos: CONFIGURACOES, desgaste: true }),
      ] as const,
    );
    await page.goto("/");
    await expect(page.locator("#precoRolo")).toHaveValue("100");
    // Mais que a pausa de 1.000 ms do anúncio do resultado (research §6).
    await page.waitForTimeout(1_500);
    expect(
      await page.evaluate(() => (window as unknown as { __cls: number }).__cls),
    ).toBe(0);
    await expect(page.locator("#anuncio-resultado")).toHaveText("");
    await expect(page.locator("#anuncio-erros")).toHaveText("");
    await expect(page.locator('[aria-invalid="true"]')).toHaveCount(0);
    await expect(page.getByRole("img", { name: "Erro" })).toHaveCount(0);
  });
});

test('cenário 3: "Nova impressão" limpa só a peça e foca "Material consumido"', async ({
  page,
}) => {
  await page.goto("/");
  await lembrar(page).check();
  await preencherTudo(page);
  // Um erro visível na peça: "Nova impressão" também remove as mensagens.
  await page.locator("#horas").fill("-1");
  await page.locator("#horas").blur();
  await expect(page.locator("#horas")).toHaveAttribute("aria-invalid", "true");
  const antes = await guardado(page);

  await page.getByRole("button", { name: "Nova impressão" }).click();
  await expect(page.locator("#consumo")).toBeFocused();
  expect(await valores(page, IMPRESSAO_IDS)).toEqual(vazios(IMPRESSAO_IDS));
  expect(await valores(page, CONFIGURACAO_IDS)).toEqual(CONFIGURACOES);
  await expect(desgaste(page)).toBeChecked();
  await expect(page.locator('[aria-invalid="true"]')).toHaveCount(0);
  await expect(lembrar(page)).toBeChecked();
  expect(await guardado(page)).toBe(antes);
});

test('"Nova impressão" mantém as configurações mesmo sem a opção de lembrar', async ({
  page,
}) => {
  await page.goto("/");
  await preencherTudo(page);
  await page.getByRole("button", { name: "Nova impressão" }).click();
  expect(await valores(page, CONFIGURACAO_IDS)).toEqual(CONFIGURACOES);
  expect(await valores(page, IMPRESSAO_IDS)).toEqual(vazios(IMPRESSAO_IDS));
  expect(await guardado(page)).toBeNull();
});

test.describe("cenário 4: desmarcar e restaurar tudo apagam o que foi guardado", () => {
  test("desmarcar a opção remove a chave e mantém os campos", async ({
    page,
  }) => {
    await page.goto("/");
    await lembrar(page).check();
    await preencher(page, { precoRolo: "100", pesoRolo: "1000" });
    await expect
      .poll(async () => JSON.parse((await guardado(page)) ?? "{}").campos)
      .toMatchObject({ precoRolo: "100", pesoRolo: "1000" });
    await lembrar(page).uncheck();
    expect(await guardado(page)).toBeNull();
    await expect(page.locator("#precoRolo")).toHaveValue("100");
    await page.reload();
    await expect(page.locator("#precoRolo")).toHaveValue("");
    await expect(lembrar(page)).not.toBeChecked();
  });

  test('diálogo "Restaurar tudo": foco em "Cancelar", Esc cancela, confirmar esvazia', async ({
    page,
  }) => {
    await page.goto("/");
    await lembrar(page).check();
    await preencherTudo(page);
    await expect.poll(() => guardado(page)).not.toBeNull();

    const abrirDialogo = page.getByRole("button", { name: "Restaurar tudo" });
    await abrirDialogo.click();
    const dialogo = page.getByRole("dialog", { name: "Restaurar tudo?" });
    await expect(dialogo).toBeVisible();
    await expect(dialogo).toContainText(
      "Todos os campos serão esvaziados e as configurações guardadas neste dispositivo serão apagadas.",
    );
    await expect(
      dialogo.getByRole("button", { name: "Cancelar" }),
    ).toBeFocused();
    await verificarAcessibilidade(page);

    // Esc cancela: nada muda e o foco volta a quem abriu.
    await page.keyboard.press("Escape");
    await expect(dialogo).toHaveCount(0);
    await expect(abrirDialogo).toBeFocused();
    expect(await valores(page, CONFIGURACAO_IDS)).toEqual(CONFIGURACOES);
    expect(await guardado(page)).not.toBeNull();

    // "Cancelar" também não muda nada.
    await abrirDialogo.click();
    await dialogo.getByRole("button", { name: "Cancelar" }).click();
    await expect(dialogo).toHaveCount(0);
    expect(await valores(page, IMPRESSAO_IDS)).toEqual(IMPRESSAO);

    // Confirmar esvazia tudo, desabilita o desgaste, desmarca a opção e apaga a chave.
    await abrirDialogo.click();
    await dialogo.getByRole("button", { name: "Restaurar tudo" }).click();
    await expect(dialogo).toHaveCount(0);
    await expect(desgaste(page)).not.toBeChecked();
    await expect(lembrar(page)).not.toBeChecked();
    expect(await guardado(page)).toBeNull();
    const visiveis = [
      ...CONFIGURACAO_IDS.filter(
        (id) => !id.startsWith("valor") && id !== "vidaUtil",
      ),
      ...IMPRESSAO_IDS,
    ];
    expect(await valores(page, visiveis)).toEqual(vazios(visiveis));
    // Os textos do desgaste também foram esvaziados (não voltam ao marcar).
    await desgaste(page).check();
    expect(await valores(page, ["valorImpressora", "vidaUtil"])).toEqual(
      vazios(["valorImpressora", "vidaUtil"]),
    );
    await expect(page.locator('[aria-invalid="true"]')).toHaveCount(0);
  });
});

test("cenário 5: armazenamento bloqueado não impede o cálculo", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const bloquear = () => {
      throw new DOMException("bloqueado", "SecurityError");
    };
    Storage.prototype.getItem = bloquear;
    Storage.prototype.setItem = bloquear;
    Storage.prototype.removeItem = bloquear;
  });
  const erros = coletarErros(page);
  await page.goto("/");
  await expect(lembrar(page)).toBeDisabled();
  await expect(
    page.getByText(
      "Não é possível guardar neste dispositivo. A calculadora funciona normalmente.",
    ),
  ).toBeVisible();
  await expect(lembrar(page)).toHaveAccessibleDescription(
    "Não é possível guardar neste dispositivo. A calculadora funciona normalmente.",
  );
  await preencher(page, {
    precoRolo: "100",
    pesoRolo: "1000",
    consumo: "80",
  });
  await expect(custoTotal(page)).toHaveText("R$ 8,00");
  await page.getByRole("button", { name: "Nova impressão" }).click();
  await page.getByRole("button", { name: "Restaurar tudo" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Restaurar tudo" })
    .click();
  await expect(page.locator("#precoRolo")).toHaveValue("");
  expect(erros).toEqual([]);
  await verificarAcessibilidade(page);
});

test.describe("cenário 6: conteúdo corrompido é descartado sem erro", () => {
  const casos: Record<string, string> = {
    "JSON inválido": "{",
    "não é objeto": "[1,2]",
    "versão desconhecida": JSON.stringify({
      versao: 2,
      campos: CONFIGURACOES,
      desgaste: true,
    }),
    "desgaste não booleano": JSON.stringify({
      versao: 1,
      campos: CONFIGURACOES,
      desgaste: "sim",
    }),
    "valor inválido": JSON.stringify({
      versao: 1,
      campos: { ...CONFIGURACOES, tarifa: "abc" },
      desgaste: false,
    }),
    "valor que não é texto": JSON.stringify({
      versao: 1,
      campos: { ...CONFIGURACOES, potencia: 150 },
      desgaste: false,
    }),
    "maior que 2 KB": JSON.stringify({
      versao: 1,
      campos: CONFIGURACOES,
      desgaste: false,
      x: "a".repeat(3000),
    }),
  };

  for (const [nome, conteudo] of Object.entries(casos)) {
    test(nome, async ({ page }) => {
      await page.addInitScript(
        ([chave, valor]) => {
          if (!sessionStorage.getItem("semeado")) {
            localStorage.setItem(chave, valor);
            sessionStorage.setItem("semeado", "1");
          }
        },
        [CHAVE, conteudo] as const,
      );
      const erros = coletarErros(page);
      await page.goto("/");
      await expect(lembrar(page)).toBeEnabled();
      await expect(lembrar(page)).not.toBeChecked();
      await expect.poll(() => guardado(page)).toBeNull();
      expect(await valores(page, CONFIGURACAO_IDS.slice(0, 4))).toEqual(
        vazios(CONFIGURACAO_IDS.slice(0, 4)),
      );
      await abrirDetalhes(avancados(page));
      await expect(desgaste(page)).not.toBeChecked();
      await preencher(page, {
        precoRolo: "100",
        pesoRolo: "1000",
        consumo: "80",
      });
      await expect(custoTotal(page)).toHaveText("R$ 8,00");
      expect(erros).toEqual([]);
    });
  }
});
