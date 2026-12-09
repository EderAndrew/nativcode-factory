import { expect, test, type Locator, type Page } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// T044 — User Story 6 (spec 008): "Ver um exemplo" com o Cenário C1, aviso de valores
// ilustrativos, nenhuma gravação enquanto o exemplo está ativo e saída por "Nova
// impressão" ou "Sair do exemplo" (cenários 1–5; FR-016; research §12).

const CHAVE = "printcost-configuracoes";

/** Cenário C1 da spec, como aparece nos campos. */
const C1: Readonly<Record<string, string>> = {
  precoRolo: "100",
  pesoRolo: "1000",
  consumo: "80",
  horas: "5",
  minutos: "0",
  potencia: "150",
  tarifa: "1,00",
  valorImpressora: "2500",
  vidaUtil: "5000",
  maoDeObra: "3",
  embalagem: "2",
  outros: "",
  margem: "30",
  taxas: "10",
};

const AVISO =
  "Exemplo com valores ilustrativos, não recomendações de consumo, tarifa, vida útil ou margem.";

/** Configurações lembradas antes do exemplo (versão 1 de data-model.md). */
const LEMBRADAS = {
  versao: 1,
  campos: {
    precoRolo: "120",
    pesoRolo: "1000",
    potencia: "200",
    tarifa: "0,9",
    valorImpressora: "",
    vidaUtil: "",
  },
  desgaste: false,
};

function painel(page: Page): Locator {
  return page.getByRole("region", { name: "Seu resultado" });
}

function valor(page: Page, rotulo: string): Locator {
  return painel(page)
    .locator("dt", { hasText: rotulo })
    .locator("xpath=following-sibling::dd[1]");
}

function aviso(page: Page): Locator {
  return page.getByRole("note").filter({ hasText: "Exemplo com valores" });
}

function avancados(page: Page): Locator {
  return page.locator("details", {
    has: page.locator("summary", { hasText: "Custos avançados" }),
  });
}

function desgaste(page: Page): Locator {
  return page.getByRole("checkbox", { name: "Incluir desgaste da impressora" });
}

function lembrar(page: Page): Locator {
  return page.getByRole("checkbox", {
    name: "Lembrar configurações neste dispositivo",
  });
}

async function verExemplo(page: Page) {
  await page.getByRole("button", { name: "Ver um exemplo" }).click();
}

/** Campos do desgaste: só existem na página com a opção marcada. */
const DESGASTE_IDS = ["valorImpressora", "vidaUtil"];

/** Valores dos campos; sem o desgaste marcado, os dois campos dele ficam de fora. */
async function valores(page: Page): Promise<Record<string, string>> {
  const comDesgaste = await desgaste(page).isChecked();
  const lidos: Record<string, string> = {};
  for (const id of Object.keys(C1)) {
    if (!comDesgaste && DESGASTE_IDS.includes(id)) continue;
    lidos[id] = await page.locator(`#${id}`).inputValue();
  }
  return lidos;
}

/** Sem o desgaste: o valor esperado nos campos que ficam na página. */
const semDesgaste = (v: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(v).filter(([id]) => !DESGASTE_IDS.includes(id)),
  );

const guardado = (page: Page) =>
  page.evaluate((chave) => localStorage.getItem(chave), CHAVE);

/** Grava as configurações lembradas antes do primeiro carregamento. */
async function comLembradas(page: Page) {
  await page.addInitScript(
    ([chave, valor]) => {
      if (sessionStorage.getItem("semeado")) return;
      sessionStorage.setItem("semeado", "1");
      localStorage.setItem(chave, valor);
    },
    [CHAVE, JSON.stringify(LEMBRADAS)] as const,
  );
}

test("cenário 1: os campos recebem o C1, com desgaste e a seção 03 aberta", async ({
  page,
}) => {
  await page.goto("/");
  await expect(aviso(page)).toHaveCount(0);
  await verExemplo(page);
  await expect(avancados(page)).toHaveAttribute("open", "");
  await expect(desgaste(page)).toBeChecked();
  expect(await valores(page)).toEqual(C1);
  await expect(valor(page, "Custo total de produção")).toHaveText("R$ 16,25");
  await expect(valor(page, "Preço de venda sugerido")).toContainText(
    "R$ 27,09",
  );
  await expect(valor(page, "Lucro estimado")).toHaveText("R$ 8,13");
  await expect(valor(page, "Margem efetiva")).toHaveText("30,01%");
  // Nenhuma mensagem de campo: o exemplo não "toca" os campos.
  await expect(page.locator("[aria-invalid='true']")).toHaveCount(0);
});

test("cenário 2: aviso visível no topo de 'Sua impressão', como nota", async ({
  page,
}) => {
  await page.goto("/");
  await verExemplo(page);
  await expect(aviso(page)).toBeVisible();
  await expect(aviso(page)).toContainText(AVISO);
  await expect(
    aviso(page).getByRole("button", { name: "Sair do exemplo" }),
  ).toBeVisible();
  // Antes da barra de ações, dentro de "Sua impressão" (contracts/ui.md).
  const secao = page.getByRole("region", { name: "Sua impressão" });
  await expect(secao.getByRole("note")).toHaveCount(1);
  const antes = await page.evaluate(() => {
    const nota = document.querySelector("[role='note']");
    const botao = [...document.querySelectorAll("button")].find(
      (b) => b.textContent?.trim() === "Nova impressão",
    );
    return Boolean(
      nota &&
      botao &&
      nota.compareDocumentPosition(botao) & Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
  expect(antes).toBe(true);
  await verificarAcessibilidade(page);
});

test("cenário 3: alterar um campo recalcula e mantém o aviso", async ({
  page,
}) => {
  await page.goto("/");
  await verExemplo(page);
  await page.locator("#consumo").fill("160");
  await expect(valor(page, "Custo total de produção")).toHaveText("R$ 24,25");
  await expect(aviso(page)).toBeVisible();
  await desgaste(page).uncheck();
  await expect(aviso(page)).toBeVisible();
});

test("cenário 4: com configurações lembradas, nada é gravado durante o exemplo", async ({
  page,
}) => {
  await comLembradas(page);
  await page.goto("/");
  await expect(page.locator("#precoRolo")).toHaveValue("120");
  await expect(lembrar(page)).toBeChecked();
  const antes = await guardado(page);
  expect(JSON.parse(antes ?? "null")).toEqual(LEMBRADAS);

  await verExemplo(page);
  await expect(page.locator("#precoRolo")).toHaveValue("100");
  await page.locator("#tarifa").fill("2");
  await desgaste(page).uncheck();
  await page.locator("#potencia").fill("300");
  // Dá tempo a qualquer gravação pendente.
  await page.waitForTimeout(300);
  expect(await guardado(page)).toBe(antes);
  await expect(lembrar(page)).toBeChecked();
});

test("cenário 4: sem configurações lembradas, o exemplo não cria a chave", async ({
  page,
}) => {
  await page.goto("/");
  await verExemplo(page);
  await page.waitForTimeout(300);
  expect(await guardado(page)).toBeNull();
});

for (const saida of ["Nova impressão", "Sair do exemplo"] as const) {
  test(`cenário 5: "${saida}" tira o exemplo e repõe as configurações lembradas`, async ({
    page,
  }) => {
    await comLembradas(page);
    await page.goto("/");
    await verExemplo(page);
    await page.locator("#tarifa").fill("2");
    await page.getByRole("button", { name: saida }).click();

    await expect(aviso(page)).toHaveCount(0);
    await expect(desgaste(page)).not.toBeChecked();
    expect(await valores(page)).toEqual(
      semDesgaste({
        ...Object.fromEntries(Object.keys(C1).map((id) => [id, ""])),
        ...LEMBRADAS.campos,
      }),
    );
    await expect(page.locator("#consumo")).toBeFocused();
    await expect(lembrar(page)).toBeChecked();
    expect(JSON.parse((await guardado(page)) ?? "null")).toEqual(LEMBRADAS);

    // Fora do exemplo, a gravação volta a funcionar.
    await page.locator("#tarifa").fill("0,95");
    await expect
      .poll(
        async () => JSON.parse((await guardado(page)) ?? "{}").campos?.tarifa,
      )
      .toBe("0,95");
  });

  test(`cenário 5: "${saida}" sem configurações lembradas deixa tudo vazio`, async ({
    page,
  }) => {
    await page.goto("/");
    await verExemplo(page);
    await page.getByRole("button", { name: saida }).click();
    await expect(aviso(page)).toHaveCount(0);
    await expect(desgaste(page)).not.toBeChecked();
    for (const v of Object.values(await valores(page))) expect(v).toBe("");
    await expect(page.locator("#consumo")).toBeFocused();
    expect(await guardado(page)).toBeNull();
    await expect(
      painel(page).getByText(
        "Informe preço, peso e consumo do material para ver o custo.",
      ),
    ).toBeVisible();
  });
}

test("fora do exemplo, 'Nova impressão' segue mantendo as configurações", async ({
  page,
}) => {
  await page.goto("/");
  for (const [id, texto] of Object.entries({
    precoRolo: "100",
    pesoRolo: "1000",
    consumo: "80",
  }))
    await page.locator(`#${id}`).fill(texto);
  await page.getByRole("button", { name: "Nova impressão" }).click();
  await expect(page.locator("#precoRolo")).toHaveValue("100");
  await expect(page.locator("#consumo")).toHaveValue("");
});

test("'Restaurar tudo' com o exemplo ativo esvazia tudo e tira o aviso", async ({
  page,
}) => {
  await page.goto("/");
  await verExemplo(page);
  await page.getByRole("button", { name: "Restaurar tudo" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Restaurar tudo" })
    .click();
  await expect(aviso(page)).toHaveCount(0);
  await expect(desgaste(page)).not.toBeChecked();
  for (const v of Object.values(await valores(page))) expect(v).toBe("");
  // Os textos do desgaste também foram esvaziados, não só escondidos.
  if ((await avancados(page).getAttribute("open")) === null)
    await avancados(page).locator("summary").click();
  await desgaste(page).check();
  await expect(page.locator("#valorImpressora")).toHaveValue("");
  await expect(page.locator("#vidaUtil")).toHaveValue("");
});
