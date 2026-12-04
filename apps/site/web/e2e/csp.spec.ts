import { expect, test, type Page } from "@playwright/test";

import { marcaUnica, mensagensCom, origemUnica } from "./contato-servico";
import { abrir } from "./helpers";

// Spec 005, US4 (T038; contracts/cabecalhos.md "CSP por página"): o build estático leva a
// CSP numa <meta> com os hashes dos scripts inline de cada página. Nenhuma violação ao
// abrir as páginas, trocar o tema, abrir o menu (com e sem o polyfill do Popover) e
// enviar o formulário, com e sem JavaScript.

const ehCelular = () => test.info().project.name === "celular";

/**
 * Registra violações de CSP de duas formas: o evento `securitypolicyviolation` (com
 * JavaScript) e as mensagens "Content Security Policy" do console do navegador (também
 * sem JavaScript, como `form-action`).
 */
async function vigiarCsp(page: Page): Promise<() => Promise<string[]>> {
  const doConsole: string[] = [];
  page.on("console", (mensagem) => {
    if (/Content Security Policy/i.test(mensagem.text()))
      doConsole.push(mensagem.text());
  });
  await page.addInitScript(() => {
    const registro: string[] = [];
    (window as unknown as { __violacoesCsp: string[] }).__violacoesCsp =
      registro;
    document.addEventListener("securitypolicyviolation", (evento) => {
      registro.push(
        `${evento.effectiveDirective} ${evento.blockedURI} ${evento.sourceFile}:${evento.lineNumber}`,
      );
    });
  });
  return async () => {
    const doEvento = await page
      .evaluate(
        () =>
          (window as unknown as { __violacoesCsp?: string[] }).__violacoesCsp ??
          [],
      )
      .catch(() => []);
    return [...doEvento, ...doConsole];
  };
}

/** A <meta> de CSP da página: logo depois do charset, com scripts só por hash. */
async function conferirMeta(page: Page, formAction: "self" | "none") {
  const politica = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute("content");
  expect(politica).toContain("default-src 'self'");
  expect(politica).toMatch(/script-src 'self'( 'sha256-[A-Za-z0-9+/=]+')+;/);
  expect(politica).not.toMatch(/script-src[^;]*'unsafe-inline'/);
  expect(politica).toContain(`form-action '${formAction}'`);
  const segundoElemento = await page.evaluate(
    () => document.head.children[1]?.getAttribute("http-equiv") ?? null,
  );
  expect(segundoElemento).toBe("Content-Security-Policy");
}

async function preencher(page: Page, titulo: string) {
  await page.getByLabel("Seu e-mail").fill("visitante@exemplo.test");
  await page.getByLabel("Título").fill(titulo);
  await page
    .getByLabel("Mensagem")
    .fill("Mensagem de teste para conferir a política de segurança.");
}

test.beforeEach(async ({ page }) => {
  await origemUnica(page);
});

for (const rota of ["/", "/privacidade/", "/nao-existe-csp/"]) {
  test(`${rota}: <meta> de CSP e nenhuma violação ao abrir`, async ({
    page,
  }) => {
    const violacoes = await vigiarCsp(page);
    await abrir(page, rota);
    await page.waitForLoadState("networkidle");
    await conferirMeta(page, "self");
    expect(await violacoes()).toEqual([]);
  });
}

test("trocar o tema e abrir o menu: nenhuma violação", async ({ page }) => {
  const violacoes = await vigiarCsp(page);
  await abrir(page);
  if (ehCelular()) await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: /^Usar tema/ }).click();
  await page.waitForLoadState("networkidle");
  expect(await violacoes()).toEqual([]);
});

test("com o polyfill do Popover: menu e tema sem violação", async ({
  page,
}) => {
  const violacoes = await vigiarCsp(page);
  await page.addInitScript(() => {
    // Simula um navegador sem a API, para carregar o polyfill (ADR 0006).
    delete (HTMLElement.prototype as { popover?: unknown }).popover;
  });
  await abrir(page);
  await page.waitForLoadState("networkidle");
  if (ehCelular()) await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: /^Usar tema/ }).click();
  expect(await violacoes()).toEqual([]);
});

test("enviar o formulário com JavaScript: nenhuma violação", async ({
  page,
}) => {
  const violacoes = await vigiarCsp(page);
  await abrir(page);
  const marca = marcaUnica();
  await preencher(page, `CSP ${marca}`);
  await page
    .getByRole("form", { name: "Vamos conversar?" })
    .getByRole("button", { name: "Enviar mensagem" })
    .click();
  await expect(
    page.getByRole("form", { name: "Vamos conversar?" }).getByRole("status"),
  ).toHaveText(/Mensagem enviada/);
  await expect.poll(async () => (await mensagensCom(marca)).length).toBe(1);
  expect(await violacoes()).toEqual([]);
});

test.describe("sem JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("enviar o formulário: form-action permite o envio, nenhuma violação", async ({
    page,
  }) => {
    const violacoes = await vigiarCsp(page);
    await abrir(page);
    const marca = marcaUnica();
    await preencher(page, `CSP sem JS ${marca}`);
    await page.getByRole("button", { name: "Enviar mensagem" }).click();
    await expect(page).toHaveURL(/\/contato\/enviado\/$/);
    await expect.poll(async () => (await mensagensCom(marca)).length).toBe(1);
    expect(await violacoes()).toEqual([]);
  });
});
