import { expect, type Locator, type Page, test } from "@playwright/test";

import {
  areaResultado,
  campo,
  preencherLucro,
  verificarAcessibilidade,
} from "./helpers";

// T032 — User Story 3 (spec): "Como o preço se divide". Lista com os grupos expansíveis
// (`<details>` não exclusivos), barra `aria-hidden` (research §9) e prejuízo marcado sem
// depender de cor (marca do preço, hachura e rótulo "Prejuízo"). Exemplo inicial = REF.

const CENARIO_B = {
  precoVenda: "50,00",
  custoProduto: "40,00",
  comissao: "20",
  tarifaFixa: "5,00",
};

function composicao(page: Page): Locator {
  return areaResultado(page).locator(".composicao");
}

function grupo(page: Page, nome: string): Locator {
  return composicao(page).locator("details", {
    has: page.locator("summary", { hasText: nome }),
  });
}

/** "R$ 1.234,56", "− R$ 5,00" ou "−R$ 5,00" → centavos com sinal. */
function centavos(texto: string): number {
  const negativo = texto.includes("−");
  const numero = Number(texto.replace(/[^\d,]/g, "").replace(",", "."));
  return Math.round(numero * 100) * (negativo ? -1 : 1);
}

async function valorDe(linha: Locator): Promise<number> {
  return centavos((await linha.locator(".valor").first().textContent()) ?? "");
}

test.beforeEach(async ({ page }, testInfo) => {
  // A US3 pede celular (320 px) e computador; o 390 px entra na US8.
  test.skip(testInfo.project.name === "celular-390");
  await page.goto("/");
});

test("cenário 1: a lista mostra preço, grupos, total e lucro que fecham ao centavo", async ({
  page,
}) => {
  const lista = composicao(page);
  await expect(
    lista.getByRole("heading", { level: 3, name: "Como o preço se divide" }),
  ).toBeVisible();
  await expect(lista).toContainText(/Preço de venda\s*R\$ 129,90/);
  await expect(lista).toContainText(/Custos operacionais\s*− R\$ 68,50/);
  await expect(lista).toContainText(/Taxas da plataforma\s*− R\$ 24,78/);
  await expect(lista).toContainText(/Impostos\s*− R\$ 7,79/);
  await expect(lista).toContainText(/Total de despesas\s*R\$ 101,07/);
  await expect(lista).toContainText(/Lucro líquido\s*R\$ 28,83/);

  // Soma fecha: grupos = total; preço − total = lucro.
  const valor = async (id: string) =>
    valorDe(lista.locator(`[data-linha="${id}"]`));
  const preco = await valor("preco");
  const operacionais = await valor("operacionais");
  const plataforma = await valor("plataforma");
  const impostos = await valor("impostos");
  const total = await valor("total");
  const lucro = await valor("resultado");
  expect(-(operacionais + plataforma + impostos)).toBe(total);
  expect(preco - total).toBe(lucro);
});

test("cenário 2: cada grupo expande (mouse e teclado) e mostra os itens; vários abertos ao mesmo tempo", async ({
  page,
}) => {
  const taxas = grupo(page, "Taxas da plataforma");
  const custos = grupo(page, "Custos operacionais");
  const impostos = grupo(page, "Impostos");

  // Fechados no início: os itens não aparecem.
  await expect(taxas.getByText("Comissão (16,00%)")).toBeHidden();

  await taxas.locator("summary").click();
  await expect(taxas).toHaveAttribute("open", "");
  await expect(taxas.getByText("Comissão (16,00%)")).toBeVisible();
  await expect(taxas).toContainText(/Comissão \(16,00%\)\s*− R\$ 20,78/);
  await expect(taxas).toContainText(/Tarifa fixa\s*− R\$ 4,00/);

  // Teclado: foco no resumo e Enter.
  await custos.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(custos).toHaveAttribute("open", "");
  await expect(custos).toContainText(/Custo do produto\s*− R\$ 48,00/);
  await expect(custos).toContainText(/Frete pago por você\s*− R\$ 12,00/);
  await expect(custos).toContainText(/Embalagem\s*− R\$ 3,50/);
  await expect(custos).toContainText(/Publicidade\s*− R\$ 5,00/);
  // Item zero aparece como R$ 0,00 dentro do grupo.
  await expect(custos).toContainText(/Outros custos\s*R\$ 0,00/);

  await impostos.locator("summary").press("Space");
  await expect(impostos).toContainText(/Impostos \(6,00%\)\s*− R\$ 7,79/);

  // Não exclusivos: os três continuam abertos.
  await expect(taxas).toHaveAttribute("open", "");
  await expect(custos).toHaveAttribute("open", "");
  await expect(impostos).toHaveAttribute("open", "");

  await verificarAcessibilidade(page);
});

test("cenário 3: com lucro, a barra divide o preço entre os grupos e o lucro", async ({
  page,
}) => {
  const barra = composicao(page).locator(".composicao-barra");
  await expect(barra).toHaveAttribute("aria-hidden", "true");
  const segmentos = barra.locator("[data-segmento]");
  await expect(segmentos).toHaveCount(4);
  expect(
    await segmentos.evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-segmento")),
    ),
  ).toEqual(["operacionais", "plataforma", "impostos", "lucro"]);

  // Larguras proporcionais aos valores (sobre o preço): 68,50 / 129,90 ≈ 52,7%.
  const largura = await barra.evaluate(
    (el) => el.getBoundingClientRect().width,
  );
  const operacionais = await segmentos
    .first()
    .evaluate((el) => el.getBoundingClientRect().width);
  expect(operacionais / largura).toBeCloseTo(6850 / 12990, 1);

  // Sem marca do preço nem prejuízo com lucro.
  await expect(barra.locator(".barra-marca-preco")).toHaveCount(0);
  await expect(barra.locator(".barra-excedente")).toHaveCount(0);
});

test("cenário 4: com prejuízo, as despesas passam da marca do preço e o excedente é o prejuízo", async ({
  page,
}) => {
  await preencherLucro(page, CENARIO_B);
  const lista = composicao(page);
  await expect(lista).toContainText(/Total de despesas\s*R\$ 55,00/);
  await expect(lista).toContainText(/Prejuízo\s*−R\$ 5,00/);
  await expect(lista).not.toContainText("Lucro líquido");

  const barra = lista.locator(".composicao-barra");
  await expect(barra).toHaveAttribute("aria-hidden", "true");
  // Grupo com total zero (Impostos) não tem segmento; sem segmento de lucro.
  expect(
    await barra
      .locator("[data-segmento]")
      .evaluateAll((els) => els.map((el) => el.getAttribute("data-segmento"))),
  ).toEqual(["operacionais", "plataforma"]);

  const marca = barra.locator(".barra-marca-preco");
  await expect(marca).toBeVisible();
  await expect(barra).toContainText("Preço de venda");
  const excedente = barra.locator(".barra-excedente");
  await expect(excedente).toBeVisible();
  await expect(barra).toContainText("Prejuízo");

  // A marca fica em 50/55 da barra; o excedente vai da marca ao fim, hachurado.
  const trilho = barra.locator(".barra-trilho");
  const t = await trilho.evaluate((el) => el.getBoundingClientRect());
  const m = await marca.evaluate((el) => el.getBoundingClientRect());
  const e = await excedente.evaluate((el) => el.getBoundingClientRect());
  const centroMarca = m.left + m.width / 2 - t.left;
  expect(centroMarca / t.width).toBeCloseTo(5000 / 5500, 1);
  expect(Math.abs(e.left - (t.left + (t.width * 5000) / 5500))).toBeLessThan(2);
  expect(Math.abs(e.right - t.right)).toBeLessThan(1);
  const fundo = await excedente.evaluate(
    (el) => getComputedStyle(el).backgroundImage,
  );
  expect(fundo).toContain("repeating-linear-gradient");

  // Nada fica para fora da página em 320 px.
  const rolagem = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(rolagem).toBeLessThanOrEqual(0);

  await verificarAcessibilidade(page);
});

test("cenário 5: a informação da barra está na lista em texto e não depende só de cor", async ({
  page,
}) => {
  // Lucro: cada segmento corresponde a uma linha com nome e valor.
  const lista = composicao(page);
  for (const id of ["operacionais", "plataforma", "impostos", "resultado"]) {
    const linha = lista.locator(`[data-linha="${id}"]`);
    await expect(linha).toHaveText(/\S+.*R\$ \d/);
  }
  await verificarAcessibilidade(page);

  // Equilíbrio: sem segmento de lucro; a linha diz "Lucro líquido R$ 0,00".
  await preencherLucro(page, { precoVenda: "100,00", custoProduto: "100,00" });
  await expect(lista).toContainText(/Lucro líquido\s*R\$ 0,00/);
  expect(
    await lista
      .locator(".composicao-barra [data-segmento]")
      .evaluateAll((els) => els.map((el) => el.getAttribute("data-segmento"))),
  ).toEqual(["operacionais"]);

  // Prejuízo identificado por texto e sinal, e o campo volta a responder.
  await campo(page, "Preço de venda").fill("80,00");
  await expect(lista).toContainText(/Prejuízo\s*−R\$ 20,00/);
});
