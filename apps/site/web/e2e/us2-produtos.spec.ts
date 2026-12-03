import { expect, test } from "@playwright/test";

import { abrir, verificarAcessibilidade } from "./helpers";

// US2 — Conhecer os produtos, no estado real: o Precifica está `nao-publicado`, então a
// seção mostra o estado vazio (FR-007; contracts/ui.md, "Produtos"). O card com produto
// disponível é verificado em `src/components/render.test.tsx`.

test.beforeEach(async ({ page }) => {
  await abrir(page);
});

test("seção de produtos com título, apoio e estado vazio", async ({ page }) => {
  const secao = page.locator("section#produtos");
  await expect(
    secao.getByRole("heading", { level: 2, name: "Nossos produtos" }),
  ).toBeVisible();
  await expect(secao).toContainText(
    "Ferramentas simples para resolver tarefas do dia a dia.",
  );
  await expect(secao).toContainText(
    "Nosso primeiro produto está quase pronto. Enquanto isso, fale com a gente.",
  );
  const contato = secao.getByRole("link", { name: "Fale com a gente" });
  await expect(contato).toHaveAttribute("href", "#contato");
  await expect(secao.getByRole("heading", { level: 3 })).toHaveCount(0);
});

test("nenhum link para o Precifica na página nem no rodapé", async ({
  page,
}) => {
  await expect(
    page.locator('a[href*="precifica.nativcode.com.br"]'),
  ).toHaveCount(0);
  await expect(page.locator("footer")).not.toContainText("Precifica");
  // A vitrine (decorativa) é o único lugar com o nome; não é link (FR-002a).
  await expect(page.locator("main a", { hasText: "Precifica" })).toHaveCount(0);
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
