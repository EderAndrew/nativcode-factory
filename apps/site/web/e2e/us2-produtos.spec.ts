import { expect, test } from "@playwright/test";

import { abrir, verificarAcessibilidade } from "./helpers";

// US2 — Conhecer os produtos, no estado real: o Precifica está `disponivel` desde a
// publicação em produção (spec 005, FR-027), então a seção mostra o card dele
// (contracts/ui.md, "Produtos"). O estado vazio é verificado com registros de teste em
// `src/components/render.test.tsx`.

test.beforeEach(async ({ page }) => {
  await abrir(page);
});

test("seção de produtos com título, apoio e o card do Precifica", async ({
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
  ]);
  await expect(secao).toContainText("Ferramenta de precificação");
  await expect(secao).toContainText("Gratuito");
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
