import { expect, test, type Page } from "@playwright/test";

import { abrir, verificarAcessibilidade } from "./helpers";

// US5 — Escolher tema claro ou escuro (spec.md, cenários 1–5; FR-013 a FR-015;
// contracts/ui.md, "Cabeçalho"; data-model.md, "Preferência de tema"; research.md §5).

const CHAVE = "color-scheme";
const FUNDO = { claro: "rgb(250, 250, 250)", escuro: "rgb(9, 9, 11)" } as const;
const NOME = {
  // Nome do botão conforme o tema exibido.
  claro: "Usar tema escuro (tema atual: claro)",
  escuro: "Usar tema claro (tema atual: escuro)",
} as const;

const ehCelular = () => test.info().project.name === "celular";

const fundo = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const salvo = (page: Page) =>
  page.evaluate((chave) => localStorage.getItem(chave), CHAVE);
/** Escolha aplicada no `<html>` pelo script e pelo botão (`null` = segue o sistema). */
const escolha = (page: Page) =>
  page.locator("html").getAttribute("data-color-scheme");

/** O botão de tema; no celular ele fica no menu recolhido, que é aberto antes. */
async function botaoTema(page: Page, tema: keyof typeof NOME) {
  if (ehCelular()) {
    const menu = page.getByRole("button", { name: "Menu" });
    if ((await menu.getAttribute("aria-expanded")) !== "true") {
      const aberto = await page
        .locator("#menu-principal")
        .evaluate((el) => el.matches(":popover-open"));
      if (!aberto) await menu.click();
    }
  }
  return page.getByRole("button", { name: NOME[tema], exact: true });
}

test.describe("sistema escuro", () => {
  test.use({ colorScheme: "dark" });

  test("abre escuro antes de qualquer interação (cenário 1)", async ({
    page,
  }) => {
    await abrir(page);
    expect(await fundo(page)).toBe(FUNDO.escuro);
    expect(await escolha(page)).toBeNull();
    await expect(await botaoTema(page, "escuro")).toBeVisible();
  });

  test("troca para claro, grava a escolha e mantém ao recarregar (cenários 2 e 3)", async ({
    page,
  }) => {
    await abrir(page);
    await (await botaoTema(page, "escuro")).click();
    expect(await fundo(page)).toBe(FUNDO.claro);
    await expect(await botaoTema(page, "claro")).toBeVisible();
    // Claro difere do sistema (escuro): a escolha é gravada.
    expect(await salvo(page)).toBe("light");
    expect(await escolha(page)).toBe("light");

    await page.reload({ waitUntil: "load" });
    expect(await fundo(page)).toBe(FUNDO.claro);
    await expect(await botaoTema(page, "claro")).toBeVisible();
    // A hidratação não cria outro meta de esquema.
    await expect(page.locator('meta[name="color-scheme"]')).toHaveCount(1);

    // Voltar ao tema do sistema remove a chave: a página volta a seguir o sistema.
    await (await botaoTema(page, "claro")).click();
    expect(await fundo(page)).toBe(FUNDO.escuro);
    expect(await salvo(page)).toBeNull();
    expect(await escolha(page)).toBeNull();
  });

  test("armazenamento bloqueado: a troca vale na visita, sem erro (cenário 4)", async ({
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

    await abrir(page);
    expect(await fundo(page)).toBe(FUNDO.escuro);
    await (await botaoTema(page, "escuro")).click();
    expect(await fundo(page)).toBe(FUNDO.claro);
    await expect(await botaoTema(page, "claro")).toBeVisible();

    // Nada foi guardado: ao recarregar, volta a valer o sistema.
    await page.reload({ waitUntil: "load" });
    expect(await fundo(page)).toBe(FUNDO.escuro);
    expect(erros).toEqual([]);
  });

  test("a escolha feita em outra aba é aplicada (evento storage)", async ({
    page,
    context,
  }) => {
    await abrir(page);
    const outra = await context.newPage();
    await abrir(outra);
    await (await botaoTema(page, "escuro")).click();
    await expect.poll(() => fundo(outra)).toBe(FUNDO.claro);
    await outra.close();
  });
});

test.describe("sistema claro", () => {
  test.use({ colorScheme: "light" });

  test("abre claro e a escolha do escuro é gravada", async ({ page }) => {
    await abrir(page);
    expect(await fundo(page)).toBe(FUNDO.claro);
    await (await botaoTema(page, "claro")).click();
    expect(await fundo(page)).toBe(FUNDO.escuro);
    expect(await salvo(page)).toBe("dark");
  });

  test("escolha salva é aplicada pelo script inline, sem o JS da página", async ({
    page,
  }) => {
    await page.addInitScript((chave) => {
      localStorage.setItem(chave, "dark");
    }, CHAVE);
    // Sem os bundles, só o script inline do <head> roda: é ele que evita piscar o tema
    // oposto antes da hidratação (cenário 1).
    await page.route("**/_next/static/**/*.js", (rota) => rota.abort());
    await abrir(page);
    expect(await fundo(page)).toBe(FUNDO.escuro);
    expect(await escolha(page)).toBe("dark");
    // Só um meta de esquema, com os dois temas.
    await expect(page.locator('meta[name="color-scheme"]')).toHaveCount(1);
  });
});

test.describe("acessibilidade (cenário 5)", () => {
  for (const tema of ["light", "dark"] as const) {
    test(`axe no tema ${tema}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await abrir(page);
      await verificarAcessibilidade(page);
      if (ehCelular()) {
        await botaoTema(page, tema === "light" ? "claro" : "escuro");
        await verificarAcessibilidade(page);
      }
    });
  }
});
