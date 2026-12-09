import { expect, test, type Page } from "@playwright/test";

// T053 — CSP (research §22; spec 005, "CSP por página"): o build leva a CSP numa `<meta>`
// com os hashes dos scripts inline (o de tema incluído) e `form-action 'none'`. Nenhuma
// violação no fluxo completo: tema, exemplo, cálculo próprio (com o sinal), lembrar,
// copiar, nova impressão e "Restaurar tudo".

/**
 * Registra violações de CSP pelo evento `securitypolicyviolation` e pelas mensagens
 * "Content Security Policy" do console do navegador.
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

async function conferirMeta(page: Page) {
  const politica = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute("content");
  expect(politica).toContain("default-src 'self'");
  expect(politica).toMatch(/script-src 'self'( 'sha256-[A-Za-z0-9+/=]+')+;/);
  expect(politica).not.toMatch(/script-src[^;]*'unsafe-inline'/);
  expect(politica).toContain("connect-src 'self'");
  expect(politica).toContain("form-action 'none'");
}

for (const rota of [
  "/",
  "/como-funciona/",
  "/perguntas-frequentes/",
  "/privacidade/",
  "/nao-existe-csp/",
]) {
  test(`${rota}: <meta> de CSP e nenhuma violação ao abrir`, async ({
    page,
  }) => {
    const violacoes = await vigiarCsp(page);
    await page.goto(rota, { waitUntil: "load" });
    await page.waitForLoadState("networkidle");
    await conferirMeta(page);
    expect(await violacoes()).toEqual([]);
  });
}

test("fluxo completo: nenhuma violação", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const violacoes = await vigiarCsp(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  await page
    .locator("header")
    .getByRole("button", { name: "Tema escuro" })
    .click();
  await page.getByRole("button", { name: "Ver um exemplo" }).click();
  await page.getByRole("button", { name: "Sair do exemplo" }).click();

  const sinal = page.waitForResponse((r) => r.url().endsWith("/uso/calculo"));
  for (const [id, texto] of Object.entries({
    precoRolo: "100",
    pesoRolo: "1000",
    consumo: "80",
    horas: "5",
    minutos: "0",
    potencia: "150",
    tarifa: "1,00",
    margem: "30",
  }))
    await page.locator(`#${id}`).fill(texto);
  expect((await sinal).status()).toBe(204);

  await page.getByRole("checkbox", { name: /Lembrar configurações/ }).check();
  await page
    .getByRole("region", { name: "Seu resultado" })
    .getByRole("button", { name: "Copiar resultado" })
    .click();
  await expect(page.locator("#mensagem-copia")).toHaveText("Resultado copiado");
  await page.getByRole("button", { name: "Nova impressão" }).click();
  await page.getByRole("button", { name: "Restaurar tudo" }).click();
  await page
    .getByRole("dialog", { name: "Restaurar tudo?" })
    .getByRole("button", { name: "Restaurar tudo" })
    .click();
  await page.reload();
  await page.waitForLoadState("networkidle");
  expect(await violacoes()).toEqual([]);
});
