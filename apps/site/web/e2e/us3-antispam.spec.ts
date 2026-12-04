import { expect, test, type Page } from "@playwright/test";

import { marcaUnica, mensagensCom, origemUnica } from "./contato-servico";
import { abrir } from "./helpers";

// Spec 004, US3 — Receber só mensagens de pessoas (FR-012a, FR-012b; contracts/ui.md,
// "Mensagens" e isca). Cada teste envia de um "IP" próprio (`origemUnica`).

const ENVIADO =
  "Mensagem enviada. Vamos responder no e-mail que você informou.";
const LIMITE =
  "Você enviou muitas mensagens em pouco tempo. Tente de novo mais tarde.";

const formulario = (page: Page) =>
  page.getByRole("form", { name: "Vamos conversar?" });
const status = (page: Page) => formulario(page).getByRole("status");

async function enviar(page: Page, titulo: string) {
  await page.getByLabel("Seu e-mail").fill("visitante@exemplo.test");
  await page.getByLabel("Título").fill(titulo);
  await page
    .getByLabel("Mensagem")
    .fill("Mensagem de teste dos limites de envio.");
  await formulario(page)
    .getByRole("button", { name: "Enviar mensagem" })
    .click();
}

test.beforeEach(async ({ page }) => {
  await origemUnica(page);
  await abrir(page);
});

test("isca preenchida: confirmação aparente e nada chega (cenário 1)", async ({
  page,
}) => {
  // Um robô preenche todos os campos, inclusive o que pessoas não veem.
  await page
    .locator('input[name="site_web"]')
    .evaluate((el: HTMLInputElement) => {
      el.value = "https://spam.example";
    });
  const marca = marcaUnica();
  await enviar(page, `Isca ${marca}`);
  await expect(status(page)).toHaveText(ENVIADO);
  await page.waitForTimeout(300);
  expect(await mensagensCom(marca)).toHaveLength(0);
});

test("o 6º envio seguido mostra o aviso de limite (cenário 2)", async ({
  page,
}) => {
  const marca = marcaUnica();
  for (let i = 1; i <= 5; i++) {
    await enviar(page, `Limite ${marca} ${i}`);
    await expect(status(page)).toHaveText(ENVIADO);
  }
  const titulo = `Limite ${marca} 6`;
  await enviar(page, titulo);
  await expect(status(page)).toHaveText(LIMITE);
  // O texto fica para tentar mais tarde.
  await expect(page.getByLabel("Título")).toHaveValue(titulo);
  await expect.poll(async () => (await mensagensCom(marca)).length).toBe(5);
});

test("a isca não recebe foco por teclado nem aparece para leitores de tela", async ({
  page,
}) => {
  await expect(
    page.getByRole("textbox", { name: "Não preencha este campo" }),
  ).toHaveCount(0);
  const isca = page.locator('input[name="site_web"]');
  await expect(isca).toHaveAttribute("tabindex", "-1");
  await expect(isca).toHaveAttribute("autocomplete", "off");
  // Fora da tela, mas não `display: none`.
  expect(await isca.evaluate((el) => getComputedStyle(el).display)).not.toBe(
    "none",
  );

  await page.getByLabel("Mensagem").focus();
  await page.keyboard.press("Tab");
  await expect(
    formulario(page).getByRole("button", { name: "Enviar mensagem" }),
  ).toBeFocused();
});
