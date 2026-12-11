import { expect, test } from "@playwright/test";

import { abrir, verificarAcessibilidade } from "./helpers";

// US2 — Conhecer os produtos, no estado real: o Precifica está `disponivel` desde a
// publicação em produção (spec 005, FR-027) e o ReciboJá desde a verificação em produção
// (spec 006, FR-094), o OrçaPro desde a verificação em produção (spec 007, FR-069), o
// PrintCost desde a verificação em produção (spec 008, FR-028) e o LucroMarket desde a
// verificação em produção (spec 009, FR-058), então a seção mostra os cinco cards (contracts/ui.md, "Produtos"). O estado vazio é
// verificado com registros de teste em
// `src/components/render.test.tsx`.

test.beforeEach(async ({ page }) => {
  await abrir(page);
});

test("seção de produtos com título, apoio e os cards do Precifica, do ReciboJá, do OrçaPro, do PrintCost e do LucroMarket", async ({
  page,
}) => {
  const secao = page.locator("section#produtos");
  await expect(
    secao.getByRole("heading", { level: 2, name: "Nossos produtos" }),
  ).toBeVisible();
  await expect(secao).toContainText(
    "Ferramentas simples para resolver tarefas do dia a dia.",
  );
  await expect(secao).not.toContainText(
    "Nosso primeiro produto está quase pronto.",
  );
  await expect(secao.getByRole("heading", { level: 3 })).toHaveText([
    "Precifica",
    "ReciboJá",
    "OrçaPro",
    "PrintCost",
    "LucroMarket",
  ]);
  await expect(secao).toContainText("Ferramenta de precificação");
  await expect(secao).toContainText("Gratuito");

  const reciboja = secao.locator("article#reciboja");
  await expect(reciboja).toContainText("Documentos e produtividade");
  await expect(reciboja).toContainText("Gratuito");
  await expect(reciboja).toContainText(
    "Crie recibos profissionais em PDF gratuitamente, sem cadastro e em poucos segundos.",
  );
  await expect(reciboja).toContainText(
    "Valor por extenso escrito para você, pronto para baixar ou imprimir.",
  );
  await expect(reciboja.locator('[data-icone="recibo"]')).toBeVisible();

  const orcapro = secao.locator("article#orcapro");
  await expect(orcapro).toContainText("Documentos e produtividade");
  await expect(orcapro).toContainText("Gratuito");
  await expect(orcapro).toContainText(
    "Crie orçamentos profissionais em PDF gratuitamente, sem cadastro, e salve para editar depois.",
  );
  await expect(orcapro).toContainText(
    "Contas certas e documento pronto para enviar ao cliente.",
  );
  await expect(orcapro.locator('[data-icone="orcamento"]')).toBeVisible();

  const printcost = secao.locator("article#printcost");
  await expect(printcost).toContainText("Impressão 3D");
  await expect(printcost).toContainText("Gratuito");
  await expect(printcost).toContainText(
    "Calcule o custo de uma peça impressa em 3D e descubra por quanto vender, de graça e sem cadastro.",
  );
  await expect(printcost).toContainText(
    "Material, energia, desgaste e taxas na conta, com o lucro à vista.",
  );
  await expect(printcost.locator('[data-icone="impressora-3d"]')).toBeVisible();

  const lucromarket = secao.locator("article#lucromarket");
  await expect(lucromarket).toContainText("Marketplace");
  await expect(lucromarket).toContainText("Gratuito");
  await expect(lucromarket).toContainText(
    "Descubra quanto sobra de cada venda em marketplace, depois de comissões, frete e impostos, de graça e sem cadastro.",
  );
  await expect(lucromarket).toContainText(
    "Lucro, margem e preço de equilíbrio na hora, e o preço certo para a margem que você quer.",
  );
  await expect(
    lucromarket.locator('[data-icone="grafico-alta"]'),
  ).toBeVisible();
});

test("o card e o rodapé levam ao LucroMarket (spec 009, FR-058)", async ({
  page,
}) => {
  const card = page
    .locator("section#produtos")
    .getByRole("link", { name: "Acessar LucroMarket, site externo" });
  await expect(card).toHaveText("Acessar LucroMarket");
  await expect(card).toHaveAttribute(
    "href",
    "https://lucromarket.nativcode.com.br",
  );
  const rodape = page
    .locator("footer")
    .getByRole("link", { name: "LucroMarket", exact: true });
  await expect(rodape).toHaveAttribute(
    "href",
    "https://lucromarket.nativcode.com.br",
  );
});

test("o card e o rodapé levam ao PrintCost (spec 008, SC-018)", async ({
  page,
}) => {
  const card = page
    .locator("section#produtos")
    .getByRole("link", { name: "Acessar PrintCost, site externo" });
  await expect(card).toHaveText("Acessar PrintCost");
  await expect(card).toHaveAttribute(
    "href",
    "https://printcost.nativcode.com.br",
  );
  const rodape = page
    .locator("footer")
    .getByRole("link", { name: "PrintCost", exact: true });
  await expect(rodape).toHaveAttribute(
    "href",
    "https://printcost.nativcode.com.br",
  );
});

test("o card e o rodapé levam ao OrçaPro (spec 007, SC-018)", async ({
  page,
}) => {
  const card = page
    .locator("section#produtos")
    .getByRole("link", { name: "Acessar OrçaPro, site externo" });
  await expect(card).toHaveText("Acessar OrçaPro");
  await expect(card).toHaveAttribute(
    "href",
    "https://orcapro.nativcode.com.br",
  );
  const rodape = page
    .locator("footer")
    .getByRole("link", { name: "OrçaPro", exact: true });
  await expect(rodape).toHaveAttribute(
    "href",
    "https://orcapro.nativcode.com.br",
  );
});

test("o card e o rodapé levam ao ReciboJá (spec 006, SC-018)", async ({
  page,
}) => {
  const card = page
    .locator("section#produtos")
    .getByRole("link", { name: "Acessar ReciboJá, site externo" });
  await expect(card).toHaveText("Acessar ReciboJá");
  await expect(card).toHaveAttribute(
    "href",
    "https://reciboja.nativcode.com.br",
  );
  const rodape = page
    .locator("footer")
    .getByRole("link", { name: "ReciboJá", exact: true });
  await expect(rodape).toHaveAttribute(
    "href",
    "https://reciboja.nativcode.com.br",
  );
});

test("o card e o rodapé levam ao Precifica", async ({ page }) => {
  const card = page
    .locator("section#produtos")
    .getByRole("link", { name: "Acessar Precifica, site externo" });
  await expect(card).toHaveAttribute(
    "href",
    "https://precifica.nativcode.com.br",
  );
  const rodape = page
    .locator("footer")
    .getByRole("link", { name: "Precifica", exact: true });
  await expect(rodape).toHaveAttribute(
    "href",
    "https://precifica.nativcode.com.br",
  );
});

test("sem avaliações, depoimentos, números de usuários ou métricas (FR-004)", async ({
  page,
}) => {
  const textoDaPagina = (await page.locator("body").innerText()).toLowerCase();
  for (const proibido of [
    "avaliaç",
    "depoimento",
    "estrelas",
    "usuários ativos",
    "clientes satisfeitos",
    "downloads",
    "nota ",
  ]) {
    expect(textoDaPagina).not.toContain(proibido);
  }
  // Nada de "+1.000 usuários", "10 mil clientes" etc.
  expect(textoDaPagina).not.toMatch(
    /\+?\d[\d.]*\s*(mil\s+)?(usuários|clientes|pessoas|empresas|downloads)/,
  );
});

test("acessibilidade (axe)", async ({ page }) => {
  await verificarAcessibilidade(page);
});
