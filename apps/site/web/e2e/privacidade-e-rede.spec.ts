import { expect, test, type Page } from "@playwright/test";

import { abrir, verificarAcessibilidade } from "./helpers";

// Privacidade e rede (SC-003, SC-013; FR-015, FR-018, FR-020; NFR-015). O site não chama
// outros domínios, não faz requisições depois de carregar (a única exceção, da spec 004,
// é o envio do formulário de contato pelo próprio visitante, coberto em
// `us6-contato.spec.ts`) e só guarda a escolha de tema.

const ROTAS = ["/", "/privacidade/"] as const;

/** Registra as requisições da página a partir de agora. */
function gravarRequisicoes(page: Page): URL[] {
  const urls: URL[] = [];
  page.on("request", (req) => urls.push(new URL(req.url())));
  return urls;
}

/** Cookies, `sessionStorage`, chaves do `localStorage` e bancos IndexedDB. */
async function armazenado(page: Page) {
  const cookies = await page.context().cookies();
  const navegador = await page.evaluate(async () => ({
    local: Object.keys(localStorage),
    sessao: sessionStorage.length,
    bancos: (await indexedDB.databases()).length,
  }));
  return { cookies: cookies.length, ...navegador };
}

for (const rota of ROTAS) {
  test.describe(`rota ${rota}`, () => {
    test("nenhuma requisição a outro domínio", async ({ page, baseURL }) => {
      const urls = gravarRequisicoes(page);
      await abrir(page, rota);
      await page.waitForLoadState("networkidle");
      expect(urls.length).toBeGreaterThan(0);
      const origem = new URL(baseURL ?? "").origin;
      expect(urls.map((u) => u.origin).filter((o) => o !== origem)).toEqual([]);
    });

    test("nenhuma requisição depois do carregamento, nem ao usar a página", async ({
      page,
    }) => {
      await abrir(page, rota);
      await page.waitForLoadState("networkidle");
      const urls = gravarRequisicoes(page);
      // Rolar até o fim, abrir o menu (celular) e trocar o tema.
      await page.mouse.wheel(0, 10_000);
      if (test.info().project.name === "celular")
        await page.getByRole("button", { name: "Menu" }).click();
      await page.getByRole("button", { name: /^Usar tema/ }).click();
      await page.waitForTimeout(1_000);
      expect(urls.map(String)).toEqual([]);
    });

    test("nada guardado além de color-scheme", async ({ page }) => {
      await abrir(page, rota);
      expect(await armazenado(page)).toEqual({
        cookies: 0,
        local: [],
        sessao: 0,
        bancos: 0,
      });
      if (test.info().project.name === "celular")
        await page.getByRole("button", { name: "Menu" }).click();
      await page.getByRole("button", { name: /^Usar tema/ }).click();
      expect(await armazenado(page)).toEqual({
        cookies: 0,
        local: ["color-scheme"],
        sessao: 0,
        bancos: 0,
      });
    });

    test("todo link interno tem destino existente", async ({
      page,
      request,
      baseURL,
    }) => {
      await abrir(page, rota);
      const hrefs = await page
        .locator("a[href]")
        .evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
      const origem = new URL(baseURL ?? "").origin;
      expect(hrefs.length).toBeGreaterThan(0);

      for (const href of new Set(hrefs)) {
        const alvo = new URL(href, `${origem}${rota}`);
        if (alvo.origin !== origem) continue; // externos: só produtos (US3)
        const resposta = await request.get(alvo.pathname);
        expect(resposta.status(), href).toBe(200);
        if (alvo.hash) {
          const id = decodeURIComponent(alvo.hash.slice(1));
          const html = await resposta.text();
          expect(html, href).toContain(`id="${id}"`);
        }
      }
    });

    test("axe sem violações nos dois temas", async ({ page }) => {
      for (const tema of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme: tema });
        await abrir(page, rota);
        await verificarAcessibilidade(page);
      }
    });
  });
}

test("página 404: axe sem violações nos dois temas", async ({ page }) => {
  for (const tema of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: tema });
    await page.goto("/nao-existe/", { waitUntil: "load" });
    await verificarAcessibilidade(page);
  }
});
