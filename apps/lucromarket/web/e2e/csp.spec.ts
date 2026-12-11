import { expect, test, type Page } from "@playwright/test";

import { areaResultado, campo, ROTULOS_LUCRO } from "./helpers";

// T052 — CSP (research §22; spec 005, "CSP por página"): o build leva a CSP numa `<meta>`
// com os hashes dos scripts inline (o de tema incluído) e `form-action 'none'`. Nenhuma
// violação nas quatro páginas, na 404 e no fluxo completo (tema, três modos, sinal,
// copiar, limpar); texto com `<script>` digitado nos campos não executa.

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
  "/perguntas-frequentes/",
  "/privacidade/",
  "/termos/",
  "/nao-existe-csp/",
]) {
  for (const tema of ["claro", "escuro"] as const) {
    test(`${rota} (tema ${tema}): <meta> de CSP e nenhuma violação ao abrir`, async ({
      page,
    }) => {
      if (tema === "escuro")
        await page.addInitScript(() => {
          localStorage.setItem("lucromarket-tema", "dark");
        });
      const violacoes = await vigiarCsp(page);
      await page.goto(rota, { waitUntil: "load" });
      await page.waitForLoadState("networkidle");
      await conferirMeta(page);
      if (tema === "escuro")
        await expect(page.locator("html")).toHaveAttribute(
          "data-color-scheme",
          "dark",
        );
      expect(await violacoes()).toEqual([]);
    });
  }
}

test("fluxo completo: nenhuma violação", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const violacoes = await vigiarCsp(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  await page
    .getByRole("banner")
    .getByRole("button", { name: "Tema escuro" })
    .click();
  const sinal = page.waitForResponse((r) => r.url().endsWith("/uso/calculo"));
  await campo(page, ROTULOS_LUCRO.outros).fill("2,00");
  expect((await sinal).status()).toBe(204);

  await page.getByRole("radio", { name: "Que preço cobrar" }).check();
  await page.getByRole("radio", { name: "Comparar marketplaces" }).check();
  await page.getByRole("button", { name: "Acrescentar cenário" }).click();
  await page.getByRole("radio", { name: "Quanto eu lucro" }).check();
  await areaResultado(page)
    .getByRole("button", { name: "Copiar resultado" })
    .click();
  await expect(page.locator("#mensagem-copia")).toHaveText("Resultado copiado");
  await page.getByRole("button", { name: "Limpar", exact: true }).click();
  await page.reload();
  await page.waitForLoadState("networkidle");
  expect(await violacoes()).toEqual([]);
});

test("texto com <script> digitado nos campos não vira HTML", async ({
  page,
}) => {
  const dialogos: string[] = [];
  page.on("dialog", (d) => {
    dialogos.push(d.message());
    void d.dismiss();
  });
  const violacoes = await vigiarCsp(page);
  await page.goto("/");
  const scripts = await page.locator("script").count();
  const ataque = '<script>alert("x")</script><img src=x onerror=alert(1)>';
  for (const rotulo of [
    ROTULOS_LUCRO.precoVenda,
    ROTULOS_LUCRO.comissao,
    ROTULOS_LUCRO.outros,
  ]) {
    await campo(page, rotulo).fill(ataque);
    await campo(page, rotulo).blur();
  }
  await page.waitForTimeout(1200);
  expect(await page.locator("script").count()).toBe(scripts);
  expect(await page.locator("img[src='x']").count()).toBe(0);
  expect(dialogos).toEqual([]);
  expect(await violacoes()).toEqual([]);
  // O texto fica só no valor do campo, como texto; a mensagem de erro não o repete.
  await expect(campo(page, ROTULOS_LUCRO.outros)).toHaveValue(ataque);
});
