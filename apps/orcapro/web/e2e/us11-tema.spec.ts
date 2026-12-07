import { expect, test, type Page } from "@playwright/test";

import {
  CAMPOS,
  esperarAnimacoes,
  preencherObrigatorios,
  verificarAcessibilidade,
} from "./helpers";

// T066 — US11: escolher o tema (spec US11, cenários 1–2; FR-056, FR-059; data-model.md
// PreferenciaTema; research §18; contracts/ui.md, "Estrutura e marcos"; guia
// `dark-mode-toggle`). Dois estados: o tema do sistema e o oposto dele. Dados fictícios.

const CHAVE = "orcapro-tema";
/** `--fundo-claro` e `--fundo-escuro` (globals.css). */
const FUNDO = {
  claro: "rgb(250, 250, 249)",
  escuro: "rgb(28, 25, 23)",
} as const;
/** A folha do documento: sempre branca, com o texto do tema claro. */
const FOLHA = { fundo: "rgb(255, 255, 255)", texto: "rgb(41, 37, 36)" };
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
const folha = (page: Page) => page.locator("#previa article.folha").first();

async function coresDaFolha(page: Page) {
  return folha(page).evaluate((el) => {
    const estilo = getComputedStyle(el);
    return { fundo: estilo.backgroundColor, texto: estilo.color };
  });
}

test.describe("sistema escuro", () => {
  test.use({ colorScheme: "dark" });

  test("cenário 1: primeira visita segue o sistema, sem escolha salva", async ({
    page,
  }) => {
    await page.goto("/");
    expect(await fundo(page)).toBe(FUNDO.escuro);
    expect(await escolha(page)).toBeNull();
    expect(await salvo(page)).toBeNull();
    await expect(botaoTema(page, "escuro")).toBeVisible();
    await expect(botaoTema(page, "claro")).toHaveCount(0);
  });

  test("cenário 2: troca para claro, lembra ao recarregar e volta a seguir o sistema", async ({
    page,
  }) => {
    await page.goto("/");
    await preencherObrigatorios(page);
    await botaoTema(page, "escuro").click();
    expect(await fundo(page)).toBe(FUNDO.claro);
    await expect(botaoTema(page, "claro")).toBeFocused();
    expect(await salvo(page)).toBe("light");
    expect(await escolha(page)).toBe("light");
    // Trocar o tema não mexe nos dados nem na prévia.
    await expect(page.locator(CAMPOS.fornecedorNome)).toHaveValue(
      "Conceição Reformas Ltda.",
    );
    await expect(folha(page)).toContainText(/Conceição Reformas/i);

    page.on("dialog", (d) => void d.accept());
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
    // O clique e o ouvinte de `storage` só valem depois da hidratação.
    await page.waitForLoadState("networkidle");
    await outra.waitForLoadState("networkidle");
    await botaoTema(page, "escuro").click();
    await expect.poll(() => salvo(page)).toBe("light");
    await expect.poll(() => fundo(outra)).toBe(FUNDO.claro);
    await expect(botaoTema(outra, "claro")).toBeVisible();
    await outra.close();
  });

  test("o documento continua branco no tema escuro", async ({ page }) => {
    await page.goto("/");
    await preencherObrigatorios(page);
    expect(await coresDaFolha(page)).toEqual(FOLHA);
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
    // O documento continua branco com a escolha do escuro.
    expect(await coresDaFolha(page)).toEqual(FOLHA);
  });

  test("cenário 2: a escolha salva vale na primeira pintura, antes da hidratação", async ({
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
    // O nome certo do botão também vem do HTML estático, sem esperar o JavaScript.
    await expect(botaoTema(page, "escuro")).toBeVisible();
  });

  test("valor salvo desconhecido é ignorado: segue o sistema", async ({
    page,
  }) => {
    await page.addInitScript((chave) => {
      localStorage.setItem(chave, "<b>roxo</b>");
    }, CHAVE);
    await page.goto("/");
    expect(await escolha(page)).toBeNull();
    expect(await fundo(page)).toBe(FUNDO.claro);
  });
});

test.describe("acessibilidade", () => {
  for (const tema of ["light", "dark"] as const) {
    test(`axe no tema ${tema} do sistema`, async ({ page }) => {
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
    // No meio das transições de cor o contraste é intermediário.
    await esperarAnimacoes(page);
    await verificarAcessibilidade(page);
  });
});
