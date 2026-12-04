import { expect, test, type Page } from "@playwright/test";

import { preencher, resultado } from "./helpers";

// Spec 005, US4 (T039; contracts/cabecalhos.md "CSP por página"): o build estático leva a
// CSP numa <meta> com os hashes dos scripts inline de cada página (`form-action 'none'`:
// o Precifica não envia formulários). Nenhuma violação ao abrir as páginas e no fluxo de
// cálculo e cópia.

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
  expect(politica).toContain("form-action 'none'");
  const segundoElemento = await page.evaluate(
    () => document.head.children[1]?.getAttribute("http-equiv") ?? null,
  );
  expect(segundoElemento).toBe("Content-Security-Policy");
}

for (const rota of ["/", "/nao-existe-csp/"]) {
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

test("calcular e copiar o resultado: nenhuma violação", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const violacoes = await vigiarCsp(page);
  await page.goto("/", { waitUntil: "load" });
  await preencher(page, { materiaPrima: "100", margem: "30", taxas: "10" });
  await expect(resultado(page).getByTestId("preco")).toHaveText("R$ 166,67");
  await page.getByRole("button", { name: "Copiar resultado" }).click();
  await expect(page.locator("#mensagem-copia")).toHaveText(
    "Resultado copiado.",
  );
  expect(await violacoes()).toEqual([]);
});
