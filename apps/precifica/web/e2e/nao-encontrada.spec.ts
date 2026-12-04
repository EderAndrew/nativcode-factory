import { expect, test } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// Página 404 do próprio Precifica, em português (spec 005, contracts/cabecalhos.md,
// "Endereços": `https://precifica.nativcode.com.br/nao-existe-<n>` → 404, página "não
// encontrada" do Precifica). O Nginx serve /404.html com o status 404.
const ENDERECO = "/nao-existe-e2e";

test.describe("página não encontrada", () => {
  test("status 404, título e texto em português, com volta para a calculadora", async ({
    page,
  }) => {
    const resposta = await page.goto(ENDERECO);
    expect(resposta?.status()).toBe(404);
    await expect(page).toHaveTitle("Página não encontrada — Precifica");
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
    await expect(
      page.getByRole("heading", { level: 1, name: "Página não encontrada" }),
    ).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByText("This page could not be found")).toHaveCount(0);

    const voltar = page.getByRole("link", { name: "Ir para a calculadora" });
    await expect(voltar).toHaveAttribute("href", "/");
    await voltar.click();
    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("heading", { level: 1, name: "Precifica" }),
    ).toBeVisible();
  });

  test("não indexada pelos buscadores", async ({ page }) => {
    await page.goto(ENDERECO);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
  });

  test("sem violações de acessibilidade e sem rolagem horizontal a 200%", async ({
    page,
  }) => {
    await page.goto(ENDERECO);
    await verificarAcessibilidade(page);
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
});
