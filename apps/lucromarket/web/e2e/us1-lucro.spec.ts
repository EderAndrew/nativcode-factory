import { expect, test } from "@playwright/test";

import {
  areaResultado,
  campo,
  preencherLucro,
  ROTULOS_LUCRO,
  verificarAcessibilidade,
} from "./helpers";

// T026 — User Story 1 (spec): lucro de uma venda no modo "Quanto eu lucro", ao vivo, sem
// botão de calcular. Cenários A, B, F, G e H da spec; mensagens de contracts/ui.md.

const CENARIO_A = {
  precoVenda: "100,00",
  custoProduto: "40,00",
  comissao: "16",
  tarifaFixa: "4,00",
  impostos: "3",
  frete: "8,00",
  embalagem: "2,00",
  publicidade: "3,00",
};

const CENARIO_B = {
  precoVenda: "50,00",
  custoProduto: "40,00",
  comissao: "20",
  tarifaFixa: "5,00",
};

const ORIENTACAO =
  "Informe o preço de venda e o custo do produto para ver o resultado.";
const CORRIJA = "Corrija os campos indicados para ver o resultado.";

test.beforeEach(async ({ page }, testInfo) => {
  // A US1 pede celular (320 px) e computador; o 390 px entra na US8.
  test.skip(testInfo.project.name === "celular-390");
  await page.goto("/");
});

test("Cenário A: lucro, margem, total de despesas e equilíbrio sem botão de calcular", async ({
  page,
}) => {
  await preencherLucro(page, CENARIO_A);
  const area = areaResultado(page);
  const painel = area.locator(".painel-lucro");
  await expect(painel).toContainText("Lucro líquido estimado");
  await expect(painel).toContainText("R$ 24,00");
  await expect(painel).toContainText("24,0% de margem");
  await expect(painel).toContainText("por unidade");
  await expect(area).toContainText(/Total de despesas\s*R\$ 76,00/);
  await expect(area).toContainText(/Preço de equilíbrio\s*R\$ 70,37/);
  await expect(page.getByRole("button", { name: /calcular/i })).toHaveCount(0);
  // Anúncio depois de 1.000 ms estáveis (research §8).
  await expect(page.locator("#anuncio-resultado")).toHaveText(
    "Lucro líquido estimado R$ 24,00, margem 24,0%.",
  );
  await verificarAcessibilidade(page);
});

test("Cenário B: prejuízo dito em texto e com sinal", async ({ page }) => {
  await preencherLucro(page, CENARIO_B);
  const painel = areaResultado(page).locator(".painel-prejuizo");
  await expect(painel).toContainText("Prejuízo estimado");
  await expect(painel).toContainText("−R$ 5,00");
  await expect(painel).toContainText("−10,0% de margem");
  await expect(areaResultado(page)).toContainText(
    /Preço de equilíbrio\s*R\$ 56,25/,
  );
  await verificarAcessibilidade(page);
});

test("Cenário F: equilíbrio, sem lucro nem prejuízo", async ({ page }) => {
  await preencherLucro(page, { ...CENARIO_B, precoVenda: "56,25" });
  const painel = areaResultado(page).locator(".painel-equilibrio");
  await expect(painel).toContainText("Sem lucro nem prejuízo");
  await expect(painel).toContainText("R$ 0,00");
  await expect(painel).toContainText("0,0% de margem");
});

test("opcionais vazios valem zero (Cenário H com custo 0)", async ({
  page,
}) => {
  await preencherLucro(page, {
    precoVenda: "100,00",
    custoProduto: "0,00",
    comissao: "16",
  });
  const area = areaResultado(page);
  await expect(area.locator(".painel-lucro")).toContainText("R$ 84,00");
  await expect(area.locator(".painel-lucro")).toContainText("84,0% de margem");
  await expect(area).toContainText(/Total de despesas\s*R\$ 16,00/);
  await expect(area).toContainText(
    "Com custos fixos zerados, qualquer preço acima de zero cobre os custos.",
  );
});

test("Cenário G: lucro e margem sem preço de equilíbrio, com a explicação", async ({
  page,
}) => {
  await preencherLucro(page, {
    precoVenda: "100,00",
    custoProduto: "10,00",
    comissao: "60",
    impostos: "40",
  });
  const area = areaResultado(page);
  await expect(area.locator(".painel-prejuizo")).toContainText("−R$ 10,00");
  await expect(area.locator(".painel-prejuizo")).toContainText(
    "−10,0% de margem",
  );
  await expect(area).toContainText(
    "Com comissão e impostos somando 100% ou mais, nenhum preço cobre os custos.",
  );
  await expect(area).not.toContainText(/Preço de equilíbrio\s*R\$/);
});

test("obrigatório vazio: orientação, sem valor financeiro; mensagem só depois de tocado", async ({
  page,
}) => {
  await preencherLucro(page, CENARIO_A);
  // Esvaziado sem sair do campo: o resultado orienta na hora; a mensagem espera o `blur`.
  const preco = campo(page, ROTULOS_LUCRO.precoVenda);
  await preco.fill("");
  await expect(preco).toBeFocused();
  const area = areaResultado(page);
  await expect(area).toContainText(ORIENTACAO);
  await expect(area).not.toContainText("R$");
  await expect(page.getByText("Informe o preço de venda.")).toHaveCount(0);
  await expect(preco).toHaveAttribute("aria-invalid", "false");
  await preco.blur();
  await expect(page.getByText("Informe o preço de venda.")).toBeVisible();
  await expect(preco).toHaveAttribute("aria-invalid", "true");
});

test("inválido: 'Corrija os campos indicados' na hora; mensagem ao sair do campo", async ({
  page,
}) => {
  await preencherLucro(page, CENARIO_A);
  const comissao = campo(page, ROTULOS_LUCRO.comissao);
  await comissao.fill("16%");
  const area = areaResultado(page);
  await expect(area).toContainText(CORRIJA);
  await expect(area).not.toContainText("R$");
  // Antes do `blur` e da pausa, nenhuma mensagem no campo.
  await expect(comissao).toHaveAttribute("aria-invalid", "false");
  await comissao.blur();
  const mensagem = page.getByText("Digite só o número, sem R$ ou %.");
  await expect(mensagem).toBeVisible();
  await expect(comissao).toHaveAttribute("aria-invalid", "true");
  const idErro = await mensagem.evaluate((el) => el.closest("[id]")?.id ?? "");
  expect(idErro).not.toBe("");
  await expect(comissao).toHaveAttribute(
    "aria-describedby",
    new RegExp(`\\b${idErro}\\b`),
  );
  // Corrigido, a mensagem some no `input` e o resultado volta.
  await comissao.fill("16");
  await expect(mensagem).toHaveCount(0);
  await expect(comissao).toHaveAttribute("aria-invalid", "false");
  await expect(area.locator(".painel-lucro")).toContainText("R$ 24,00");
  await verificarAcessibilidade(page);
});

test("a mensagem aparece depois de uma pausa na digitação, sem sair do campo", async ({
  page,
}) => {
  await preencherLucro(page, CENARIO_A);
  const frete = campo(page, ROTULOS_LUCRO.frete);
  await frete.fill("");
  await frete.pressSequentially("-8");
  await expect(frete).toBeFocused();
  await expect(page.getByText("Use um valor positivo.")).toBeVisible({
    timeout: 3_000,
  });
  await expect(frete).toHaveAttribute("aria-invalid", "true");
});

test("o marketplace é só um rótulo: nenhuma opção muda campos nem resultado (FR-011)", async ({
  page,
}) => {
  await preencherLucro(page, CENARIO_A);
  const area = areaResultado(page);
  await expect(area.locator(".painel-lucro")).toContainText("R$ 24,00");
  const marketplace = campo(page, "Marketplace");
  const opcoes = await marketplace
    .locator("option")
    .evaluateAll((els) => els.map((el) => el.textContent ?? ""));
  expect(opcoes).toEqual([
    "Não informado",
    "Mercado Livre",
    "Shopee",
    "Amazon",
    "Magalu",
    "TikTok Shop",
    "Outro",
  ]);
  for (const opcao of opcoes) {
    await marketplace.selectOption({ label: opcao });
    for (const [chave, rotulo] of Object.entries(ROTULOS_LUCRO)) {
      await expect(campo(page, rotulo)).toHaveValue(
        CENARIO_A[chave as keyof typeof CENARIO_A] ?? "",
      );
    }
    await expect(area.locator(".painel-lucro")).toContainText("R$ 24,00");
    await expect(area).toContainText(/Total de despesas\s*R\$ 76,00/);
  }
});

test("nenhuma rota de conta, cadastro ou login", async ({ page }) => {
  await expect(
    page.getByRole("link", { name: /entrar|login|cadastr|conta|senha/i }),
  ).toHaveCount(0);
  await expect(
    page.locator('input[type="password"], input[type="email"]'),
  ).toHaveCount(0);
});
