import { expect, test } from "@playwright/test";

import { abrir } from "./helpers";

// US3 — Acessar um produto, sem cadastro (spec.md, cenário 3; FR-019, FR-020, NFR-015).
// O destino e o nome do link de acesso ao Precifica (disponível desde a spec 005,
// FR-027) estão em `us2-produtos.spec.ts` e em `src/components/render.test.tsx`.

for (const rota of ["/", "/privacidade/"]) {
  test.describe(`rota ${rota}`, () => {
    test.beforeEach(async ({ page }) => {
      await abrir(page, rota);
    });

    test("nenhum formulário além do de contato, nem pedido de cadastro", async ({
      page,
    }) => {
      // Spec 004: a página inicial tem só o formulário de contato (e-mail, título,
      // mensagem e o campo isca); as demais rotas, nenhum.
      if (rota === "/") {
        await expect(page.locator("form")).toHaveCount(1);
        await expect(page.locator("form")).toHaveAttribute(
          "action",
          "/api/contato",
        );
        const nomes = await page
          .locator("input, textarea, select")
          .evaluateAll((campos) =>
            campos.map((c) => c.getAttribute("name") ?? ""),
          );
        expect(nomes.sort()).toEqual(
          ["email", "mensagem", "site_web", "titulo"].sort(),
        );
      } else {
        await expect(page.locator("form")).toHaveCount(0);
        await expect(page.locator("input, textarea, select")).toHaveCount(0);
      }
      // A Política de privacidade cita "cadastro" para dizer que não há (FR-018); lá
      // basta a ausência de formulário e campos.
      if (rota !== "/") return;
      // As descrições do ReciboJá (spec 006, FR-094), do OrçaPro (spec 007, FR-069), do
      // PrintCost (spec 008, FR-028) e do LucroMarket (spec 009, FR-058) dizem "sem cadastro": negam o pedido, não o fazem. Só essa expressão sai antes da
      // busca.
      const texto = (await page.locator("body").innerText())
        .toLowerCase()
        .replaceAll("sem cadastro", "");
      for (const pedido of [
        "cadastre-se",
        "cadastro",
        "faça login",
        "entrar com",
        "seu nome",
        "cpf",
        "telefone",
      ]) {
        expect(texto).not.toContain(pedido);
      }
    });

    test("nenhum link abre em nova aba", async ({ page }) => {
      await expect(page.locator("a[target]")).toHaveCount(0);
    });

    test("todo link externo usa https://", async ({ page }) => {
      const hrefs = await page
        .locator("a[href]")
        .evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
      expect(hrefs.length).toBeGreaterThan(0);
      const externos = hrefs.filter(
        (href) =>
          !href.startsWith("#") &&
          !href.startsWith("/") &&
          !href.startsWith("mailto:"),
      );
      for (const href of externos) {
        expect(href).toMatch(/^https:\/\//);
      }
    });

    test("nenhum link para termos de uso (FR-019)", async ({ page }) => {
      await expect(page.getByRole("link", { name: /termos/i })).toHaveCount(0);
      await expect(page.locator('a[href*="termos"]')).toHaveCount(0);
    });
  });
}
