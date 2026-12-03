import { expect, test } from "@playwright/test";

import { abrir } from "./helpers";

// US3 — Acessar um produto, sem cadastro (spec.md, cenário 3; FR-019, FR-020, NFR-015).
// O destino e o nome do link de acesso são verificados com o registro de teste em
// `src/content/derive.test.ts` e `src/components/render.test.tsx`: no estado real não há
// produto disponível.

for (const rota of ["/", "/privacidade/"]) {
  test.describe(`rota ${rota}`, () => {
    test.beforeEach(async ({ page }) => {
      await abrir(page, rota);
    });

    test("sem formulário, campo nem pedido de dado pessoal", async ({
      page,
    }) => {
      await expect(page.locator("form")).toHaveCount(0);
      await expect(page.locator("input, textarea, select")).toHaveCount(0);
      // A Política de privacidade cita "cadastro" para dizer que não há (FR-018); lá
      // basta a ausência de formulário e campos.
      if (rota !== "/") return;
      const texto = (await page.locator("body").innerText()).toLowerCase();
      for (const pedido of [
        "cadastre-se",
        "cadastro",
        "faça login",
        "entrar com",
        "seu e-mail",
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
