import { expect, test, type Page, type Request } from "@playwright/test";

import { CAMPOS, campo, preencher, resultado } from "./helpers";

const CENARIO_2 = { materiaPrima: "100", margem: "30", taxas: "10" } as const;

const ORIENTACAO_CENARIO_7 =
  "Informe pelo menos um custo maior que zero para ver o preço sugerido.";

/** Tudo o que a página guarda no navegador: deve estar vazio (SC-009). */
async function armazenamento(page: Page) {
  const local = await page.evaluate(async () => ({
    localStorage: localStorage.length,
    sessionStorage: sessionStorage.length,
    indexedDB: (await indexedDB.databases()).map((db) => db.name),
  }));
  const cookies = await page.context().cookies();
  return { ...local, cookies: cookies.length };
}

test.describe("privacidade (SC-006, SC-008, SC-009)", () => {
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  });

  test("depois de carregar: digitar, copiar e limpar sem nenhuma requisição", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const requisicoes: Request[] = [];
    page.on("request", (r) => requisicoes.push(r));

    await preencher(page, CENARIO_2);
    await expect(resultado(page).getByTestId("preco")).toHaveText("R$ 166,67");
    await page.getByRole("button", { name: "Copiar resultado" }).click();
    await expect(page.locator("#mensagem-copia")).toHaveText(
      "Resultado copiado.",
    );
    await page.getByText("Como calculamos", { exact: true }).click();
    await page.getByRole("button", { name: "Limpar campos" }).click();
    // Dá tempo para qualquer requisição atrasada aparecer.
    await page.waitForTimeout(1_500);

    expect(requisicoes.map((r) => r.url())).toEqual([]);
  });

  test("valores fora da URL e do armazenamento; recarregar volta ao início", async ({
    page,
  }) => {
    await page.goto("/");
    const urlInicial = page.url();
    await preencher(page, CENARIO_2);
    await expect(resultado(page).getByTestId("preco")).toHaveText("R$ 166,67");
    await page.getByRole("button", { name: "Copiar resultado" }).click();
    await expect(page.locator("#mensagem-copia")).toHaveText(
      "Resultado copiado.",
    );

    expect(page.url()).toBe(urlInicial);
    expect(new URL(page.url()).search).toBe("");
    expect(new URL(page.url()).hash).toBe("");
    expect(await armazenamento(page)).toEqual({
      localStorage: 0,
      sessionStorage: 0,
      indexedDB: [],
      cookies: 0,
    });

    await page.reload();
    for (const id of Object.values(CAMPOS)) {
      await expect(page.locator(`#${id}`)).toHaveValue("");
    }
    await expect(resultado(page)).toContainText(ORIENTACAO_CENARIO_7);
    expect(await armazenamento(page)).toEqual({
      localStorage: 0,
      sessionStorage: 0,
      indexedDB: [],
      cookies: 0,
    });
  });

  test("limpar mostra a orientação do Cenário 7 com foco no primeiro campo", async ({
    page,
  }) => {
    await page.goto("/");
    await preencher(page, CENARIO_2);
    await expect(resultado(page).getByTestId("preco")).toHaveText("R$ 166,67");
    await page.getByRole("button", { name: "Limpar campos" }).click();
    await expect(resultado(page)).toContainText(ORIENTACAO_CENARIO_7);
    await expect(resultado(page)).not.toContainText("R$");
    await expect(campo(page, "materiaPrima")).toBeFocused();
  });
});
