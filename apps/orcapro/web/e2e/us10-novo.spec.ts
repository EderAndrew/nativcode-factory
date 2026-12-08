import { expect, test, type Dialog, type Page } from "@playwright/test";

import {
  CAMPOS,
  item,
  preencherObrigatorios,
  secao,
  SECOES,
  verificarAcessibilidade,
} from "./helpers";

// T064 — US10: começar um novo orçamento (spec US10, cenários 1–3; FR-055;
// data-model.md Referencia; contracts/ui.md, "Barra do orçamento" e "Diálogos").
// Confirmação só com alterações não salvas; confirmado, estado inicial, prévia de
// exemplo e foco no início do formulário. Dados fictícios.

const botao = (page: Page, nome: string) =>
  page.getByRole("button", { name: nome, exact: true });
const novo = (page: Page) => botao(page, "Novo orçamento");
const dialogo = (page: Page) => page.locator("dialog[open]");
const tituloDialogo = (page: Page) =>
  dialogo(page).getByRole("heading", { name: "Começar um novo orçamento?" });
const selo = (page: Page) => page.locator("[data-selo-estado]");
const retorno = (page: Page) => page.locator("[data-retorno-arquivo]");
const previa = (page: Page) => page.locator("#previa");
const seloExemplo = (page: Page) =>
  previa(page).getByText("Exemplo", { exact: true });
const lista = (page: Page) =>
  page.getByRole("list", { name: "Itens do orçamento" });
const desfazer = (page: Page) =>
  lista(page).getByRole("button", { name: "Desfazer", exact: true });

/** Avisos nativos ao sair (`beforeunload`), aceitos. */
function registrarAvisos(page: Page): Dialog[] {
  const avisos: Dialog[] = [];
  page.on("dialog", async (d) => {
    if (d.type() !== "beforeunload") return;
    avisos.push(d);
    await d.accept();
  });
  return avisos;
}

/** Remove o item `n` pelo menu (celular) ou pelo botão direto (computador). */
async function remover(page: Page, n: number): Promise<void> {
  const nome = `Remover item ${n}`;
  const menu = botao(page, `Ações do item ${n}`);
  if (await menu.isVisible()) {
    await menu.click();
    await page.locator(`[popover]:popover-open [aria-label="${nome}"]`).click();
    return;
  }
  await page.locator(`button[aria-label="${nome}"]:visible`).click();
}

/** Obrigatórios, um segundo item removido (aviso de desfazer) e a seção 6 aberta. */
async function preencherComAlteracoes(page: Page): Promise<void> {
  await preencherObrigatorios(page);
  await page.locator(CAMPOS.titulo).fill("Revisão elétrica");
  await botao(page, "Adicionar item").click();
  await item(page, 2)
    .getByLabel("Descrição", { exact: true })
    .fill("Tomadas novas");
  await remover(page, 2);
  await expect(desfazer(page)).toBeVisible();
  await secao(page, "Condições comerciais").locator(":scope > summary").click();
  await expect(secao(page, "Condições comerciais")).toHaveAttribute("open");
  await expect(selo(page)).toHaveText("Alterações não salvas");
  await expect(seloExemplo(page)).toHaveCount(0);
}

/** O formulário e a prévia no estado da primeira visita. */
async function esperarEstadoInicial(page: Page): Promise<void> {
  await expect(page.locator(CAMPOS.fornecedorNome)).toHaveValue("");
  await expect(page.locator(CAMPOS.clienteNome)).toHaveValue("");
  await expect(page.locator(CAMPOS.titulo)).toHaveValue("");
  await expect(item(page, 1)).toHaveCount(1);
  await expect(item(page, 2)).toHaveCount(0);
  await expect(
    item(page, 1).getByLabel("Descrição", { exact: true }),
  ).toHaveValue("");
  await expect(desfazer(page)).toHaveCount(0);
  // Seções 1 a 4 abertas, 5 a 7 fechadas (FR-010).
  for (const [i, nome] of SECOES.entries()) {
    const s = secao(page, nome);
    if (i < 4) await expect(s).toHaveAttribute("open");
    else await expect(s).not.toHaveAttribute("open");
  }
  await expect(selo(page)).toHaveText("Exemplo");
  await expect(seloExemplo(page)).toBeVisible();
  await expect(retorno(page)).toHaveCount(0);
}

test.describe("cenário 1: com alterações não salvas, a confirmação avisa (FR-055)", () => {
  test("cancelar não muda nada e devolve o foco ao botão", async ({ page }) => {
    await page.goto("/");
    await preencherComAlteracoes(page);

    await novo(page).click();
    await expect(tituloDialogo(page)).toBeVisible();
    await expect(
      dialogo(page).getByText(
        "As alterações que não foram salvas em arquivo serão perdidas.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(botao(page, "Cancelar")).toBeFocused();
    await verificarAcessibilidade(page);

    await botao(page, "Cancelar").click();
    await expect(dialogo(page)).toHaveCount(0);
    await expect(novo(page)).toBeFocused();
    await expect(page.locator(CAMPOS.fornecedorNome)).toHaveValue(
      "Conceição Reformas Ltda.",
    );
    await expect(page.locator(CAMPOS.titulo)).toHaveValue("Revisão elétrica");
    await expect(desfazer(page)).toBeVisible();
    await expect(secao(page, "Condições comerciais")).toHaveAttribute("open");
    await expect(selo(page)).toHaveText("Alterações não salvas");
  });

  test("Esc também cancela", async ({ page }) => {
    await page.goto("/");
    await preencherComAlteracoes(page);

    await novo(page).click();
    await expect(tituloDialogo(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialogo(page)).toHaveCount(0);
    await expect(page.locator(CAMPOS.titulo)).toHaveValue("Revisão elétrica");
    await expect(selo(page)).toHaveText("Alterações não salvas");
  });
});

test("cenário 2: confirmado, volta ao estado inicial, prévia de exemplo e foco no início", async ({
  page,
}) => {
  const avisos = registrarAvisos(page);
  await page.goto("/");
  await preencherComAlteracoes(page);

  await novo(page).click();
  await dialogo(page).getByRole("button", { name: "Começar novo" }).click();
  await expect(dialogo(page)).toHaveCount(0);
  await esperarEstadoInicial(page);
  await expect(page.locator(CAMPOS.fornecedorNome)).toBeFocused();

  // De novo no estado inicial: pedir outro "Novo" não pergunta, e sair não avisa.
  await novo(page).click();
  await expect(dialogo(page)).toHaveCount(0);
  await expect(page.locator(CAMPOS.fornecedorNome)).toBeFocused();
  await page.reload();
  expect(avisos).toHaveLength(0);
});

test.describe("cenário 3: sem nada a perder, nada é perguntado", () => {
  test("nenhum dado preenchido", async ({ page }) => {
    await page.goto("/");
    await expect(selo(page)).toHaveText("Exemplo");
    await novo(page).click();
    await expect(dialogo(page)).toHaveCount(0);
    await esperarEstadoInicial(page);
    await expect(page.locator(CAMPOS.fornecedorNome)).toBeFocused();
  });

  test("dado apagado de volta ao vazio", async ({ page }) => {
    await page.goto("/");
    await page.locator(CAMPOS.clienteNome).fill("Mário Araújo");
    await expect(selo(page)).toHaveText("Alterações não salvas");
    await page.locator(CAMPOS.clienteNome).fill("");
    await expect(selo(page)).toHaveText("Exemplo");
    await novo(page).click();
    await expect(dialogo(page)).toHaveCount(0);
  });

  test("depois de salvar, novo sem pergunta", async ({ page }) => {
    await page.goto("/");
    await preencherObrigatorios(page);
    const download = page.waitForEvent("download");
    await botao(page, "Salvar orçamento").click();
    await download;
    await expect(selo(page)).toHaveText("Salvo em arquivo");

    await novo(page).click();
    await expect(dialogo(page)).toHaveCount(0);
    await esperarEstadoInicial(page);
    await expect(page.locator(CAMPOS.fornecedorNome)).toBeFocused();
  });
});
