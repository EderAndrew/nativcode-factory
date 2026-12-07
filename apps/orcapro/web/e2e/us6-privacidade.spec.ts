import { readFile } from "node:fs/promises";

import {
  expect,
  test,
  type BrowserContext,
  type Dialog,
  type Page,
  type Request,
} from "@playwright/test";

import { CAMPOS, item, lerPdf } from "./helpers";

// T054 — US6: proteger os meus dados e os do cliente (spec US6, cenários 1–4; FR-059 a
// FR-064; NFR-016, NFR-017; SC-019; research §9). Valores fictícios e incomuns, para que
// qualquer vazamento seja reconhecível. O cenário 1 também passa pelo logotipo (US8), por
// salvar e abrir o arquivo (US7) e pela impressão (US9).

const VALORES = {
  fornecedorNome: "Quixabeira Vandresen Tolstoi",
  fornecedorDocumento: "529.982.247-25",
  fornecedorTelefone: "(11) 98765-4321",
  fornecedorEmail: "quixabeira@exemplo.test",
  fornecedorEndereco: "Rua Xilográfica, 77, Pindamonhangaba",
  clienteNome: "Ermelinda Zurawski Bocaiuva",
  clienteDocumento: "11.444.777/0001-61",
  numero: "QX-7781",
  titulo: "Conserto peculiar do xilofone azulado",
  descricao: "Afinação de xilofone",
  valor: "4.321,87",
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
  for (const palavra of [
    "Quixabeira",
    "Vandresen",
    "Zurawski",
    "Bocaiuva",
    "xilofone",
    "Xilográfica",
    "Pindamonhangaba",
    "QX-7781",
    "432187",
  ]) {
    formas.add(palavra);
    formas.add(palavra.toUpperCase());
  }
  return [...formas];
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
  return () => Promise.all(pendentes);
}

/** Violações de CSP da página (evento `securitypolicyviolation` e console). */
async function registrarCsp(page: Page): Promise<() => Promise<string[]>> {
  const doConsole: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) doConsole.push(m.text());
  });
  await page.addInitScript(() => {
    const w = window as typeof window & { __violacoesCsp?: string[] };
    w.__violacoesCsp = [];
    document.addEventListener("securitypolicyviolation", (e) => {
      w.__violacoesCsp?.push(`${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  return async () => [
    ...doConsole,
    ...(await page.evaluate(
      () =>
        (window as typeof window & { __violacoesCsp?: string[] })
          .__violacoesCsp ?? [],
    )),
  ];
}

async function preencherTudo(page: Page): Promise<void> {
  // Um clique antes de digitar: o aviso de saída do Chromium exige um gesto da pessoa.
  await page.locator(CAMPOS.fornecedorNome).click();
  await page.locator(CAMPOS.fornecedorNome).fill(VALORES.fornecedorNome);
  await page
    .locator(CAMPOS.fornecedorDocumento)
    .fill(VALORES.fornecedorDocumento);
  await page
    .locator(CAMPOS.fornecedorTelefone)
    .fill(VALORES.fornecedorTelefone);
  await page.locator(CAMPOS.fornecedorEmail).fill(VALORES.fornecedorEmail);
  await page
    .locator(CAMPOS.fornecedorEndereco)
    .fill(VALORES.fornecedorEndereco);
  await page.locator(CAMPOS.clienteNome).fill(VALORES.clienteNome);
  await page.locator(CAMPOS.clienteDocumento).fill(VALORES.clienteDocumento);
  await page.locator(CAMPOS.numero).fill(VALORES.numero);
  await page.locator(CAMPOS.titulo).fill(VALORES.titulo);
  const primeiro = item(page, 1);
  await primeiro
    .getByLabel("Descrição", { exact: true })
    .fill(VALORES.descricao);
  await primeiro
    .getByLabel("Valor unitário", { exact: true })
    .fill(VALORES.valor);
  await page.locator(CAMPOS.titulo).blur();
}

async function baixarPdf(page: Page): Promise<string> {
  const download = page.waitForEvent("download");
  await page
    .locator("#previa")
    .getByRole("button", { name: "Baixar PDF" })
    .click();
  const arquivo = await download;
  return (await lerPdf(new Uint8Array(await readFile(await arquivo.path()))))
    .texto;
}

/** Tudo o que o navegador guarda para a origem: armazenamento, IndexedDB, caches. */
async function armazenamento(page: Page, contexto: BrowserContext) {
  const local = await page.evaluate(async () => {
    const pares = (s: Storage) =>
      Object.fromEntries(
        Array.from({ length: s.length }, (_, i) => {
          const chave = s.key(i) ?? "";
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
    CAMPOS.fornecedorNome,
    CAMPOS.fornecedorDocumento,
    CAMPOS.fornecedorEmail,
    CAMPOS.clienteNome,
    CAMPOS.numero,
    CAMPOS.titulo,
  ]) {
    await expect(page.locator(seletor)).toHaveValue("");
  }
  const previa = page.locator("#previa");
  await expect(previa.locator(".folha").first()).toBeVisible();
  for (const valor of [
    VALORES.fornecedorNome,
    VALORES.clienteNome,
    VALORES.titulo,
  ]) {
    await expect(previa).not.toContainText(valor);
  }
}

/** Avisos de saída (`beforeunload`) mostrados pela página. */
function registrarAvisos(page: Page, aceitar: boolean): Dialog[] {
  const avisos: Dialog[] = [];
  page.on("dialog", async (d) => {
    if (d.type() !== "beforeunload") return;
    avisos.push(d);
    if (aceitar) await d.accept();
    else await d.dismiss();
  });
  return avisos;
}

/**
 * Depois de a rede parar: nenhuma requisição leva um dado do orçamento (URL, cabeçalhos
 * ou corpo), nenhuma vai para outra origem, só `GET`/`HEAD`, e nenhuma violação de CSP.
 */
async function conferirRede(
  page: Page,
  lerRede: () => Promise<Registro[]>,
  lerCsp: () => Promise<string[]>,
): Promise<void> {
  const origem = new URL(page.url()).origin;
  await page.waitForLoadState("networkidle");
  const registros = await lerRede();

  expect(registros.length).toBeGreaterThan(0);
  const proibidas = formasProibidas();
  // Um `data:`/`blob:` URL não é transmitido: o endereço é o conteúdo, no dispositivo.
  const vazamentos = registros
    .filter((r) => !r.url.startsWith("data:") && !r.url.startsWith("blob:"))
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
  expect(await lerCsp()).toEqual([]);
}

test("cenário 1: no fluxo completo, nenhum dado sai pela rede e nada vai para outra origem", async ({
  page,
}) => {
  const lerRede = registrarRede(page);
  const lerCsp = await registrarCsp(page);
  await page.goto("/");

  await preencherTudo(page);
  await expect(page.locator("#previa")).toContainText(VALORES.clienteNome);
  const texto = await baixarPdf(page);
  expect(texto).toContain(VALORES.clienteNome);

  // Uma volta pelo foco e pela rolagem, que não podem disparar nada.
  await page.locator(CAMPOS.clienteNome).focus();
  await page.keyboard.press("Tab");
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  await conferirRede(page, lerRede, lerCsp);
});

test("cenário 1: logotipo, salvar e abrir arquivo e impressão sem dados na rede (US7–US9)", async ({
  page,
}) => {
  registrarAvisos(page, true);
  const lerRede = registrarRede(page);
  const lerCsp = await registrarCsp(page);
  // A impressão do navegador trocada por um contador (o diálogo nativo travaria o teste).
  await page.addInitScript(() => {
    const w = window as typeof window & { __vezesImpresso?: number };
    w.__vezesImpresso = 0;
    window.print = () => {
      w.__vezesImpresso = (w.__vezesImpresso ?? 0) + 1;
    };
  });
  await page.goto("/");
  await preencherTudo(page);

  // Logotipo (US8): gerado e redesenhado no dispositivo.
  await page.locator("summary", { hasText: "Personalização" }).click();
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 80;
    const g = c.getContext("2d");
    if (g) {
      g.fillStyle = "#0f766e";
      g.fillRect(0, 0, 160, 80);
    }
    return c.toDataURL("image/png").split(",")[1] ?? "";
  });
  const escolhaLogo = page.waitForEvent("filechooser");
  await page
    .getByRole("button", { name: "Enviar logotipo", exact: true })
    .click();
  await (
    await escolhaLogo
  ).setFiles({
    name: "logo.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await expect(page.getByAltText("Logotipo carregado")).toBeVisible();

  // Salvar (US7): o arquivo é gerado no dispositivo e baixado.
  const baixou = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Salvar orçamento", exact: true })
    .click();
  const salvo = await readFile(await (await baixou).path());
  expect(salvo.toString("utf8")).toContain(VALORES.clienteNome);

  // Abrir (US7) depois de recarregar: lido no dispositivo.
  await page.reload();
  await formularioVazio(page);
  const escolhaArquivo = page.waitForEvent("filechooser");
  await page
    .getByRole("button", { name: "Abrir orçamento", exact: true })
    .click();
  await (
    await escolhaArquivo
  ).setFiles({
    name: "orcamento.json",
    mimeType: "application/json",
    buffer: salvo,
  });
  await expect(page.locator(CAMPOS.clienteNome)).toHaveValue(
    VALORES.clienteNome,
  );

  // Imprimir (US9): as folhas são montadas na página e impressas pelo navegador.
  await page
    .locator("#previa")
    .getByRole("button", { name: "Imprimir orçamento" })
    .click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as typeof window & { __vezesImpresso?: number })
            .__vezesImpresso,
      ),
    )
    .toBe(1);
  await expect(page.locator(".impressao")).toContainText(VALORES.clienteNome);
  await expect(
    page.locator(".impressao").getByAltText("Logotipo do fornecedor"),
  ).toHaveCount(1);

  await conferirRede(page, lerRede, lerCsp);
});

test("cenário 2: endereço e armazenamento sem dados; só a preferência de tema é permitida", async ({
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
    Object.keys(guardado.localStorage).filter((k) => k !== "orcapro-tema"),
  ).toEqual([]);
  expect(guardado.sessionStorage).toEqual({});
  expect(guardado.bancos).toEqual([]);
  expect(guardado.caches).toEqual([]);
  expect(guardado.cookies).toEqual([]);
  expect(guardado.cookieDocumento).toBe("");
  const tema = guardado.localStorage["orcapro-tema"];
  if (tema !== undefined) expect(["claro", "escuro"]).toContain(tema);
});

test("cenário 2: recarregar, reabrir ou voltar pelo histórico não recupera nada", async ({
  page,
  context,
}) => {
  registrarAvisos(page, true);
  await page.goto("/");
  await preencherTudo(page);
  await expect(page.locator("#previa")).toContainText(VALORES.clienteNome);

  await page.reload();
  await formularioVazio(page);

  await preencherTudo(page);
  await page.close();
  const nova = await context.newPage();
  registrarAvisos(nova, true);
  await nova.goto("/");
  await formularioVazio(nova);

  // Voltar pelo histórico também não restaura o formulário.
  await preencherTudo(nova);
  await nova.goto("/404-inexistente");
  await nova.goBack();
  await expect(nova.locator(CAMPOS.fornecedorNome)).toBeVisible();
  await formularioVazio(nova);
});

test.describe("cenário 3: aviso nativo ao sair com alterações não salvas (FR-060 a FR-062)", () => {
  test("sem alterações: recarregar e fechar não avisam", async ({ page }) => {
    const avisos = registrarAvisos(page, true);
    await page.goto("/");
    // Um gesto sem mudar dados (clicar num campo) não conta como alteração.
    await page.locator(CAMPOS.fornecedorNome).click();
    await page.reload();
    await page.locator(CAMPOS.fornecedorNome).click();
    await page.close({ runBeforeUnload: true });
    await expect.poll(() => page.isClosed()).toBe(true);
    expect(avisos).toHaveLength(0);
  });

  test("com alterações: fechar e recarregar avisam; cancelar mantém os dados", async ({
    page,
  }) => {
    const avisos = registrarAvisos(page, false);
    await page.goto("/");
    await page.locator(CAMPOS.clienteNome).click();
    await page.locator(CAMPOS.clienteNome).fill(VALORES.clienteNome);

    // Fechar: o aviso aparece; cancelado, a página e os dados ficam.
    await page.close({ runBeforeUnload: true });
    await expect.poll(() => avisos.length).toBe(1);
    expect(page.isClosed()).toBe(false);
    await expect(page.locator(CAMPOS.clienteNome)).toHaveValue(
      VALORES.clienteNome,
    );

    // Recarregar: o aviso aparece de novo; aceito, a página volta vazia.
    page.removeAllListeners("dialog");
    const aceitos = registrarAvisos(page, true);
    await page.reload();
    expect(aceitos).toHaveLength(1);
    await expect(page.locator(CAMPOS.clienteNome)).toHaveValue("");
  });

  test("desfazer a alteração (voltar ao estado salvo) tira o aviso", async ({
    page,
  }) => {
    const avisos = registrarAvisos(page, true);
    await page.goto("/");
    const campo = page.locator(CAMPOS.clienteNome);
    await campo.click();
    await campo.fill("Mário Araújo");
    await campo.fill("");
    await page.reload();
    expect(avisos).toHaveLength(0);
  });

  test("baixar o PDF não conta como salvar: o aviso continua (FR-061)", async ({
    page,
  }) => {
    const avisos = registrarAvisos(page, true);
    await page.goto("/");
    await preencherTudo(page);
    await baixarPdf(page);
    await page.reload();
    expect(avisos).toHaveLength(1);
  });

  test("depois de salvar o arquivo, sair não avisa (US7, T056)", async ({
    page,
  }) => {
    const avisos = registrarAvisos(page, true);
    await page.goto("/");
    await preencherTudo(page);
    const download = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Salvar orçamento", exact: true })
      .click();
    await download;
    await page.reload();
    expect(avisos).toHaveLength(0);
  });
});

test("cenário 4: a mensagem de processamento local avisa da perda ao fechar sem salvar (FR-064)", async ({
  page,
}) => {
  await page.goto("/");
  const previa = page.locator("#previa");
  await expect(previa).toContainText(
    "Os dados do orçamento são processados neste dispositivo e não são enviados a nenhum servidor.",
  );
  await expect(previa).toContainText(
    "Nada fica guardado no navegador: fechar ou recarregar a página sem salvar o arquivo do orçamento apaga os dados.",
  );
});

test("marcação e scripts aparecem como texto literal na prévia e no PDF", async ({
  page,
}) => {
  const lerCsp = await registrarCsp(page);
  const dialogos: string[] = [];
  page.on("dialog", async (d) => {
    if (d.type() === "beforeunload") return d.accept();
    dialogos.push(d.message());
    await d.dismiss();
  });
  await page.goto("/");

  const nome = "<script>alert(1)</script>";
  const descricao = '<img src=x onerror="alert(2)"> & <b>negrito</b>';
  await page.locator(CAMPOS.fornecedorNome).fill(nome);
  await page.locator(CAMPOS.clienteNome).fill("Mário Araújo");
  const primeiro = item(page, 1);
  await primeiro.getByLabel("Descrição", { exact: true }).fill(descricao);
  await primeiro.getByLabel("Valor unitário", { exact: true }).fill("10,00");
  await page.locator(CAMPOS.clienteNome).blur();

  const folha = page.locator("#previa-folha");
  await expect(folha).toContainText(nome);
  await expect(folha).toContainText("<img src=x");
  await expect(folha.locator("script, img, b")).toHaveCount(0);

  const texto = await baixarPdf(page);
  const compacto = texto.replace(/\s+/g, "");
  expect(compacto).toContain(nome.replace(/\s+/g, ""));
  expect(compacto).toContain("<imgsrc=x");

  expect(dialogos).toEqual([]);
  expect(await lerCsp()).toEqual([]);
});
