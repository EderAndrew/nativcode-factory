import { expect, test, type Page } from "@playwright/test";

import { preencherObrigatorios, verificarAcessibilidade } from "./helpers";

// US10 — escolher o tema (spec US10; FR-069–FR-074; contracts/ui.md "Ações e estados" e
// "Tema e cores"; data-model.md "Preferência de tema"; research §12; guia
// `dark-mode-toggle`).

const CHAVE = "reciboja-tema";
const FUNDO = {
  claro: "rgb(248, 250, 252)",
  escuro: "rgb(15, 23, 42)",
} as const;
const BRANCO = "rgb(255, 255, 255)";
/** Nome do botão conforme o tema exibido: diz para qual tema ele leva. */
const NOME = { claro: "Usar tema escuro", escuro: "Usar tema claro" } as const;

const fundo = (page: Page) =>
  page.evaluate(
    () => getComputedStyle(document.documentElement).backgroundColor,
  );
const salvo = (page: Page) =>
  page.evaluate((chave) => localStorage.getItem(chave), CHAVE);
/** Escolha aplicada no `<html>` (`null` = segue o sistema). */
const escolha = (page: Page) =>
  page.locator("html").getAttribute("data-color-scheme");
const botaoTema = (page: Page, tema: keyof typeof NOME) =>
  page.locator("header").getByRole("button", { name: NOME[tema], exact: true });
const documento = (page: Page) =>
  page.getByRole("article", { name: "Documento do recibo" });

test.describe("sistema escuro", () => {
  test.use({ colorScheme: "dark" });

  test("abre escuro, sem escolha salva", async ({ page }) => {
    await page.goto("/");
    expect(await fundo(page)).toBe(FUNDO.escuro);
    expect(await escolha(page)).toBeNull();
    await expect(botaoTema(page, "escuro")).toBeVisible();
  });

  test("troca para claro, lembra ao recarregar e volta a seguir o sistema", async ({
    page,
  }) => {
    await page.goto("/");
    await preencherObrigatorios(page);
    await botaoTema(page, "escuro").click();
    expect(await fundo(page)).toBe(FUNDO.claro);
    await expect(botaoTema(page, "claro")).toBeFocused();
    expect(await salvo(page)).toBe("light");
    expect(await escolha(page)).toBe("light");
    // Trocar o tema não mexe nos dados nem na prévia (E25).
    await expect(page.locator("#emitente-nome")).toHaveValue("João da Silva");
    await expect(documento(page)).toContainText("JOÃO DA SILVA");

    await page.reload();
    expect(await fundo(page)).toBe(FUNDO.claro);
    await expect(botaoTema(page, "claro")).toBeVisible();

    // De volta ao tema do sistema: a chave sai e a página segue o sistema de novo.
    await botaoTema(page, "claro").click();
    expect(await fundo(page)).toBe(FUNDO.escuro);
    expect(await salvo(page)).toBeNull();
    expect(await escolha(page)).toBeNull();
  });

  test("armazenamento bloqueado: a troca vale na visita, sem erro", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const bloqueado = () => {
        throw new DOMException("bloqueado", "SecurityError");
      };
      Storage.prototype.getItem = bloqueado;
      Storage.prototype.setItem = bloqueado;
      Storage.prototype.removeItem = bloqueado;
    });
    const erros: string[] = [];
    page.on("pageerror", (erro) => erros.push(erro.message));
    page.on("console", (m) => {
      if (m.type() === "error") erros.push(m.text());
    });

    await page.goto("/");
    expect(await fundo(page)).toBe(FUNDO.escuro);
    await botaoTema(page, "escuro").click();
    expect(await fundo(page)).toBe(FUNDO.claro);
    await expect(botaoTema(page, "claro")).toBeVisible();
    await botaoTema(page, "claro").click();
    expect(await fundo(page)).toBe(FUNDO.escuro);

    // Nada foi guardado: ao recarregar, vale o sistema.
    await botaoTema(page, "escuro").click();
    await page.reload();
    expect(await fundo(page)).toBe(FUNDO.escuro);
    expect(erros).toEqual([]);
  });

  test("a escolha feita em outra aba é aplicada (evento storage)", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    const outra = await context.newPage();
    await outra.goto("/");
    // Os botões vêm no HTML estático, mas o clique e o ouvinte de `storage` só valem
    // depois da hidratação: sem esperar, o evento podia chegar antes do ouvinte (CI).
    await page.waitForLoadState("networkidle");
    await outra.waitForLoadState("networkidle");
    await botaoTema(page, "escuro").click();
    await expect.poll(() => salvo(page)).toBe("light");
    await expect.poll(() => fundo(outra)).toBe(FUNDO.claro);
    await expect(botaoTema(outra, "claro")).toBeVisible();
    await outra.close();
  });

  test("o documento continua branco com texto escuro no tema escuro", async ({
    page,
  }) => {
    await page.goto("/");
    await preencherObrigatorios(page);
    const cores = await documento(page).evaluate((el) => {
      const estilo = getComputedStyle(el);
      return { fundo: estilo.backgroundColor, texto: estilo.color };
    });
    expect(cores.fundo).toBe(BRANCO);
    expect(cores.texto).toBe("rgb(30, 27, 75)");
  });
});

test.describe("sistema claro", () => {
  test.use({ colorScheme: "light" });

  test("abre claro e a escolha do escuro é gravada", async ({ page }) => {
    await page.goto("/");
    expect(await fundo(page)).toBe(FUNDO.claro);
    await botaoTema(page, "claro").click();
    expect(await fundo(page)).toBe(FUNDO.escuro);
    expect(await salvo(page)).toBe("dark");
    await expect(botaoTema(page, "escuro")).toBeVisible();
  });

  test("a escolha salva vale na primeira pintura, antes da hidratação", async ({
    page,
  }) => {
    await page.addInitScript((chave) => {
      localStorage.setItem(chave, "dark");
    }, CHAVE);
    // Sem os bundles, só o script inline do `<head>` roda: é ele que evita piscar o tema
    // do sistema antes da hidratação.
    await page.route("**/_next/static/**/*.js", (rota) => rota.abort());
    await page.goto("/");
    expect(await escolha(page)).toBe("dark");
    expect(await fundo(page)).toBe(FUNDO.escuro);
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute(
      "content",
      "light dark",
    );
  });
});

test.describe("acessibilidade", () => {
  for (const tema of ["light", "dark"] as const) {
    test(`axe no tema ${tema}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await page.goto("/");
      await verificarAcessibilidade(page);
    });
  }

  test("axe no tema escuro escolhido com o sistema claro", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await preencherObrigatorios(page);
    await botaoTema(page, "claro").click();
    expect(await fundo(page)).toBe(FUNDO.escuro);
    // Espera o fim das transições de cor: no meio delas o contraste é intermediário.
    await page.evaluate(() =>
      Promise.all(document.getAnimations().map((a) => a.finished)),
    );
    await verificarAcessibilidade(page);
  });
});
