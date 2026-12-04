import { expect, test, type Page } from "@playwright/test";

import { abrir, verificarAcessibilidade } from "./helpers";

// Privacidade e rede (SC-003, SC-013; FR-015, FR-018, FR-020; NFR-015). O site não chama
// outros domínios, não faz requisições depois de carregar (a única exceção, da spec 004,
// é o envio do formulário de contato pelo próprio visitante, coberto em
// `us6-contato.spec.ts`) e só guarda a escolha de tema.

const ROTAS = ["/", "/privacidade/"] as const;

/** Data da Política com a seção do formulário de contato (spec 004, T039). */
const ATUALIZADA_EM = "2026-12-03";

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

// Spec 004, US4 (FR-018; contracts/ui.md, "Política de privacidade"): a Política descreve
// exatamente o que o formulário de contato faz.
test.describe("Política: formulário de contato", () => {
  test.beforeEach(async ({ page }) => {
    await abrir(page, "/privacidade/");
  });

  test("seção própria com dados, finalidade, destino, guarda, origem e exclusão", async ({
    page,
  }) => {
    const titulo = page.getByRole("heading", {
      level: 2,
      name: "Formulário de contato",
    });
    await expect(titulo).toBeVisible();
    const secao = page.locator("section", { has: titulo });
    for (const trecho of [
      "seu e-mail, o título e a mensagem",
      "só para responder",
      "caixa de e-mail da NativCode",
      "O site não guarda",
      "até 1 hora",
      "não é registrado",
      "pedir a exclusão",
      "responda ao e-mail que recebeu da NativCode",
    ]) {
      await expect(secao).toContainText(trecho);
    }
    await expect(
      secao.getByRole("link", { name: "formulário de contato" }),
    ).toHaveAttribute("href", "/#contato");
  });

  test('"O que o site não faz" não diz mais que não recebe informações', async ({
    page,
  }) => {
    const texto = await page.getByRole("main").innerText();
    expect(texto).not.toMatch(/não recebe/i);
    const lista = page.locator("section", {
      has: page.getByRole("heading", { name: "O que o site não faz" }),
    });
    await expect(lista).toContainText("Não usa cookies.");
    await expect(lista).toContainText("analytics");
    await expect(lista).toContainText("rastreamento");
  });

  test("data de atualização do texto novo", async ({ page }) => {
    await expect(page.locator("main time")).toHaveAttribute(
      "datetime",
      ATUALIZADA_EM,
    );
  });

  test("descrição da página não diz mais que não há coleta de dados", async ({
    page,
  }) => {
    const descricao = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    expect(descricao).not.toMatch(/sem coleta de dados/i);
  });
});

test("página 404: axe sem violações nos dois temas", async ({ page }) => {
  for (const tema of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: tema });
    await page.goto("/nao-existe/", { waitUntil: "load" });
    await verificarAcessibilidade(page);
  }
});
