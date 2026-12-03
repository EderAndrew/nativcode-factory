import { expect, test, type Page } from "@playwright/test";

import { marcaUnica, mensagensCom, origemUnica } from "./contato-servico";
import { abrir, verificarAcessibilidade } from "./helpers";

// Spec 004, US2 — Corrigir o que falta antes de enviar (cenários 1–4; FR-003 a FR-007,
// NFR-005; contracts/ui.md, "Mensagens" e "Comportamento com JavaScript").

const ERROS = {
  emailVazio: "Informe seu e-mail para podermos responder.",
  emailInvalido:
    "Confira o e-mail: ele precisa ter o formato nome@exemplo.com.",
  titulo: "Escreva um título com pelo menos 3 caracteres.",
  mensagem: "Escreva uma mensagem com pelo menos 10 caracteres.",
};
const FALHA =
  "Não foi possível enviar sua mensagem agora. Seu texto continua aqui: tente de novo em alguns minutos.";

const formulario = (page: Page) =>
  page.getByRole("form", { name: "Vamos conversar?" });
const botao = (page: Page) =>
  formulario(page).getByRole("button", { name: /Enviar mensagem|Enviando…/ });
const status = (page: Page) => formulario(page).getByRole("status");
const email = (page: Page) => page.getByLabel("Seu e-mail");
const titulo = (page: Page) => page.getByLabel("Título");
const mensagem = (page: Page) => page.getByLabel("Mensagem");

/** Texto da descrição acessível (ids de `aria-describedby`), sem espaços extras. */
async function descricao(page: Page, campo: ReturnType<typeof email>) {
  return campo.evaluate((el) =>
    (el.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ")
      .trim(),
  );
}

async function preencher(page: Page, tituloDoEnvio: string) {
  await email(page).fill("visitante@exemplo.test");
  await titulo(page).fill(tituloDoEnvio);
  await mensagem(page).fill("Uma mensagem que não pode se perder no envio.");
}

async function esperarTextoMantido(page: Page, tituloDoEnvio: string) {
  await expect(email(page)).toHaveValue("visitante@exemplo.test");
  await expect(titulo(page)).toHaveValue(tituloDoEnvio);
  await expect(mensagem(page)).toHaveValue(
    "Uma mensagem que não pode se perder no envio.",
  );
}

test.beforeEach(async ({ page }) => {
  await origemUnica(page);
});

test.describe("erros de campo (cenário 1)", () => {
  test.beforeEach(async ({ page }) => {
    await abrir(page);
  });

  test("nada de erro antes da interação; o JavaScript desliga a validação nativa", async ({
    page,
  }) => {
    await expect(formulario(page)).toHaveAttribute("novalidate", "");
    for (const campo of [email(page), titulo(page), mensagem(page)]) {
      await expect(campo).toHaveAttribute("aria-invalid", "false");
      expect(await descricao(page, campo)).toBe("");
    }
    // Passar pelo campo sem digitar não mostra erro.
    await email(page).focus();
    await titulo(page).focus();
    await expect(email(page)).toHaveAttribute("aria-invalid", "false");
  });

  test("envio vazio: os três erros, nada enviado e foco no e-mail", async ({
    page,
  }) => {
    const chamadas: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/api/")) chamadas.push(r.url());
    });
    await botao(page).click();

    await expect(email(page)).toBeFocused();
    await expect(email(page)).toHaveAttribute("aria-invalid", "true");
    await expect(titulo(page)).toHaveAttribute("aria-invalid", "true");
    await expect(mensagem(page)).toHaveAttribute("aria-invalid", "true");
    expect(await descricao(page, email(page))).toBe(ERROS.emailVazio);
    expect(await descricao(page, titulo(page))).toBe(ERROS.titulo);
    expect(await descricao(page, mensagem(page))).toBe(ERROS.mensagem);
    await expect(formulario(page)).toContainText(ERROS.emailVazio);
    expect(chamadas).toEqual([]);
  });

  test("e-mail inválido mostra o erro de formato ao sair do campo", async ({
    page,
  }) => {
    await email(page).fill("visitante@");
    await expect(email(page)).toHaveAttribute("aria-invalid", "false");
    await titulo(page).focus();
    await expect(email(page)).toHaveAttribute("aria-invalid", "true");
    expect(await descricao(page, email(page))).toBe(ERROS.emailInvalido);
  });

  test("só espaços contam como vazio; título curto barrado", async ({
    page,
  }) => {
    await preencher(page, "Ok");
    await mensagem(page).fill("          ");
    await botao(page).click();
    await expect(titulo(page)).toBeFocused();
    expect(await descricao(page, titulo(page))).toBe(ERROS.titulo);
    expect(await descricao(page, mensagem(page))).toBe(ERROS.mensagem);
    await expect(email(page)).toHaveAttribute("aria-invalid", "false");
  });

  test("o erro some ao corrigir o campo", async ({ page }) => {
    await botao(page).click();
    await email(page).fill("visitante@exemplo.test");
    await expect(email(page)).toHaveAttribute("aria-invalid", "false");
    expect(await descricao(page, email(page))).toBe("");
    await expect(formulario(page)).not.toContainText(ERROS.emailVazio);
    await titulo(page).fill("Um bom título");
    await expect(titulo(page)).toHaveAttribute("aria-invalid", "false");
  });

  test("o erro aparece por texto e borda, não só pela cor", async ({
    page,
  }) => {
    const borda = (campo: ReturnType<typeof email>) =>
      campo.evaluate((el) => parseFloat(getComputedStyle(el).borderTopWidth));
    await botao(page).click();
    await titulo(page).fill("Um bom título");
    await expect(titulo(page)).toHaveAttribute("aria-invalid", "false");
    // E-mail ainda inválido: borda mais grossa que a do título já corrigido.
    expect(await borda(email(page))).toBeGreaterThan(await borda(titulo(page)));
  });
});

test.describe("contador de caracteres (cenário 2)", () => {
  test.beforeEach(async ({ page }) => {
    await abrir(page);
  });

  test("título: aparece nos últimos 20% e chega ao limite", async ({
    page,
  }) => {
    await titulo(page).fill("a".repeat(95));
    await expect(formulario(page)).not.toContainText(/Resta/);
    await titulo(page).fill("a".repeat(96));
    await expect(formulario(page)).toContainText("Restam 24 caracteres.");
    expect(await descricao(page, titulo(page))).toBe("Restam 24 caracteres.");
    await titulo(page).fill("a".repeat(119));
    await expect(formulario(page)).toContainText("Resta 1 caractere.");
    await titulo(page).fill("a".repeat(130));
    await expect(titulo(page)).toHaveValue("a".repeat(120));
    await expect(formulario(page)).toContainText(
      "Limite de caracteres atingido.",
    );
  });

  test("mensagem: contador a partir de 4.000 caracteres", async ({ page }) => {
    await mensagem(page).fill("b".repeat(3999));
    await expect(formulario(page)).not.toContainText(/Resta/);
    await mensagem(page).fill("b".repeat(4000));
    await expect(formulario(page)).toContainText("Restam 1000 caracteres.");
    await mensagem(page).fill("b".repeat(5000));
    await expect(formulario(page)).toContainText(
      "Limite de caracteres atingido.",
    );
  });
});

test.describe("falhas mantêm o texto (cenário 3)", () => {
  test("serviço respondendo 502", async ({ page }) => {
    await page.route("**/api/contato", (rota) =>
      rota.fulfill({
        status: 502,
        contentType: "application/json",
        body: '{"resultado":"falha"}',
      }),
    );
    await abrir(page);
    const t = `Falha ${marcaUnica()}`;
    await preencher(page, t);
    await botao(page).click();
    await expect(status(page)).toHaveText(FALHA);
    await esperarTextoMantido(page, t);
    await expect(botao(page)).toBeFocused();
    await expect(botao(page)).toBeEnabled();
  });

  test("resposta que não é JSON (proxy fora do ar)", async ({ page }) => {
    await page.route("**/api/contato", (rota) =>
      rota.fulfill({
        status: 502,
        contentType: "text/html",
        body: "<h1>x</h1>",
      }),
    );
    await abrir(page);
    const t = `Proxy ${marcaUnica()}`;
    await preencher(page, t);
    await botao(page).click();
    await expect(status(page)).toHaveText(FALHA);
    await esperarTextoMantido(page, t);
  });

  test("sem conexão", async ({ page, context }) => {
    await abrir(page);
    const t = `Offline ${marcaUnica()}`;
    await preencher(page, t);
    await context.setOffline(true);
    await botao(page).click();
    await expect(status(page)).toHaveText(FALHA);
    await esperarTextoMantido(page, t);
    await context.setOffline(false);
  });

  test("resposta acima de 10 s vira falha", async ({ page }) => {
    await page.clock.install();
    await page.route("**/api/contato", () => {
      // Nunca responde.
    });
    await abrir(page);
    const t = `Lento ${marcaUnica()}`;
    await preencher(page, t);
    await botao(page).click();
    await expect(botao(page)).toHaveText("Enviando…");
    await page.clock.runFor(9_000);
    await expect(botao(page)).toHaveText("Enviando…");
    await page.clock.runFor(1_500);
    await expect(status(page)).toHaveText(FALHA);
    await esperarTextoMantido(page, t);
  });

  test("inválido no servidor destaca os campos listados", async ({ page }) => {
    await page.route("**/api/contato", (rota) =>
      rota.fulfill({
        status: 400,
        contentType: "application/json",
        body: '{"resultado":"invalido","campos":["email"]}',
      }),
    );
    await abrir(page);
    const t = `Servidor ${marcaUnica()}`;
    await preencher(page, t);
    await botao(page).click();
    await expect(status(page)).toHaveText(
      "Confira os campos destacados e tente de novo.",
    );
    await expect(email(page)).toBeFocused();
    await expect(email(page)).toHaveAttribute("aria-invalid", "true");
    expect(await descricao(page, email(page))).toBe(ERROS.emailInvalido);
    await expect(titulo(page)).toHaveAttribute("aria-invalid", "false");
    await esperarTextoMantido(page, t);
    await email(page).fill("outra@exemplo.test");
    await expect(email(page)).toHaveAttribute("aria-invalid", "false");
  });
});

test("enviando: botão indica o andamento e não há envio duplo (cenário 4)", async ({
  page,
}) => {
  let liberar: () => void = () => {};
  const portao = new Promise<void>((r) => {
    liberar = r;
  });
  await page.route("**/api/contato", async (rota) => {
    await portao;
    await rota.continue();
  });
  await abrir(page);
  const marca = marcaUnica();
  await preencher(page, `Duplo ${marca}`);
  // Dois envios no mesmo instante, antes de o React desativar o botão.
  await formulario(page).evaluate((form: HTMLFormElement) => {
    form.requestSubmit();
    form.requestSubmit();
  });
  await expect(botao(page)).toHaveText("Enviando…");
  await expect(botao(page)).toBeDisabled();
  await expect(formulario(page)).toHaveAttribute("aria-busy", "true");
  await verificarAcessibilidade(page);
  liberar();
  await expect(status(page)).toHaveText(
    "Mensagem enviada. Vamos responder no e-mail que você informou.",
  );
  await expect(formulario(page)).not.toHaveAttribute("aria-busy", "true");
  await expect.poll(async () => (await mensagensCom(marca)).length).toBe(1);
  // Nenhum segundo envio chega depois.
  await page.waitForTimeout(300);
  expect(await mensagensCom(marca)).toHaveLength(1);
});

test.describe("acessibilidade dos estados", () => {
  for (const tema of ["light", "dark"] as const) {
    test(`tema ${tema}: axe com erros e com falha`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await page.route("**/api/contato", (rota) =>
        rota.fulfill({
          status: 502,
          contentType: "application/json",
          body: '{"resultado":"falha"}',
        }),
      );
      await abrir(page);
      await botao(page).click();
      await titulo(page).fill("a".repeat(110));
      await expect(formulario(page)).toContainText("Restam");
      await verificarAcessibilidade(page);

      await preencher(page, `Axe ${marcaUnica()}`);
      await botao(page).click();
      await expect(status(page)).toHaveText(FALHA);
      await verificarAcessibilidade(page);
    });
  }
});
