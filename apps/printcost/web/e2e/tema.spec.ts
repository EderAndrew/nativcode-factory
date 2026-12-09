import { expect, test, type Page } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// T046 — Tema (FR-022, SC-015; data-model.md, "PreferenciaTema"; research §13; guia
// `dark-mode-toggle`). Dois estados: o tema do sistema e o oposto dele. O botão "Tema
// escuro" fica no cabeçalho, com `aria-pressed` verdadeiro quando o escuro está na tela.

const CHAVE = "printcost-tema";
/** `--fundo-claro` e `--fundo-escuro` (globals.css). */
const FUNDO = {
  claro: "rgb(245, 247, 249)",
  escuro: "rgb(11, 17, 32)",
} as const;

const fundo = (page: Page) =>
  page.evaluate(
    () => getComputedStyle(document.documentElement).backgroundColor,
  );
const salvo = (page: Page) =>
  page.evaluate((chave) => localStorage.getItem(chave), CHAVE);
/** Escolha aplicada no `<html>` (`null` = segue o sistema). */
const escolha = (page: Page) =>
  page.locator("html").getAttribute("data-color-scheme");
const botaoTema = (page: Page) =>
  page
    .locator("header")
    .getByRole("button", { name: "Tema escuro", exact: true });

/**
 * Cor de fundo lida no `DOMContentLoaded`, antes do `load` e da hidratação: é a primeira
 * pintura possível. Se fosse outra cor, a página piscaria o outro tema.
 */
async function registrarFundoInicial(page: Page) {
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      (window as unknown as { fundoInicial: string }).fundoInicial =
        getComputedStyle(document.documentElement).backgroundColor;
    });
  });
}
/** No meio das transições de cor o contraste é intermediário: espera todas acabarem. */
async function esperarAnimacoes(page: Page) {
  await page.mouse.move(0, 0);
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished)),
  );
}

const fundoInicial = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { fundoInicial?: string }).fundoInicial,
  );

test.describe("sistema escuro", () => {
  test.use({ colorScheme: "dark" });

  test("primeira visita segue o sistema, sem escolha salva", async ({
    page,
  }) => {
    await page.goto("/");
    expect(await fundo(page)).toBe(FUNDO.escuro);
    expect(await escolha(page)).toBeNull();
    expect(await salvo(page)).toBeNull();
    await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "true");
  });

  test("troca para claro, lembra ao recarregar sem piscar e volta ao sistema", async ({
    page,
  }) => {
    await registrarFundoInicial(page);
    await page.goto("/");
    await page.locator("#consumo").fill("80");
    await botaoTema(page).click();
    expect(await fundo(page)).toBe(FUNDO.claro);
    await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "false");
    await expect(botaoTema(page)).toBeFocused();
    expect(await salvo(page)).toBe("light");
    expect(await escolha(page)).toBe("light");
    // Trocar o tema não mexe nos campos.
    await expect(page.locator("#consumo")).toHaveValue("80");

    await page.reload();
    expect(await fundoInicial(page)).toBe(FUNDO.claro);
    expect(await fundo(page)).toBe(FUNDO.claro);
    await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "false");

    // De volta ao tema do sistema: a chave sai e a página segue o sistema de novo.
    await botaoTema(page).click();
    expect(await fundo(page)).toBe(FUNDO.escuro);
    expect(await salvo(page)).toBeNull();
    expect(await escolha(page)).toBeNull();
    await page.reload();
    expect(await fundoInicial(page)).toBe(FUNDO.escuro);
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
    await botaoTema(page).click();
    expect(await fundo(page)).toBe(FUNDO.claro);
    await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "false");
    await botaoTema(page).click();
    expect(await fundo(page)).toBe(FUNDO.escuro);

    // Nada foi guardado: ao recarregar, vale o sistema.
    await botaoTema(page).click();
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
    await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "true");
    await expect(botaoTema(outra)).toHaveAttribute("aria-pressed", "true");
    await botaoTema(page).click();
    await expect.poll(() => salvo(page)).toBe("light");
    await expect.poll(() => fundo(outra)).toBe(FUNDO.claro);
    await expect(botaoTema(outra)).toHaveAttribute("aria-pressed", "false");

    // A volta ao sistema em uma aba também chega à outra.
    await botaoTema(page).click();
    await expect.poll(() => fundo(outra)).toBe(FUNDO.escuro);
    await expect(botaoTema(outra)).toHaveAttribute("aria-pressed", "true");
    await outra.close();
  });

  test('"Restaurar tudo" não muda o tema', async ({ page }) => {
    await page.goto("/");
    await botaoTema(page).click();
    expect(await salvo(page)).toBe("light");
    await page.locator("#consumo").fill("80");
    await page.getByRole("button", { name: "Restaurar tudo" }).click();
    const dialogo = page.getByRole("dialog", { name: "Restaurar tudo?" });
    await dialogo.getByRole("button", { name: "Restaurar tudo" }).click();
    await expect(dialogo).toHaveCount(0);
    await expect(page.locator("#consumo")).toHaveValue("");
    expect(await salvo(page)).toBe("light");
    expect(await fundo(page)).toBe(FUNDO.claro);
    await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "false");
  });
});

test.describe("sistema claro", () => {
  test.use({ colorScheme: "light" });

  test("abre claro e a escolha do escuro é gravada", async ({ page }) => {
    await page.goto("/");
    expect(await fundo(page)).toBe(FUNDO.claro);
    await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "false");
    await botaoTema(page).click();
    expect(await fundo(page)).toBe(FUNDO.escuro);
    expect(await salvo(page)).toBe("dark");
    await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "true");
  });

  test("a escolha salva vale na primeira pintura, antes da hidratação", async ({
    page,
  }) => {
    await page.addInitScript((chave) => {
      localStorage.setItem(chave, "dark");
    }, CHAVE);
    await registrarFundoInicial(page);
    // Sem os bundles, só o script inline do `<head>` roda: é ele que evita piscar o tema
    // do sistema antes da hidratação.
    await page.route("**/_next/static/**/*.js", (rota) => rota.abort());
    await page.goto("/");
    expect(await fundoInicial(page)).toBe(FUNDO.escuro);
    expect(await escolha(page)).toBe("dark");
    expect(await fundo(page)).toBe(FUNDO.escuro);
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute(
      "content",
      "light dark",
    );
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
    await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "false");
  });
});

test.describe("acessibilidade", () => {
  for (const tema of ["light", "dark"] as const) {
    test(`axe no tema ${tema} do sistema, com resultado`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await page.goto("/");
      await page.getByRole("button", { name: "Ver um exemplo" }).click();
      await expect(page.getByRole("note")).toBeVisible();
      await esperarAnimacoes(page);
      await verificarAcessibilidade(page);
    });
  }

  test("axe no tema escuro escolhido com o sistema claro", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await botaoTema(page).click();
    expect(await fundo(page)).toBe(FUNDO.escuro);
    await page.getByRole("button", { name: "Ver um exemplo" }).click();
    await expect(page.getByRole("note")).toBeVisible();
    await esperarAnimacoes(page);
    await verificarAcessibilidade(page);
  });
});
