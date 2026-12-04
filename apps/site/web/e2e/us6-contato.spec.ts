import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test, type Page } from "@playwright/test";

import {
  DESTINO_DE_TESTE,
  marcaUnica,
  mensagensCom,
  origemUnica,
} from "./contato-servico";
import { abrir, verificarAcessibilidade } from "./helpers";

// Spec 004, US1 — Enviar uma mensagem pelo site (cenários 1–4; FR-001, FR-007, FR-009,
// FR-010, FR-017; contracts/ui.md). O serviço dos E2E grava as mensagens num arquivo
// (`contato-servico.ts`); nada sai por e-mail.

const FINALIDADES =
  "Fale com a NativCode para enviar sugestões, feedback, dúvidas institucionais, propostas de parceria ou oportunidades.";

const ehCelular = () => test.info().project.name === "celular";
const secao = (page: Page) => page.locator("section#contato");
const formulario = (page: Page) =>
  page.getByRole("form", { name: "Vamos conversar?" });

/** Escolhe "Contato" na navegação principal; no celular, abre o menu antes. */
async function irParaContato(page: Page) {
  if (ehCelular()) await page.getByRole("button", { name: "Menu" }).click();
  await page
    .getByRole("navigation", { name: "Principal" })
    .getByRole("link", { name: "Contato", exact: true })
    .click();
}

async function preencher(page: Page, titulo: string) {
  await page.getByLabel("Seu e-mail").fill("visitante@exemplo.test");
  await page.getByLabel("Título").fill(titulo);
  await page
    .getByLabel("Mensagem")
    .fill("Gostaria de sugerir um produto para pequenos negócios.");
}

test.beforeEach(async ({ page }) => {
  await origemUnica(page);
  await abrir(page);
});

test('"Contato" na navegação leva à seção (cenário 1)', async ({ page }) => {
  await irParaContato(page);
  await expect(page).toHaveURL(/#contato$/);
  await expect(secao(page)).toBeInViewport();
  await expect(
    page.getByRole("heading", { level: 2, name: "Vamos conversar?" }),
  ).toBeInViewport();
});

test("a seção tem o formulário, o aviso e o link da Política (cenário 1)", async ({
  page,
}) => {
  const regiao = page.getByRole("region", { name: "Vamos conversar?" });
  await expect(regiao).toContainText(FINALIDADES);
  const form = formulario(page);
  await expect(form).toHaveAttribute("method", "post");
  await expect(form).toHaveAttribute("action", "/api/contato");
  await expect(form).toContainText("Todos os campos são obrigatórios.");

  const email = page.getByLabel("Seu e-mail");
  await expect(email).toHaveAttribute("type", "email");
  await expect(email).toHaveAttribute("autocomplete", "email");
  await expect(email).toHaveAttribute("maxlength", "254");
  await expect(email).toHaveAttribute("required", "");
  const titulo = page.getByLabel("Título");
  await expect(titulo).toHaveAttribute("minlength", "3");
  await expect(titulo).toHaveAttribute("maxlength", "120");
  const mensagem = page.getByLabel("Mensagem");
  await expect(mensagem).toHaveAttribute("minlength", "10");
  await expect(mensagem).toHaveAttribute("maxlength", "5000");

  await expect(
    form.getByRole("button", { name: "Enviar mensagem" }),
  ).toHaveAttribute("type", "submit");
  await expect(form).toContainText(
    "Usamos seu e-mail, o título e a mensagem só para responder. Nada fica guardado no site.",
  );
  await expect(
    form.getByRole("link", { name: "Veja a Política de privacidade." }),
  ).toHaveAttribute("href", "/privacidade/");
});

test("envio válido: confirmação, campos limpos e mensagem repassada (cenários 2 e 3)", async ({
  page,
}) => {
  const marca = marcaUnica();
  await preencher(page, `Ideia ${marca}`);
  await formulario(page)
    .getByRole("button", { name: "Enviar mensagem" })
    .click();

  const status = formulario(page).getByRole("status");
  await expect(status).toHaveText(
    "Mensagem enviada. Vamos responder no e-mail que você informou.",
  );
  await expect(status).toBeFocused();
  await expect(page.getByLabel("Seu e-mail")).toHaveValue("");
  await expect(page.getByLabel("Título")).toHaveValue("");
  await expect(page.getByLabel("Mensagem")).toHaveValue("");

  await expect.poll(async () => (await mensagensCom(marca)).length).toBe(1);
  const [mensagem] = await mensagensCom(marca);
  expect(mensagem?.subject).toBe(`[Site NativCode] Ideia ${marca}`);
  expect(JSON.stringify(mensagem?.replyTo)).toContain("visitante@exemplo.test");
  expect(JSON.stringify(mensagem?.to)).toContain(DESTINO_DE_TESTE);
  expect(mensagem?.text).toContain(
    "Gostaria de sugerir um produto para pequenos negócios.",
  );
});

test("o destino não aparece na página nem no código entregue (cenário 4)", async ({
  page,
}) => {
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  expect(await page.content()).not.toContain(DESTINO_DE_TESTE);
  const texto = await page.locator("body").innerText();
  expect(texto).not.toMatch(/[^\s@]+@[^\s@]+\.[^\s@]+/);

  const out = fileURLToPath(new URL("../out", import.meta.url));
  const pendentes = [out];
  while (pendentes.length > 0) {
    const pasta = pendentes.pop() as string;
    for (const item of await readdir(pasta, { withFileTypes: true })) {
      const caminho = join(pasta, item.name);
      if (item.isDirectory()) pendentes.push(caminho);
      else if (/\.(html|js|txt|json)$/.test(item.name)) {
        expect(await readFile(caminho, "utf8"), caminho).not.toContain(
          DESTINO_DE_TESTE,
        );
      }
    }
  }
});

test("nenhuma requisição ao serviço antes do envio (NFR-002)", async ({
  page,
}) => {
  const chamadas: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) chamadas.push(r.url());
  });
  await abrir(page);
  await page.getByLabel("Seu e-mail").fill("visitante@exemplo.test");
  await page.getByLabel("Título").fill("Sem envio");
  expect(chamadas).toEqual([]);
});

test.describe("faixa escura nos dois temas", () => {
  for (const tema of ["light", "dark"] as const) {
    test(`tema ${tema}: fundo escuro e axe sem violações (vazio e enviado)`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: tema });
      await abrir(page);
      await secao(page).scrollIntoViewIfNeeded();
      const { fundo, esquema, pagina } = await secao(page).evaluate((el) => {
        const estilo = getComputedStyle(el);
        return {
          fundo: estilo.backgroundColor,
          esquema: estilo.colorScheme,
          pagina: getComputedStyle(document.body).backgroundColor,
        };
      });
      expect(esquema).toContain("dark");
      expect(fundo).toMatch(/^rgb\(/);
      expect(fundo).not.toBe(pagina);
      const canais = (fundo.match(/\d+/g) ?? []).slice(0, 3).map(Number);
      expect(canais).toHaveLength(3);
      for (const c of canais) expect(c).toBeLessThan(0x20);
      await verificarAcessibilidade(page);

      await preencher(page, `Tema ${tema} ${marcaUnica()}`);
      await formulario(page)
        .getByRole("button", { name: "Enviar mensagem" })
        .click();
      await expect(formulario(page).getByRole("status")).toContainText(
        "Mensagem enviada.",
      );
      await verificarAcessibilidade(page);
    });
  }
});
