import { expect, test, type Page } from "@playwright/test";

import { CAMPOS, hojeNoNavegador, preencherObrigatorios } from "./helpers";

// US1 — gerar um recibo (spec US1, FR-045, FR-053, FR-083; contracts/ui.md "Erros e
// mensagens"). Dados fictícios.

const botaoPdf = (page: Page) =>
  page.locator("#previa").getByRole("button", { name: "Baixar PDF" });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("obrigatórios válidos geram o PDF com o nome da data, sem cadastro", async ({
  page,
}) => {
  await expect(page.getByText(/cadastr(e-se|ar)|entrar|login/i)).toHaveCount(0);
  await preencherObrigatorios(page);

  const download = page.waitForEvent("download");
  await botaoPdf(page).click();
  const arquivo = await download;

  expect(arquivo.suggestedFilename()).toBe(
    `recibo-${await hojeNoNavegador(page)}.pdf`,
  );
  const caminho = await arquivo.path();
  const { readFile } = await import("node:fs/promises");
  const bytes = await readFile(caminho);
  expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
  await expect(
    page.getByRole("status").filter({ hasText: "PDF gerado" }),
  ).toHaveCount(1);
});

test("o nome do arquivo usa a data escolhida e nunca o documento", async ({
  page,
}) => {
  await preencherObrigatorios(page);
  await page.locator(CAMPOS.emitenteDocumento).fill("529.982.247-25");
  await page.locator(CAMPOS.data).fill("2026-01-15");
  const download = page.waitForEvent("download");
  await botaoPdf(page).click();
  expect((await download).suggestedFilename()).toBe("recibo-2026-01-15.pdf");
});

test("com obrigatórios vazios, nada é gerado e o foco vai ao primeiro erro", async ({
  page,
}) => {
  let baixou = false;
  page.on("download", () => {
    baixou = true;
  });

  await botaoPdf(page).click();

  const nome = page.locator(CAMPOS.emitenteNome);
  await expect(nome).toBeFocused();
  await expect(nome).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Informe o nome de quem recebeu.")).toBeVisible();
  await expect(page.getByText("Informe o valor recebido.")).toBeVisible();
  await expect(page.getByText("Escolha a forma de pagamento.")).toBeVisible();
  await expect(
    page.getByText("Corrija 7 campos para gerar o recibo."),
  ).toBeAttached();

  // A mensagem está ligada ao campo.
  const descrita = await nome.getAttribute("aria-describedby");
  expect(descrita).toBeTruthy();
  for (const id of descrita?.split(" ") ?? []) {
    await expect(page.locator(`#${id}`)).toBeAttached();
  }
  await expect(page.locator(`#${descrita?.split(" ").at(-1)}`)).toContainText(
    "Informe o nome de quem recebeu.",
  );

  await page.waitForTimeout(500);
  expect(baixou).toBe(false);
});

test("valor inválido: nada é gerado e a mensagem orienta a correção", async ({
  page,
}) => {
  await preencherObrigatorios(page, { valor: "1.234" });
  await botaoPdf(page).click();
  const valor = page.locator(CAMPOS.valor);
  await expect(valor).toBeFocused();
  await expect(
    page.getByText("Não deu para saber onde ficam os centavos.", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Corrija 1 campo para gerar o recibo."),
  ).toBeAttached();
});

test("o erro aparece ao sair do campo editado e some ao corrigir", async ({
  page,
}) => {
  const valor = page.locator(CAMPOS.valor);
  await expect(valor).toHaveAttribute("aria-invalid", "false");

  await valor.fill("abc");
  await expect(
    page.getByText("Digite só números", { exact: false }),
  ).toHaveCount(0);
  await valor.blur();
  await expect(
    page.getByText("Digite só números", { exact: false }),
  ).toBeVisible();
  await expect(valor).toHaveAttribute("aria-invalid", "true");

  await valor.fill("850");
  await expect(
    page.getByText("Digite só números", { exact: false }),
  ).toHaveCount(0);
  await expect(valor).toHaveAttribute("aria-invalid", "false");
});

test("sair de um campo sem editar não mostra erro", async ({ page }) => {
  await page.locator(CAMPOS.emitenteNome).focus();
  await page.locator(CAMPOS.emitenteNome).blur();
  await expect(page.getByText("Informe o nome de quem recebeu.")).toHaveCount(
    0,
  );
});

test("CPF é formatado ao sair do campo; inválido mostra o erro", async ({
  page,
}) => {
  const documento = page.locator(CAMPOS.emitenteDocumento);
  await documento.fill("52998224725");
  await documento.blur();
  await expect(documento).toHaveValue("529.982.247-25");

  await documento.fill("52998224724");
  await documento.blur();
  await expect(
    page.getByText("Este CPF não é válido. Confira os números."),
  ).toBeVisible();
});

test("'Outros' pede a descrição da forma de pagamento", async ({ page }) => {
  await preencherObrigatorios(page);
  await page.locator(CAMPOS.formaPagamento).selectOption("outros");
  const outros = page.locator(CAMPOS.formaOutros);
  await expect(outros).toBeVisible();
  await botaoPdf(page).click();
  await expect(outros).toBeFocused();
  await expect(page.getByText("Descreva a forma de pagamento.")).toBeVisible();
});

test("campos obrigatórios identificados no texto (NFR-007)", async ({
  page,
}) => {
  await expect(
    page.getByText(
      "Todos os campos são obrigatórios, exceto os marcados como opcionais.",
    ),
  ).toBeVisible();
  await expect(page.locator(CAMPOS.emitenteNome)).toHaveAttribute(
    "required",
    "",
  );
  await expect(page.getByText("(opcional)").first()).toBeVisible();
});
