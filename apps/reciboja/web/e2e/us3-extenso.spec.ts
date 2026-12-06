import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import { CAMPOS, preencherObrigatorios, textoDoPdf } from "./helpers";

// US3 — valor por extenso (spec US3, "Cenários do valor por extenso", SC-003;
// contracts/ui.md "Campos"). Dados fictícios.

/** Tabela "Cenários do valor por extenso" da spec: valor digitado → extenso. */
const CENARIOS: readonly (readonly [string, string])[] = [
  ["0,01", "Um centavo"],
  ["0,50", "Cinquenta centavos"],
  ["1,00", "Um real"],
  ["1,01", "Um real e um centavo"],
  ["2,00", "Dois reais"],
  ["10,50", "Dez reais e cinquenta centavos"],
  ["100,00", "Cem reais"],
  ["101,00", "Cento e um reais"],
  ["350,00", "Trezentos e cinquenta reais"],
  ["850,00", "Oitocentos e cinquenta reais"],
  ["1.000,00", "Mil reais"],
  ["1.100,00", "Mil e cem reais"],
  [
    "1.234,56",
    "Mil duzentos e trinta e quatro reais e cinquenta e seis centavos",
  ],
  ["1.000.000,00", "Um milhão de reais"],
  ["2.000.000,00", "Dois milhões de reais"],
  ["1.000.001,00", "Um milhão e um reais"],
];

const extenso = (page: Page) => page.locator("#valor-extenso");
const documento = (page: Page) =>
  page.getByRole("article", { name: "Documento do recibo" });
const valorNaPrevia = (page: Page) =>
  documento(page).locator('[data-bloco="valor"] [data-item="valor"]').last();

const minuscula = (t: string) =>
  t.charAt(0).toLocaleLowerCase("pt-BR") + t.slice(1);
const semEspaco = (t: string) => t.replace(/\s+/g, "");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("campo somente leitura, com rótulo, sem anúncio próprio", async ({
  page,
}) => {
  const campo = extenso(page);
  await expect(campo).toHaveJSProperty("tagName", "OUTPUT");
  await expect(page.getByText("Valor por extenso (automático)")).toBeVisible();
  await expect(campo).toHaveAttribute("aria-live", "off");
  await expect(campo).not.toHaveAttribute("contenteditable");
  await expect(campo).toHaveText("");

  await page.locator(CAMPOS.valor).fill("850");
  await campo.click();
  await page.keyboard.type("outro texto");
  await expect(campo).toHaveText("Oitocentos e cinquenta reais");
});

// Um teste por linha da tabela, cada um com página nova e um só download: o Chromium
// deixa de entregar downloads de uma mesma página depois de ~10 seguidos em poucos
// milissegundos (visto no 11º valor), o que não é uso real.
for (const [digitado, esperado] of CENARIOS) {
  test(`R$ ${digitado}: "${esperado}" no campo, na prévia e no PDF`, async ({
    page,
  }) => {
    await preencherObrigatorios(page, { valor: digitado });
    await expect(extenso(page)).toHaveText(esperado);
    await expect(valorNaPrevia(page)).toHaveText(esperado);
    await expect(documento(page)).toContainText(`(${minuscula(esperado)})`);

    const download = page.waitForEvent("download");
    await page
      .locator("#previa")
      .getByRole("button", { name: "Baixar PDF" })
      .click();
    const pdf = semEspaco(
      await textoDoPdf(await readFile(await (await download).path())),
    );
    expect(pdf, "extenso na caixa do valor").toContain(semEspaco(esperado));
    expect(pdf, "extenso na declaração").toContain(
      semEspaco(`(${minuscula(esperado)})`),
    );
  });
}

test("valor inválido, vazio ou zero: campo vazio e prévia com o exemplo", async ({
  page,
}) => {
  const valor = page.locator(CAMPOS.valor);
  for (const digitado of ["abc", "0", "0,00", "1.234", "1,234", ""]) {
    await valor.fill("1234,56");
    await expect(extenso(page)).not.toHaveText("");
    await valor.fill(digitado);
    await expect(extenso(page), `"${digitado}"`).toHaveText("");
    await expect(valorNaPrevia(page), `"${digitado}"`).toHaveText(
      "Oitocentos e cinquenta reais",
    );
    await expect(valorNaPrevia(page)).toHaveAttribute("data-exemplo", "");
  }
});
