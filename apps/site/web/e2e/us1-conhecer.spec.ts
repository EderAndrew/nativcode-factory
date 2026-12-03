import { expect, test, type Page } from "@playwright/test";

import { abrir, verificarAcessibilidade } from "./helpers";

// US1 — Conhecer a NativCode (spec.md; contracts/ui.md, "Seção principal" e "Sobre").

const TITULO = "Problemas reais. Soluções simples.";
const APOIO =
  "Criamos produtos digitais que simplificam o cotidiano de pessoas e negócios. Tecnologia intuitiva, acessível e desenvolvida para resolver o que realmente importa.";
const CHAMADA = "Conheça nossos produtos";

const PILARES = [
  ["Simplicidade", "Produtos intuitivos, objetivos e fáceis de utilizar."],
  [
    "Qualidade",
    "Experiências cuidadosamente desenvolvidas, com atenção aos detalhes e à confiabilidade.",
  ],
  [
    "Segurança e privacidade",
    "Respeito às informações dos usuários e adoção de boas práticas de segurança.",
  ],
  [
    "Inovação com propósito",
    "Tecnologia aplicada à resolução de problemas reais, evitando complexidade desnecessária.",
  ],
] as const;

const chamada = (page: Page) => page.getByRole("link", { name: CHAMADA });

/**
 * O elemento com foco é o primeiro focável a partir do início de `#produtos`: a navegação
 * por âncora moveu o ponto de partida do `Tab` para a seção (research.md §7).
 */
async function focoPartiuDeProdutos(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const secao = document.getElementById("produtos");
    const ativo = document.activeElement;
    if (!secao || !ativo || ativo === document.body) return false;
    const focaveis = [
      ...document.querySelectorAll<HTMLElement>(
        "a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])",
      ),
    ].filter(
      (el) =>
        el.checkVisibility() &&
        (secao.contains(el) ||
          Boolean(
            secao.compareDocumentPosition(el) &
            Node.DOCUMENT_POSITION_FOLLOWING,
          )),
    );
    return focaveis[0] === ativo;
  });
}

test.beforeEach(async ({ page }) => {
  await abrir(page);
});

test("título, apoio e chamada visíveis sem rolar", async ({ page }) => {
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveCount(1);
  await expect(h1).toHaveText(TITULO);
  await expect(h1).toBeInViewport({ ratio: 1 });
  await expect(page.getByText(APOIO, { exact: true })).toBeInViewport({
    ratio: 1,
  });
  await expect(chamada(page)).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("a chamada leva a #produtos por clique", async ({ page }) => {
  await expect(chamada(page)).toHaveAttribute("href", "#produtos");
  await chamada(page).click();
  await expect(page).toHaveURL(/#produtos$/);
  await expect(page.locator("#produtos")).toBeInViewport();
  await page.keyboard.press("Tab");
  expect(await focoPartiuDeProdutos(page)).toBe(true);
});

test("a chamada leva a #produtos pelo teclado (Enter)", async ({ page }) => {
  await chamada(page).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#produtos$/);
  await expect(page.locator("#produtos")).toBeInViewport();
  await page.keyboard.press("Tab");
  expect(await focoPartiuDeProdutos(page)).toBe(true);
});

test("vitrine decorativa: oculta, sem focáveis, sem link e com o exemplo", async ({
  page,
}) => {
  const vitrine = page.locator("[data-vitrine]");
  await expect(vitrine).toHaveAttribute("aria-hidden", "true");
  await expect(vitrine).toBeVisible();
  await expect(vitrine).toContainText("Exemplo");
  await expect(vitrine).toContainText("Precifica");
  await expect(vitrine).toContainText("R$ 1.200,00");
  await expect(vitrine).toContainText("30%");
  await expect(vitrine).toContainText("R$ 1.714,29");
  await expect(
    vitrine.locator("a, button, input, select, textarea, [tabindex]"),
  ).toHaveCount(0);
});

test("Sobre: título, texto e os quatro pilares na ordem", async ({ page }) => {
  const sobre = page.locator("section#sobre");
  await expect(
    sobre.getByRole("heading", {
      level: 2,
      name: "Menos complexidade. Mais valor.",
    }),
  ).toBeVisible();
  await expect(sobre).toContainText(
    "Acreditamos que a tecnologia deve resolver problemas, não criar novos. Desenvolvemos produtos digitais independentes, com foco em simplicidade, qualidade e nas necessidades reais das pessoas.",
  );

  const itens = sobre.getByRole("list").getByRole("listitem");
  await expect(itens).toHaveCount(4);
  await expect(sobre.locator("ol > li")).toHaveCount(4);
  for (const [i, [titulo, descricao]] of PILARES.entries()) {
    const item = itens.nth(i);
    await expect(item.getByRole("heading", { level: 3 })).toHaveText(titulo);
    await expect(item).toContainText(descricao);
    // A numeração "01"–"04" é visual: a lista ordenada já informa a posição.
    await expect(item.locator('[aria-hidden="true"]')).toHaveText(
      String(i + 1).padStart(2, "0"),
    );
  }
});

test("acessibilidade (axe)", async ({ page }) => {
  await verificarAcessibilidade(page);
});
