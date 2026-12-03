import { expect, test, type Page } from "@playwright/test";

import { abrir, verificarAcessibilidade } from "./helpers";

// US6 — Entrar em contato (spec.md, cenários 1–3; FR-016; contracts/ui.md, "Contato";
// research.md §11). Estado real: e-mail ainda não informado, então a seção não tem link
// nem endereço (cenário 3). O link `mailto:` com e-mail de teste é verificado em
// `src/content/derive.test.ts` e `src/components/render.test.tsx`.

const FINALIDADES =
  "Fale com a NativCode para enviar sugestões, feedback, dúvidas institucionais, propostas de parceria ou oportunidades.";

const ehCelular = () => test.info().project.name === "celular";
const secao = (page: Page) => page.locator("section#contato");

/** Escolhe "Contato" na navegação principal; no celular, abre o menu antes. */
async function irParaContato(page: Page) {
  if (ehCelular()) await page.getByRole("button", { name: "Menu" }).click();
  await page
    .getByRole("navigation", { name: "Principal" })
    .getByRole("link", { name: "Contato", exact: true })
    .click();
}

test.beforeEach(async ({ page }) => {
  await abrir(page);
});

test('"Contato" na navegação leva à seção (cenário 1)', async ({ page }) => {
  await irParaContato(page);
  await expect(page).toHaveURL(/#contato$/);
  await expect(secao(page)).toBeInViewport();
  await expect(
    page.getByRole("heading", { level: 2, name: "Vamos conversar?" }),
  ).toBeInViewport();
});

test("a seção diz para que serve o canal (cenário 1)", async ({ page }) => {
  const regiao = page.getByRole("region", { name: "Vamos conversar?" });
  await expect(regiao).toHaveAttribute("id", "contato");
  await expect(regiao).toContainText(FINALIDADES);
});

test("sem e-mail informado: nenhum link mailto e nenhum endereço (cenário 3)", async ({
  page,
}) => {
  await expect(secao(page)).toHaveCount(1);
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  const texto = await page.locator("body").innerText();
  expect(texto).not.toMatch(/[^\s@]+@[^\s@]+\.[^\s@]+/);
  // Sem formulário nem envio de dados (cenário 2).
  await expect(secao(page).locator("form, input, textarea")).toHaveCount(0);
});

test.describe("faixa escura nos dois temas", () => {
  for (const tema of ["light", "dark"] as const) {
    test(`tema ${tema}: fundo escuro e axe sem violações`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await abrir(page);
      await secao(page).scrollIntoViewIfNeeded();
      const { fundo, esquema, pagina } = await secao(page).evaluate((el) => {
        const estilo = getComputedStyle(el);
        return {
          fundo: estilo.backgroundColor,
          esquema: estilo.colorScheme,
          pagina: getComputedStyle(document.body).backgroundColor,
        };
      });
      expect(esquema).toContain("dark");
      // Fundo próprio, opaco e distinto do da página também no tema escuro (referência
      // `02`: faixa um pouco mais clara que o fundo).
      expect(fundo).toMatch(/^rgb\(/);
      expect(fundo).not.toBe(pagina);
      // Faixa escura: cada canal de cor do fundo abaixo de 0x20.
      const canais = (fundo.match(/\d+/g) ?? []).slice(0, 3).map(Number);
      expect(canais).toHaveLength(3);
      for (const c of canais) expect(c).toBeLessThan(0x20);
      await verificarAcessibilidade(page);
    });
  }
});
