import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import {
  expect,
  test,
  type BrowserContext,
  type Page,
  type Request,
} from "@playwright/test";

import { CAMPOS, textoDoPdf } from "./helpers";

// US6 — proteger minhas informações (spec US6, E11; FR-045 a FR-047; contracts/ui.md).
// Nenhum dado do recibo sai do dispositivo nem fica guardado. Valores únicos e
// fictícios, para que qualquer vazamento seja reconhecível; o logotipo (T046) também:
// nem os bytes do arquivo nem o `data:` URL reencodado aparecem em requisições
// (SC-004, NFR-016). O botão "Imprimir" chega na US8: aqui a impressão é emulada pela
// mídia `print`.

const LOGOTIPO = fileURLToPath(
  new URL("./fixtures/transparente.png", import.meta.url),
);

const VALORES = {
  emitenteNome: "Quixabeira Vandresen Tolstoi",
  emitenteDocumento: "529.982.247-25",
  pagadorNome: "Ermelinda Zurawski Bocaiuva",
  pagadorDocumento: "11.444.777/0001-61",
  valor: "4.321,87",
  formaOutros: "Permuta xilográfica",
  descricao: "Conserto peculiar do xilofone azulado",
  cidade: "Pindamonhangaba",
  numero: "QX-7781",
} as const;

/** Formas em que cada valor poderia aparecer numa requisição. */
function formasProibidas(): string[] {
  const formas = new Set<string>();
  for (const valor of Object.values(VALORES)) {
    formas.add(valor);
    formas.add(encodeURIComponent(valor));
    formas.add(encodeURIComponent(valor).replace(/%20/g, "+"));
    const digitos = valor.replace(/\D/g, "");
    if (digitos.length >= 6) formas.add(digitos);
  }
  // Trechos de uma palavra, que sobrevivem a outras codificações.
  for (const palavra of [
    "Quixabeira",
    "Vandresen",
    "Zurawski",
    "xilofone",
    "xilográfica",
    "Pindamonhangaba",
    "QX-7781",
    "4321",
  ]) {
    formas.add(palavra);
    formas.add(palavra.toUpperCase());
  }
  return [...formas];
}

/**
 * Trechos do logotipo: bytes do arquivo (como texto latin1 e em base64) e do PNG
 * reencodado (`data:` URL). Trechos do meio, longe dos cabeçalhos comuns a todo PNG.
 */
async function formasDoLogotipo(dataUrl: string): Promise<string[]> {
  const arquivo = await readFile(LOGOTIPO);
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const meio = (s: string, n: number) =>
    s.slice(Math.floor(s.length / 2) - n / 2, Math.floor(s.length / 2) + n / 2);
  const trechos = [
    "data:image/png;base64,",
    meio(base64, 48),
    meio(arquivo.toString("base64"), 48),
  ];
  // Também codificados para URL (`+`, `/` e `=` do base64 mudam).
  return [
    ...trechos,
    ...trechos.map(encodeURIComponent),
    meio(arquivo.toString("latin1"), 32),
  ];
}

interface Registro {
  readonly url: string;
  readonly metodo: string;
  readonly conteudo: string;
}

/** Registra toda requisição da página: URL, método, cabeçalhos e corpo. */
function registrarRede(page: Page): () => Promise<Registro[]> {
  const pendentes: Promise<Registro>[] = [];
  page.on("request", (r: Request) => {
    pendentes.push(
      r.allHeaders().then((cabecalhos) => {
        const corpo = r.postDataBuffer();
        return {
          url: r.url(),
          metodo: r.method(),
          conteudo: [
            r.url(),
            JSON.stringify(cabecalhos),
            corpo ? corpo.toString("utf8") : "",
            corpo ? corpo.toString("latin1") : "",
          ].join("\n"),
        };
      }),
    );
  });
  // Os cabeçalhos chegam de forma assíncrona: lidos só no fim.
  return () => Promise.all(pendentes);
}

async function preencherTudo(page: Page): Promise<void> {
  await page.locator(CAMPOS.emitenteNome).fill(VALORES.emitenteNome);
  await page.locator(CAMPOS.emitenteDocumento).fill(VALORES.emitenteDocumento);
  await page.locator(CAMPOS.pagadorNome).fill(VALORES.pagadorNome);
  await page.locator(CAMPOS.pagadorDocumento).fill(VALORES.pagadorDocumento);
  await page.locator(CAMPOS.valor).fill(VALORES.valor);
  await page.locator(CAMPOS.formaPagamento).selectOption("outros");
  await page.locator(CAMPOS.formaOutros).fill(VALORES.formaOutros);
  await page.locator(CAMPOS.descricao).fill(VALORES.descricao);
  await page.locator(CAMPOS.cidade).fill(VALORES.cidade);
  await page.locator(CAMPOS.uf).selectOption("SP");
  await page.locator(CAMPOS.numero).fill(VALORES.numero);
  await page.locator(CAMPOS.numero).blur();
}

async function baixarPdf(page: Page): Promise<string> {
  const download = page.waitForEvent("download");
  await page
    .locator("#previa")
    .getByRole("button", { name: "Baixar PDF" })
    .click();
  const arquivo = await download;
  return textoDoPdf(new Uint8Array(await readFile(await arquivo.path())));
}

/** Tudo o que o navegador guarda para a origem: armazenamento, IndexedDB, caches. */
async function armazenamento(page: Page, contexto: BrowserContext) {
  const local = await page.evaluate(async () => {
    const pares = (s: Storage) =>
      Object.fromEntries(
        Array.from({ length: s.length }, (_, i) => {
          const chave = s.key(i)!;
          return [chave, s.getItem(chave)];
        }),
      );
    const bancos = (await indexedDB.databases()).map((b) => b.name ?? "");
    const caches = "caches" in window ? await window.caches.keys() : [];
    return {
      localStorage: pares(localStorage),
      sessionStorage: pares(sessionStorage),
      bancos,
      caches,
      cookieDocumento: document.cookie,
    };
  });
  return { ...local, cookies: await contexto.cookies() };
}

async function formularioVazio(page: Page): Promise<void> {
  for (const seletor of [
    CAMPOS.emitenteNome,
    CAMPOS.emitenteDocumento,
    CAMPOS.pagadorNome,
    CAMPOS.pagadorDocumento,
    CAMPOS.valor,
    CAMPOS.descricao,
    CAMPOS.cidade,
    CAMPOS.numero,
  ]) {
    await expect(page.locator(seletor)).toHaveValue("");
  }
  const previa = page.locator("#previa");
  for (const valor of Object.values(VALORES)) {
    await expect(previa).not.toContainText(valor);
  }
}

test("fluxo completo: nenhum dado do recibo sai pela rede, nada vai para outra origem", async ({
  page,
}) => {
  const lerRede = registrarRede(page);
  await page.goto("/");
  const origem = new URL(page.url()).origin;

  await preencherTudo(page);
  await page.locator("#logotipo").setInputFiles(LOGOTIPO);
  const logo = page
    .locator("#previa")
    .getByRole("img", { name: "Logotipo do emitente" });
  await expect(logo).toBeVisible();
  const dataUrl = (await logo.getAttribute("src")) ?? "";
  expect(dataUrl).toMatch(/^data:image\/png;base64,/);
  const texto = await baixarPdf(page);
  expect(texto).toContain(VALORES.pagadorNome);

  // Impressão emulada (o botão "Imprimir" chega com a US8).
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#previa")).toContainText(VALORES.emitenteNome);
  await page.emulateMedia({ media: "screen" });

  // Uma volta pelo foco e pela rolagem, que não podem disparar nada.
  await page.locator(CAMPOS.descricao).focus();
  await page.keyboard.press("Tab");
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  await page.waitForLoadState("networkidle");
  const registros = await lerRede();

  expect(registros.length).toBeGreaterThan(0);
  const proibidas = [
    ...formasProibidas(),
    ...(await formasDoLogotipo(dataUrl)),
  ];
  // Um `data:` URL não é transmitido: o próprio endereço é o conteúdo, no dispositivo.
  const vazamentos = registros
    .filter((r) => !r.url.startsWith("data:"))
    .flatMap((r) =>
      proibidas
        .filter((forma) => r.conteudo.includes(forma))
        .map((forma) => `${r.metodo} ${r.url}: ${forma}`),
    );
  expect(vazamentos).toEqual([]);

  const externas = registros
    .map((r) => r.url)
    .filter((url) => !url.startsWith("blob:") && !url.startsWith("data:"))
    .filter((url) => new URL(url).origin !== origem);
  expect(externas).toEqual([]);
  for (const r of registros) expect(["GET", "HEAD"]).toContain(r.metodo);
});

test("endereço e armazenamento sem dados do recibo; só a preferência de tema é permitida", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await preencherTudo(page);
  await baixarPdf(page);

  const url = new URL(page.url());
  expect(url.search).toBe("");
  expect(url.hash).toBe("");
  expect(url.pathname).toBe("/");

  const guardado = await armazenamento(page, context);
  expect(
    Object.keys(guardado.localStorage).filter((k) => k !== "reciboja-tema"),
  ).toEqual([]);
  expect(guardado.sessionStorage).toEqual({});
  expect(guardado.bancos).toEqual([]);
  expect(guardado.caches).toEqual([]);
  expect(guardado.cookies).toEqual([]);
  expect(guardado.cookieDocumento).toBe("");
  const tema = guardado.localStorage["reciboja-tema"];
  if (tema !== undefined) expect(["claro", "escuro"]).toContain(tema);
});

test("recarregar ou reabrir a página não recupera nada", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await preencherTudo(page);
  await expect(page.locator("#previa")).toContainText(VALORES.emitenteNome);

  await page.reload();
  await formularioVazio(page);

  await preencherTudo(page);
  await page.close();
  const nova = await context.newPage();
  await nova.goto("/");
  await formularioVazio(nova);

  // Voltar pelo histórico também não restaura o formulário (bfcache incluído).
  await preencherTudo(nova);
  await nova.goto("/404-inexistente");
  await nova.goBack();
  await expect(nova.locator(CAMPOS.emitenteNome)).toBeVisible();
  await formularioVazio(nova);
});

test("marcação e scripts aparecem como texto literal na prévia e no PDF (E11)", async ({
  page,
}) => {
  const dialogos: string[] = [];
  page.on("dialog", async (d) => {
    dialogos.push(d.message());
    await d.dismiss();
  });
  await page.goto("/");

  const nome = "<script>alert(1)</script>";
  const descricao = '<img src=x onerror="alert(2)"> & <b>negrito</b>';
  const cidade = "Belém\u0007 do Pará";
  await page.locator(CAMPOS.emitenteNome).fill(nome);
  await page.locator(CAMPOS.pagadorNome).fill("Maria Oliveira");
  await page.locator(CAMPOS.valor).fill("10");
  await page.locator(CAMPOS.formaPagamento).selectOption("pix");
  await page.locator(CAMPOS.descricao).fill(descricao);
  await page.locator(CAMPOS.cidade).fill(cidade);
  await page.locator(CAMPOS.uf).selectOption("PA");
  await page.locator(CAMPOS.cidade).blur();

  const previa = page.locator("#previa");
  await expect(previa).toContainText(nome);
  await expect(previa).toContainText(descricao);
  await expect(previa).toContainText("Belém do Pará");
  await expect(previa.locator("script, img, b")).toHaveCount(0);

  const texto = await baixarPdf(page);
  expect(texto).toContain("Belém do Pará");
  expect(texto).not.toContain("\u0007");
  // O pdfjs separa itens por espaço: compara sem espaços.
  const compacto = texto.replace(/\s+/g, "");
  expect(compacto).toContain(nome.replace(/\s+/g, ""));
  expect(compacto).toContain(descricao.replace(/\s+/g, ""));

  expect(dialogos).toEqual([]);
});
