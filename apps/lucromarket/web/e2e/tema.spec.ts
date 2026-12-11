import { expect, test, type Page } from "@playwright/test";

import {
  areaResultado,
  campo,
  ROTULOS_LUCRO,
  verificarAcessibilidade,
} from "./helpers";

// T048 — Tema (FR-006; research §13; guia `dark-mode-toggle`, adaptado à decisão da
// spec): claro por padrão, qualquer que seja a preferência do sistema; só a escolha do
// escuro é gravada (`lucromarket-tema`), e voltar ao claro remove a chave. O botão "Tema
// escuro" fica no cabeçalho de todas as páginas, com `aria-pressed`.

const CHAVE = "lucromarket-tema";
/** `--fundo-claro` e `--fundo-escuro` (globals.css). */
const FUNDO = {
  claro: "rgb(246, 248, 249)",
  escuro: "rgb(13, 20, 18)",
} as const;

const fundo = (page: Page) =>
  page.evaluate(
    () => getComputedStyle(document.documentElement).backgroundColor,
  );
const salvo = (page: Page) =>
  page.evaluate((chave) => localStorage.getItem(chave), CHAVE);
/** Escolha aplicada no `<html>` (`null` = o claro, padrão). */
const escolha = (page: Page) =>
  page.locator("html").getAttribute("data-color-scheme");
const botaoTema = (page: Page) =>
  page
    .getByRole("banner")
    .getByRole("button", { name: "Tema escuro", exact: true });

/**
 * Cor de fundo lida no `DOMContentLoaded`, antes da hidratação: é a primeira pintura
 * possível. Se fosse outra cor, a página piscaria o outro tema.
 */
async function registrarFundoInicial(page: Page) {
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      (window as unknown as { fundoInicial: string }).fundoInicial =
        getComputedStyle(document.documentElement).backgroundColor;
    });
  });
}
const fundoInicial = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { fundoInicial?: string }).fundoInicial,
  );

/** No meio das transições de cor o contraste é intermediário: espera todas acabarem. */
async function esperarAnimacoes(page: Page) {
  await page.mouse.move(0, 0);
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished)),
  );
}

/** Os dois sistemas: o resultado tem de ser o mesmo, porque o sistema não é lido. */
for (const sistema of ["dark", "light"] as const) {
  test.describe(`sistema ${sistema === "dark" ? "escuro" : "claro"}`, () => {
    test.use({ colorScheme: sistema });

    test("primeira visita abre no claro, sem escolha salva", async ({
      page,
    }) => {
      await registrarFundoInicial(page);
      await page.goto("/");
      expect(await fundoInicial(page)).toBe(FUNDO.claro);
      expect(await fundo(page)).toBe(FUNDO.claro);
      expect(await escolha(page)).toBeNull();
      expect(await salvo(page)).toBeNull();
      await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "false");
      await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute(
        "content",
        "light",
      );
    });

    test("escolhe o escuro, lembra ao recarregar sem piscar e volta ao claro", async ({
      page,
    }) => {
      await registrarFundoInicial(page);
      await page.goto("/");
      await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "false");
      await campo(page, ROTULOS_LUCRO.outros).fill("7,00");
      await botaoTema(page).click();
      expect(await fundo(page)).toBe(FUNDO.escuro);
      await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "true");
      await expect(botaoTema(page)).toBeFocused();
      expect(await salvo(page)).toBe("dark");
      expect(await escolha(page)).toBe("dark");
      // Trocar o tema não mexe nos campos.
      await expect(campo(page, ROTULOS_LUCRO.outros)).toHaveValue("7,00");

      await page.reload();
      expect(await fundoInicial(page)).toBe(FUNDO.escuro);
      expect(await fundo(page)).toBe(FUNDO.escuro);
      await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "true");

      // De volta ao claro: a chave sai e o claro vale de novo ao recarregar.
      await botaoTema(page).click();
      expect(await fundo(page)).toBe(FUNDO.claro);
      expect(await salvo(page)).toBeNull();
      expect(await escolha(page)).toBeNull();
      await page.reload();
      expect(await fundoInicial(page)).toBe(FUNDO.claro);
    });
  });
}

test("a escolha vale nas páginas de texto, com o botão no cabeçalho", async ({
  page,
}) => {
  await page.goto("/");
  await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "false");
  await botaoTema(page).click();
  for (const rota of ["/perguntas-frequentes/", "/privacidade/", "/termos/"]) {
    await registrarFundoInicial(page);
    await page.goto(rota);
    expect(await fundoInicial(page)).toBe(FUNDO.escuro);
    await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "true");
  }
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
  expect(await fundo(page)).toBe(FUNDO.claro);
  await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "false");
  await botaoTema(page).click();
  expect(await fundo(page)).toBe(FUNDO.escuro);
  await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "true");
  await botaoTema(page).click();
  expect(await fundo(page)).toBe(FUNDO.claro);

  // Nada foi guardado: ao recarregar, vale o claro.
  await botaoTema(page).click();
  await page.reload();
  expect(await fundo(page)).toBe(FUNDO.claro);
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
  await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "false");
  await expect(botaoTema(outra)).toHaveAttribute("aria-pressed", "false");
  await botaoTema(page).click();
  await expect.poll(() => salvo(page)).toBe("dark");
  await expect.poll(() => fundo(outra)).toBe(FUNDO.escuro);
  await expect(botaoTema(outra)).toHaveAttribute("aria-pressed", "true");

  await botaoTema(page).click();
  await expect.poll(() => fundo(outra)).toBe(FUNDO.claro);
  await expect(botaoTema(outra)).toHaveAttribute("aria-pressed", "false");
  await outra.close();
});

test('"Limpar" não muda o tema', async ({ page }) => {
  await page.goto("/");
  await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "false");
  await botaoTema(page).click();
  await page.getByRole("button", { name: "Limpar", exact: true }).click();
  await expect(campo(page, ROTULOS_LUCRO.precoVenda)).toHaveValue("");
  expect(await salvo(page)).toBe("dark");
  expect(await fundo(page)).toBe(FUNDO.escuro);
});

test("a escolha salva vale na primeira pintura, antes da hidratação", async ({
  page,
}) => {
  await page.addInitScript((chave) => {
    localStorage.setItem(chave, "dark");
  }, CHAVE);
  await registrarFundoInicial(page);
  // Sem os bundles, só o script inline do `<head>` roda.
  await page.route("**/_next/static/**/*.js", (rota) => rota.abort());
  await page.goto("/");
  expect(await fundoInicial(page)).toBe(FUNDO.escuro);
  expect(await escolha(page)).toBe("dark");
});

for (const valor of ["light", "<b>roxo</b>"]) {
  test(`valor salvo "${valor}" é ignorado: fica no claro`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript(
      ([chave, v]) => {
        localStorage.setItem(chave!, v!);
      },
      [CHAVE, valor],
    );
    await page.goto("/");
    expect(await escolha(page)).toBeNull();
    expect(await fundo(page)).toBe(FUNDO.claro);
    await expect(botaoTema(page)).toHaveAttribute("aria-pressed", "false");
  });
}

test.describe("acessibilidade nos dois temas", () => {
  for (const tema of ["claro", "escuro"] as const) {
    for (const modo of [
      "Quanto eu lucro",
      "Que preço cobrar",
      "Comparar marketplaces",
    ]) {
      test(`axe no tema ${tema}, modo "${modo}"`, async ({ page }) => {
        if (tema === "escuro")
          await page.addInitScript((chave) => {
            localStorage.setItem(chave, "dark");
          }, CHAVE);
        await page.goto("/");
        expect(await fundo(page)).toBe(FUNDO[tema]);
        await page.getByRole("radio", { name: modo }).check();
        await esperarAnimacoes(page);
        await verificarAcessibilidade(page);
      });
    }
    test(`axe no tema ${tema}, com prejuízo e erro`, async ({ page }) => {
      if (tema === "escuro")
        await page.addInitScript((chave) => {
          localStorage.setItem(chave, "dark");
        }, CHAVE);
      await page.goto("/");
      await campo(page, ROTULOS_LUCRO.custoProduto).fill("200,00");
      await expect(
        areaResultado(page).locator(".painel-prejuizo"),
      ).toContainText("Prejuízo estimado");
      await esperarAnimacoes(page);
      await verificarAcessibilidade(page);
      // Erro de campo: a mensagem aparece no `blur` e o resultado dá lugar ao aviso.
      await campo(page, ROTULOS_LUCRO.frete).fill("1,2,3");
      await campo(page, ROTULOS_LUCRO.frete).blur();
      await expect(campo(page, ROTULOS_LUCRO.frete)).toHaveAttribute(
        "aria-invalid",
        "true",
      );
      await esperarAnimacoes(page);
      await verificarAcessibilidade(page);
    });
    test(`axe no tema ${tema}, páginas de texto`, async ({ page }) => {
      if (tema === "escuro")
        await page.addInitScript((chave) => {
          localStorage.setItem(chave, "dark");
        }, CHAVE);
      for (const rota of [
        "/perguntas-frequentes/",
        "/privacidade/",
        "/termos/",
      ]) {
        await page.goto(rota);
        expect(await fundo(page)).toBe(FUNDO[tema]);
        await verificarAcessibilidade(page);
      }
    });
  }
});
