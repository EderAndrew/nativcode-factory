import { expect, type Locator, type Page, test } from "@playwright/test";

import { campo, verificarAcessibilidade } from "./helpers";

// T041 — User Story 4 (spec): "Comparar marketplaces" com preço e custo comuns, 2 ou 3
// cenários e a linha de classificação (contracts/ui.md, "Por modo" e "Resultado: Comparar
// marketplaces"; research §10; Cenários E, E2 e E3 da spec).

type CampoCenario =
  | "comissao"
  | "tarifaFixa"
  | "impostos"
  | "frete"
  | "embalagem"
  | "publicidade"
  | "outros";

const ROTULOS_CENARIO: Record<CampoCenario, string> = {
  comissao: "Comissão",
  tarifaFixa: "Tarifa fixa",
  impostos: "Impostos",
  frete: "Frete pago por você",
  embalagem: "Embalagem",
  publicidade: "Publicidade",
  outros: "Outros custos",
};

type ValoresCenario = Partial<Record<CampoCenario, string>> & {
  marketplace?: string;
};

function modo(page: Page, nome: string) {
  return page
    .getByRole("group", { name: "Modo de cálculo" })
    .getByRole("radio", { name: nome, exact: true });
}

/** Campo de um cenário pelo rótulo acessível ("Comissão, Cenário 2"). */
function campoCenario(page: Page, rotulo: string, numero: number): Locator {
  return campo(page, `${rotulo}, Cenário ${numero}`);
}

function cartao(page: Page, numero: number): Locator {
  return page.getByRole("article", { name: `Cenário ${numero}`, exact: true });
}

function classificacao(page: Page): Locator {
  return page.locator("#classificacao");
}

/** Marcador "Maior lucro" / "Menor prejuízo" / "Empate" no topo do cartão. */
function destaque(page: Page, numero: number): Locator {
  return cartao(page, numero).locator("[data-destaque]");
}

async function preencherCenario(
  page: Page,
  numero: number,
  valores: ValoresCenario,
): Promise<void> {
  await campoCenario(page, "Marketplace", numero).selectOption(
    valores.marketplace ?? "",
  );
  for (const [chave, rotulo] of Object.entries(ROTULOS_CENARIO)) {
    await campoCenario(page, rotulo, numero).fill(
      valores[chave as CampoCenario] ?? "",
    );
  }
}

async function preencherComuns(page: Page, preco: string, custo: string) {
  await campo(page, "Preço de venda").fill(preco);
  await campo(page, "Custo do produto").fill(custo);
}

/** Cenário E da spec. */
async function cenarioE(page: Page) {
  await preencherComuns(page, "100,00", "40,00");
  await preencherCenario(page, 1, {
    marketplace: "mercado-livre",
    comissao: "16",
    tarifaFixa: "4,00",
  });
  await preencherCenario(page, 2, {
    marketplace: "shopee",
    comissao: "20",
    tarifaFixa: "2,00",
  });
}

/** Linhas do pé do cartão: rótulo → valor. */
async function pe(page: Page, numero: number) {
  return cartao(page, numero)
    .locator("footer dl > div")
    .evaluateAll((linhas) =>
      Object.fromEntries(
        linhas.map((l) => [
          l.querySelector("dt")?.textContent?.trim(),
          l.querySelector("dd")?.textContent?.trim(),
        ]),
      ),
    );
}

test.beforeEach(async ({ page }, testInfo) => {
  // A US4 pede celular (320 px) e computador; o 390 px fica com a US8.
  test.skip(testInfo.project.name === "celular-390");
  page.on("dialog", (dialogo) => {
    throw new Error(`Diálogo inesperado: ${dialogo.message()}`);
  });
  await page.goto("/");
  await modo(page, "Comparar marketplaces").check();
});

test('cenário 1: preço e custo comuns num cartão "Produto"; cada cenário com marketplace, taxas e despesas próprios; o Cenário 1 é a simulação de "Quanto eu lucro"', async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { level: 2, name: "Comparação" }),
  ).toBeVisible();
  const produto = page.getByRole("group", { name: "Produto" });
  await expect(
    produto.getByLabel("Preço de venda", { exact: true }),
  ).toHaveValue("129,90");
  await expect(
    produto.getByLabel("Custo do produto", { exact: true }),
  ).toHaveValue("48,00");

  await expect(page.getByRole("article")).toHaveCount(2);
  for (const numero of [1, 2]) {
    const artigo = cartao(page, numero);
    await expect(
      artigo.getByRole("heading", { level: 3, name: `Cenário ${numero}` }),
    ).toBeVisible();
    await expect(
      artigo.getByLabel(`Marketplace, Cenário ${numero}`, { exact: true }),
    ).toBeVisible();
    for (const rotulo of Object.values(ROTULOS_CENARIO)) {
      await expect(
        artigo.getByLabel(`${rotulo}, Cenário ${numero}`, { exact: true }),
      ).toBeVisible();
    }
  }
  // Cenário 1 = valores do exemplo de "Quanto eu lucro"; Cenário 2 começa vazio.
  await expect(campoCenario(page, "Marketplace", 1)).toHaveValue(
    "mercado-livre",
  );
  await expect(campoCenario(page, "Comissão", 1)).toHaveValue("16,00");
  await expect(campoCenario(page, "Frete pago por você", 1)).toHaveValue(
    "12,00",
  );
  await expect(campoCenario(page, "Marketplace", 2)).toHaveValue("");
  for (const rotulo of Object.values(ROTULOS_CENARIO)) {
    await expect(campoCenario(page, rotulo, 2)).toHaveValue("");
  }

  // Mudar o Cenário 1 muda "Quanto eu lucro" (e vice-versa).
  await campoCenario(page, "Comissão", 1).fill("12");
  await modo(page, "Quanto eu lucro").check();
  await expect(campo(page, "Comissão")).toHaveValue("12");
  await campo(page, "Tarifa fixa").fill("3,00");
  await modo(page, "Comparar marketplaces").check();
  await expect(campoCenario(page, "Tarifa fixa", 1)).toHaveValue("3,00");
  // Os campos do 2º cenário não aparecem em "Quanto eu lucro".
  await modo(page, "Quanto eu lucro").check();
  await expect(page.locator("#comissao-1")).toHaveCount(0);
});

test('cenário 2 (Cenário E): lucro, margem, total de taxas e total de despesas por cenário; "Maior lucro: Cenário 1 (Mercado Livre)"', async ({
  page,
}) => {
  await cenarioE(page);

  await expect(classificacao(page)).toHaveText(
    "Maior lucro: Cenário 1 (Mercado Livre)",
  );
  expect(await pe(page, 1)).toEqual({
    "Lucro líquido": "R$ 40,00",
    Margem: "40,0%",
    "Total de taxas": "R$ 20,00",
    "Total de despesas": "R$ 60,00",
  });
  expect(await pe(page, 2)).toEqual({
    "Lucro líquido": "R$ 38,00",
    Margem: "38,0%",
    "Total de taxas": "R$ 22,00",
    "Total de despesas": "R$ 62,00",
  });
  // O destaque é texto no cartão, não só cor.
  await expect(destaque(page, 1)).toHaveText("Maior lucro");
  await expect(destaque(page, 2)).toHaveCount(0);
  // O anúncio do modo, depois da pausa (research §8).
  await expect(page.locator("#anuncio-resultado")).toHaveText(
    "Maior lucro: Cenário 1 (Mercado Livre).",
  );
});

test("cenário 3 (Cenário E2): empate anunciado, sem vencedor", async ({
  page,
}) => {
  await cenarioE(page);
  await campoCenario(page, "Tarifa fixa", 2).fill("0,00");

  await expect(classificacao(page)).toHaveText(
    "Empate no maior lucro: Cenário 1 (Mercado Livre) e Cenário 2 (Shopee)",
  );
  expect((await pe(page, 1))["Lucro líquido"]).toBe("R$ 40,00");
  expect((await pe(page, 2))["Lucro líquido"]).toBe("R$ 40,00");
  await expect(destaque(page, 1)).toHaveText("Empate");
  await expect(destaque(page, 2)).toHaveText("Empate");
  await expect(page.getByText("Maior lucro", { exact: true })).toHaveCount(0);
});

test("cenário 4: cenário inválido identificado, os válidos com resultado, sem classificação", async ({
  page,
}) => {
  await cenarioE(page);
  const comissao2 = campoCenario(page, "Comissão", 2);
  await comissao2.fill("abc");
  await comissao2.blur();

  await expect(comissao2).toHaveAttribute("aria-invalid", "true");
  await expect(classificacao(page)).toHaveText(
    "Corrija ou complete o Cenário 2 para comparar.",
  );
  expect((await pe(page, 1))["Lucro líquido"]).toBe("R$ 40,00");
  await expect(cartao(page, 2).locator("footer")).toHaveText(
    "Corrija os campos indicados neste cenário.",
  );
  await expect(cartao(page, 2).locator("footer dl")).toHaveCount(0);
  await expect(page.locator("[data-destaque]")).toHaveCount(0);
  // O erro anunciado cita o cenário.
  await expect(page.locator("#anuncio-erros")).toHaveText(
    "Comissão, Cenário 2: Digite só números, com vírgula ou ponto.",
  );

  // Sem preço e custo, nenhum cenário tem resultado e a orientação é a dos comuns.
  await comissao2.fill("20");
  await preencherComuns(page, "", "");
  await expect(classificacao(page)).toHaveText(
    "Informe o preço de venda e o custo do produto para comparar.",
  );
  for (const numero of [1, 2]) {
    await expect(cartao(page, numero).locator("footer")).toHaveText(
      "Informe o preço de venda e o custo do produto.",
    );
  }
});

test('cenário 5 (Cenário E3): todos com prejuízo, destaque "Menor prejuízo"', async ({
  page,
}) => {
  await preencherComuns(page, "50,00", "40,00");
  await preencherCenario(page, 1, { comissao: "20", tarifaFixa: "5,00" });
  await preencherCenario(page, 2, { comissao: "16", tarifaFixa: "6,00" });

  await expect(classificacao(page)).toHaveText(
    "Todos os cenários dão prejuízo. Menor prejuízo: Cenário 2",
  );
  expect((await pe(page, 1))["Prejuízo"]).toBe("−R$ 5,00");
  expect((await pe(page, 2))["Prejuízo"]).toBe("−R$ 4,00");
  await expect(destaque(page, 2)).toHaveText("Menor prejuízo");
  await expect(destaque(page, 1)).toHaveCount(0);
});

test("cenário 6: acrescentar e remover o 3º cenário, com o foco de research §10; nunca menos de 2 nem mais de 3", async ({
  page,
}) => {
  const acrescentar = page.getByRole("button", {
    name: "Acrescentar cenário",
    exact: true,
  });
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(page.getByRole("button", { name: /^Remover/ })).toHaveCount(0);

  await acrescentar.click();
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(campoCenario(page, "Marketplace", 3)).toBeFocused();
  await expect(acrescentar).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Remover/ })).toHaveCount(1);

  await preencherCenario(page, 3, { marketplace: "amazon", comissao: "15" });
  await expect(classificacao(page)).toContainText("Cenário");

  const remover = cartao(page, 3).getByRole("button", {
    name: "Remover Cenário 3",
    exact: true,
  });
  await remover.click();
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(acrescentar).toBeFocused();

  // Remover descarta os valores do Cenário 3.
  await acrescentar.click();
  await expect(campoCenario(page, "Marketplace", 3)).toHaveValue("");
  await expect(campoCenario(page, "Comissão", 3)).toHaveValue("");
});

test("cenário 7: o mesmo marketplace em dois cenários; distinguem-se pelo número", async ({
  page,
}) => {
  await cenarioE(page);
  await campoCenario(page, "Marketplace", 2).selectOption("mercado-livre");

  await expect(classificacao(page)).toHaveText(
    "Maior lucro: Cenário 1 (Mercado Livre)",
  );
  await expect(cartao(page, 1)).toBeVisible();
  await expect(cartao(page, 2)).toBeVisible();
  expect((await pe(page, 2))["Lucro líquido"]).toBe("R$ 38,00");
});

test('"Limpar" na comparação: 3º removido, 2 cenários e comuns vazios, sem classificação, mesmo modo, foco no preço de venda', async ({
  page,
}) => {
  await cenarioE(page);
  await page.getByRole("button", { name: "Acrescentar cenário" }).click();
  await preencherCenario(page, 3, { marketplace: "magalu", comissao: "10" });

  await page.getByRole("button", { name: "Limpar", exact: true }).click();

  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(campo(page, "Preço de venda")).toHaveValue("");
  await expect(campo(page, "Custo do produto")).toHaveValue("");
  for (const numero of [1, 2]) {
    await expect(campoCenario(page, "Marketplace", numero)).toHaveValue("");
    for (const rotulo of Object.values(ROTULOS_CENARIO)) {
      await expect(campoCenario(page, rotulo, numero)).toHaveValue("");
    }
  }
  await expect(classificacao(page)).toHaveText(
    "Informe o preço de venda e o custo do produto para comparar.",
  );
  await expect(page.locator("[data-destaque]")).toHaveCount(0);
  await expect(modo(page, "Comparar marketplaces")).toBeChecked();
  await expect(campo(page, "Preço de venda")).toBeFocused();
  await expect(page.locator("#anuncio-resultado")).toHaveText(
    "Simulação limpa",
  );
});

test("sem rolagem horizontal com 3 cenários, cenários um abaixo do outro no celular, e axe", async ({
  page,
}) => {
  await cenarioE(page);
  await page.getByRole("button", { name: "Acrescentar cenário" }).click();
  await preencherCenario(page, 3, {
    marketplace: "tiktok-shop",
    comissao: "x",
  });
  await campoCenario(page, "Comissão", 3).blur();

  const { rolagem, janela } = await page.evaluate(() => ({
    rolagem: document.documentElement.scrollWidth,
    janela: document.documentElement.clientWidth,
  }));
  expect(rolagem).toBeLessThanOrEqual(janela);

  const caixas = await page
    .getByRole("article")
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
  if (page.viewportSize()!.width < 640) {
    for (let i = 1; i < caixas.length; i++) {
      expect(caixas[i].y).toBeGreaterThanOrEqual(
        caixas[i - 1].y + caixas[i - 1].height,
      );
    }
  } else {
    // No computador, lado a lado (grade de research §10).
    expect(Math.abs(caixas[1].y - caixas[0].y)).toBeLessThan(1);
    expect(caixas[1].x).toBeGreaterThan(caixas[0].x);
  }
  await verificarAcessibilidade(page);

  // A classificação também passa no axe.
  await campoCenario(page, "Comissão", 3).fill("10");
  await expect(classificacao(page)).toHaveText(/^Maior lucro/);
  await verificarAcessibilidade(page);
});
