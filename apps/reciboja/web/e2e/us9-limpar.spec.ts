import { fileURLToPath } from "node:url";

import { expect, test, type Page } from "@playwright/test";

import {
  CAMPOS,
  hojeNoNavegador,
  preencherObrigatorios,
  verificarAcessibilidade,
} from "./helpers";

// US9 — começar um novo recibo (spec US9; FR-063–FR-068; contracts/ui.md "Ações e
// estados" e "Diálogo de limpeza"; research §11). Com dados diferentes do estado
// inicial, "Limpar" pede confirmação num `<dialog>` modal; no estado inicial, não.

const LOGOTIPO = fileURLToPath(
  new URL("./fixtures/transparente.png", import.meta.url),
);

const limpar = (page: Page) =>
  page.locator("#previa").getByRole("button", { name: "Limpar", exact: true });
const dialogo = (page: Page) =>
  page.getByRole("dialog", { name: "Limpar o recibo?" });
const cancelar = (page: Page) =>
  dialogo(page).getByRole("button", { name: "Cancelar" });
const confirmar = (page: Page) =>
  dialogo(page).getByRole("button", { name: "Limpar dados" });
const exemplo = (page: Page) =>
  page.getByText("Dados de exemplo", { exact: true });
const logoNaPrevia = (page: Page) =>
  page.locator("#previa").getByRole("img", { name: "Logotipo do emitente" });

/** Preenche tudo, troca a data, carrega o logotipo e mostra os erros. */
async function preencherComLogotipo(page: Page): Promise<void> {
  await preencherObrigatorios(page);
  await page.locator(CAMPOS.numero).fill("001");
  await page.locator(CAMPOS.data).fill("2024-03-15");
  await page.locator("#logotipo").setInputFiles(LOGOTIPO);
  await expect(logoNaPrevia(page)).toBeVisible();
  await expect(exemplo(page)).toHaveCount(0);
}

async function dadosIntactos(page: Page): Promise<void> {
  await expect(page.locator(CAMPOS.emitenteNome)).toHaveValue("João da Silva");
  await expect(page.locator(CAMPOS.pagadorNome)).toHaveValue("Maria Oliveira");
  await expect(page.locator(CAMPOS.valor)).toHaveValue("850");
  await expect(page.locator(CAMPOS.formaPagamento)).toHaveValue("pix");
  await expect(page.locator(CAMPOS.numero)).toHaveValue("001");
  await expect(page.locator(CAMPOS.data)).toHaveValue("2024-03-15");
  await expect(logoNaPrevia(page)).toBeVisible();
}

/** Estado inicial de data-model.md: textos vazios, data de hoje, sem logotipo. */
async function estadoInicial(page: Page): Promise<void> {
  for (const seletor of [
    CAMPOS.emitenteNome,
    CAMPOS.emitenteDocumento,
    CAMPOS.pagadorNome,
    CAMPOS.pagadorDocumento,
    CAMPOS.valor,
    CAMPOS.formaPagamento,
    CAMPOS.descricao,
    CAMPOS.cidade,
    CAMPOS.uf,
    CAMPOS.numero,
  ]) {
    await expect(page.locator(seletor)).toHaveValue("");
  }
  await expect(page.locator(CAMPOS.formaOutros)).toHaveCount(0);
  await expect(page.locator(CAMPOS.data)).toHaveValue(
    await hojeNoNavegador(page),
  );
  await expect(logoNaPrevia(page)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Remover logotipo" }),
  ).toHaveCount(0);
  await expect(exemplo(page)).toBeVisible();
  // Nenhum erro à mostra: o formulário recomeça do zero.
  await expect(page.locator('[aria-invalid="true"]')).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("com dados, “Limpar” abre o diálogo com foco em “Cancelar”; Cancelar não muda nada", async ({
  page,
}) => {
  await preencherComLogotipo(page);
  await limpar(page).click();

  await expect(dialogo(page)).toBeVisible();
  await expect(
    dialogo(page).getByRole("heading", { level: 1, name: "Limpar o recibo?" }),
  ).toBeVisible();
  await expect(dialogo(page)).toContainText(
    "Todos os dados preenchidos e o logotipo serão apagados.",
  );
  await expect(cancelar(page)).toBeFocused();

  await cancelar(page).click();
  await expect(dialogo(page)).toBeHidden();
  await expect(limpar(page)).toBeFocused();
  await dadosIntactos(page);
});

test("Esc fecha o diálogo sem mudar nada e devolve o foco a “Limpar”", async ({
  page,
}) => {
  await preencherComLogotipo(page);
  await limpar(page).click();
  await expect(cancelar(page)).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialogo(page)).toBeHidden();
  await expect(limpar(page)).toBeFocused();
  await dadosIntactos(page);

  // Um Esc depois de escolher "Limpar dados" antes não reaproveita a escolha antiga:
  // reabrir e cancelar de novo continua sem limpar.
  await limpar(page).click();
  await page.keyboard.press("Escape");
  await dadosIntactos(page);
});

test("“Limpar dados” restaura o estado inicial e põe o foco no primeiro campo", async ({
  page,
}) => {
  await preencherComLogotipo(page);
  // Erros visíveis antes de limpar (pedido de PDF com um campo inválido).
  await page.locator(CAMPOS.cidade).fill("");
  await page
    .locator("#previa")
    .getByRole("button", { name: "Baixar PDF" })
    .click();
  await expect(page.locator(CAMPOS.cidade)).toHaveAttribute(
    "aria-invalid",
    "true",
  );

  await limpar(page).click();
  await confirmar(page).click();

  await expect(dialogo(page)).toBeHidden();
  await estadoInicial(page);
  await expect(page.locator(CAMPOS.emitenteNome)).toBeFocused();

  // Agora no estado inicial, "Limpar" de novo não pergunta.
  await limpar(page).click();
  await expect(dialogo(page)).toBeHidden();
  await estadoInicial(page);

  // O mesmo logotipo pode ser escolhido de novo depois de limpar.
  await page.locator("#logotipo").setInputFiles(LOGOTIPO);
  await expect(logoNaPrevia(page)).toBeVisible();
});

test("no estado inicial, “Limpar” limpa sem diálogo", async ({ page }) => {
  await estadoInicial(page);
  await limpar(page).click();
  await expect(dialogo(page)).toBeHidden();
  await estadoInicial(page);

  // Escrever e apagar volta ao estado inicial: também sem diálogo.
  await page.locator(CAMPOS.emitenteNome).fill("João");
  await page.locator(CAMPOS.emitenteNome).fill("");
  await limpar(page).click();
  await expect(dialogo(page)).toBeHidden();
  await expect(page.locator(CAMPOS.emitenteNome)).toBeFocused();

  // Só um logotipo, ou só outra data, já é um dado: pergunta.
  await page.locator("#logotipo").setInputFiles(LOGOTIPO);
  await expect(logoNaPrevia(page)).toBeVisible();
  await limpar(page).click();
  await expect(dialogo(page)).toBeVisible();
  await confirmar(page).click();
  await estadoInicial(page);

  await page.locator(CAMPOS.data).fill("2024-03-15");
  await limpar(page).click();
  await expect(dialogo(page)).toBeVisible();
  await confirmar(page).click();
  await estadoInicial(page);
});

test("acessibilidade com o diálogo aberto (axe)", async ({ page }) => {
  await preencherComLogotipo(page);
  await limpar(page).click();
  await expect(dialogo(page)).toBeVisible();
  await verificarAcessibilidade(page);
});
