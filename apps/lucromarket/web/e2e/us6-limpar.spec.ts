import { expect, type Page, test } from "@playwright/test";

import {
  areaResultado,
  campo,
  preencherLucro,
  ROTULOS_LUCRO,
  verificarAcessibilidade,
} from "./helpers";

// T037 — User Story 6 (spec): "Limpar" esvazia os modos sem confirmação, mantém tema e
// modo, leva o foco ao primeiro campo do modo e anuncia "Simulação limpa" (research §8;
// contracts/ui.md, "Limpar"). "Limpar" na comparação está em `us4-comparar.spec.ts`.

const ORIENTACAO_LUCRO =
  "Informe o preço de venda e o custo do produto para ver o resultado.";
const ORIENTACAO_PRECO =
  "Informe o custo do produto e a margem desejada para ver o preço.";

const ROTULOS_PRECO = [
  "Margem desejada",
  "Comissão",
  "Tarifa fixa",
  "Impostos",
  "Custo do produto",
  "Frete pago por você",
  "Embalagem",
  "Publicidade",
  "Outros custos",
];

function modo(page: Page, nome: string) {
  return page
    .getByRole("group", { name: "Modo de cálculo" })
    .getByRole("radio", { name: nome, exact: true });
}

function botaoLimpar(page: Page) {
  return page.getByRole("button", { name: "Limpar", exact: true });
}

/** Estado de cor da raiz: atributo da troca de tema e `color-scheme` calculado. */
function tema(page: Page) {
  return page.evaluate(() => ({
    atributo: document.documentElement.getAttribute("data-color-scheme"),
    esquema: getComputedStyle(document.documentElement).colorScheme,
  }));
}

async function conferirVazio(page: Page, rotulos: readonly string[]) {
  for (const rotulo of rotulos)
    await expect(campo(page, rotulo)).toHaveValue("");
  const marketplace = campo(page, "Marketplace");
  await expect(marketplace).toHaveValue("");
  await expect(marketplace.locator("option:checked")).toHaveText(
    "Não informado",
  );
}

test.beforeEach(async ({ page }, testInfo) => {
  // A US6 pede celular (320 px) e computador; o 390 px entra na US8.
  test.skip(testInfo.project.name === "celular-390");
  // Cenário 4: nenhuma confirmação (diálogo nativo) em nenhum momento.
  page.on("dialog", (dialogo) => {
    throw new Error(`Diálogo inesperado: ${dialogo.message()}`);
  });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
});

test('cenários 1 e 2 em "Quanto eu lucro": tudo vazio, sem resultado, mesmo modo e tema, foco e anúncio', async ({
  page,
}) => {
  await preencherLucro(page, {
    precoVenda: "100",
    comissao: "10",
    tarifaFixa: "5",
    impostos: "6",
    custoProduto: "40",
    frete: "8",
    embalagem: "2",
    publicidade: "3",
    outros: "1",
  });
  await campo(page, "Marketplace").selectOption("shopee");
  // Margem preenchida no outro modo também é limpa (os modos compartilham o estado).
  await modo(page, "Que preço cobrar").check();
  await campo(page, "Margem desejada").fill("25");
  await modo(page, "Quanto eu lucro").check();
  const area = areaResultado(page);
  await expect(area.locator(".painel")).toHaveCount(1);
  const temaAntes = await tema(page);

  await botaoLimpar(page).click();

  await conferirVazio(page, Object.values(ROTULOS_LUCRO));
  await expect(area.locator(".painel")).toHaveCount(0);
  await expect(area).toContainText(ORIENTACAO_LUCRO);
  await expect(modo(page, "Quanto eu lucro")).toBeChecked();
  expect(await tema(page)).toEqual(temaAntes);
  await expect(campo(page, "Marketplace")).toBeFocused();
  await expect(page.locator("#anuncio-resultado")).toHaveText(
    "Simulação limpa",
  );
  // A frase de orientação não toma o lugar do aviso depois da pausa de 1.000 ms.
  await page.waitForTimeout(1_500);
  await expect(page.locator("#anuncio-resultado")).toHaveText(
    "Simulação limpa",
  );

  await modo(page, "Que preço cobrar").check();
  await conferirVazio(page, ROTULOS_PRECO);
  await expect(area).toContainText(ORIENTACAO_PRECO);
});

test('cenários 1 e 2 em "Que preço cobrar": mantém o modo, foco no primeiro campo e sem mensagens de erro', async ({
  page,
}) => {
  await modo(page, "Que preço cobrar").check();
  await campo(page, "Margem desejada").fill("25");
  await campo(page, "Custo do produto").fill("abc");
  await campo(page, "Custo do produto").blur();
  await expect(
    page.getByText("Digite só números, com vírgula ou ponto."),
  ).toHaveCount(1);
  const temaAntes = await tema(page);

  await botaoLimpar(page).click();

  await conferirVazio(page, ROTULOS_PRECO);
  await expect(modo(page, "Que preço cobrar")).toBeChecked();
  expect(await tema(page)).toEqual(temaAntes);
  await expect(campo(page, "Marketplace")).toBeFocused();
  await expect(page.locator('[aria-invalid="true"]')).toHaveCount(0);
  await expect(page.locator("#anuncio-erros")).toHaveText("");
  const area = areaResultado(page);
  await expect(area.locator(".painel")).toHaveCount(0);
  await expect(area).toContainText(ORIENTACAO_PRECO);
  await expect(page.locator("#anuncio-resultado")).toHaveText(
    "Simulação limpa",
  );

  await modo(page, "Quanto eu lucro").check();
  await conferirVazio(page, Object.values(ROTULOS_LUCRO));
});

test("cenário 3: o exemplo inicial sai e não volta até recarregar", async ({
  page,
}) => {
  const area = areaResultado(page);
  await expect(area.getByText("Exemplo", { exact: true })).toBeVisible();

  await botaoLimpar(page).click();

  await expect(area.getByText("Exemplo", { exact: true })).toHaveCount(0);
  await expect(campo(page, "Preço de venda")).toHaveValue("");
  // Trocar de modo ou digitar não traz o exemplo de volta.
  await modo(page, "Que preço cobrar").check();
  await modo(page, "Quanto eu lucro").check();
  await campo(page, "Preço de venda").fill("50");
  await expect(area.getByText("Exemplo", { exact: true })).toHaveCount(0);
  await expect(campo(page, "Comissão")).toHaveValue("");

  await page.reload();
  await expect(area.getByText("Exemplo", { exact: true })).toBeVisible();
  await expect(campo(page, "Preço de venda")).toHaveValue("129,90");
});

test('cenário 4: "Limpar" é secundário, com ícone e texto, ao lado de "Dados da venda", longe da troca de modo, e sem diálogo', async ({
  page,
}) => {
  const secao = page.getByRole("region", { name: "Dados da venda" });
  const botao = secao.getByRole("button", { name: "Limpar", exact: true });
  await expect(botao).toBeVisible();
  await expect(botao).toHaveAttribute("type", "button");
  await expect(botao.locator("svg")).toHaveAttribute("aria-hidden", "true");
  // Secundário, como na referência visual: sem fundo nem contorno (variante
  // `fantasma`), texto suave; nunca o fundo da marca do botão principal.
  const visual = await botao.evaluate((el) => {
    const estilo = getComputedStyle(el);
    return {
      fundo: estilo.backgroundColor,
      borda: estilo.borderTopWidth,
      altura: el.getBoundingClientRect().height,
    };
  });
  expect(visual.fundo).toBe("rgba(0, 0, 0, 0)");
  expect(visual.borda).toBe("0px");
  expect(visual.altura).toBeGreaterThanOrEqual(44);
  // Na mesma linha do título "Dados da venda".
  const titulo = secao.getByRole("heading", { name: "Dados da venda" });
  const [caixaTitulo, caixaBotao] = await Promise.all([
    titulo.boundingBox(),
    botao.boundingBox(),
  ]);
  expect(caixaTitulo && caixaBotao).toBeTruthy();
  const meio = (c: { y: number; height: number }) => c.y + c.height / 2;
  expect(Math.abs(meio(caixaTitulo!) - meio(caixaBotao!))).toBeLessThan(12);
  // Fora do grupo da troca de modo.
  await expect(
    page.getByRole("group", { name: "Modo de cálculo" }).getByRole("button"),
  ).toHaveCount(0);

  // Sem confirmação: um clique e o formulário já está vazio (o `dialog` falharia).
  await botao.click();
  await expect(campo(page, "Preço de venda")).toHaveValue("");
  await verificarAcessibilidade(page);
});
