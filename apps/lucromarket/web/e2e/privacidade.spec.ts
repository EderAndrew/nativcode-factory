import { expect, test, type Page, type Request } from "@playwright/test";

import { areaResultado, campo, preencherLucro } from "./helpers";

// T050 — Privacidade e sinal anônimo de cálculo (FR-057, NFR-006, NFR-007; research §17
// e §22; data-model.md, EstadoPagina.sinalEnviado). Observa todas as requisições do fluxo
// completo (três modos, limpar, copiar, tema): só `/uso/calculo`, uma vez por
// carregamento, sem consulta nem corpo, e nunca com o exemplo. Os valores digitados são
// incomuns, para que qualquer vazamento seja reconhecível.

const ORIGEM = "http://127.0.0.1:4178";
const CHAVE_TEMA = "lucromarket-tema";

const VALORES = {
  precoVenda: "173,47",
  comissao: "13,9",
  tarifaFixa: "6,37",
  custoProduto: "61,83",
} as const;

/** Formas em que os valores poderiam aparecer numa URL ou num corpo de pedido. */
const FORMAS_PROIBIDAS = [
  "173,47",
  "173.47",
  "17347",
  "61,83",
  "61.83",
  "6183",
  "13,9",
  "13.9",
  "6,37",
  "6.37",
  encodeURIComponent("173,47"),
];

/** Arquivos estáticos do build que a página pode pedir à própria origem. */
const ESTATICOS = [
  /^\/_next\/static\//,
  /^\/icon\.svg$/,
  /^\/apple-icon\.png$/,
];

interface Registro {
  readonly url: URL;
  readonly metodo: string;
  readonly tipo: string;
  readonly corpo: string | null;
  readonly cabecalhos: Record<string, string>;
}

function registrarRede(page: Page): Registro[] {
  const registros: Registro[] = [];
  page.on("request", (r: Request) => {
    registros.push({
      url: new URL(r.url()),
      metodo: r.method(),
      tipo: r.resourceType(),
      corpo: r.postData(),
      cabecalhos: r.headers(),
    });
  });
  return registros;
}

const sinais = (registros: readonly Registro[]) =>
  registros.filter((r) => r.url.pathname === "/uso/calculo");

/** Falha com a lista de pedidos fora da regra de privacidade. */
function conferirPedidos(registros: readonly Registro[]) {
  const proibidos = registros.filter((r) => {
    if (r.url.origin !== ORIGEM) return true;
    if (r.corpo !== null || r.metodo !== "GET") return true;
    if (r.url.search !== "" || "cookie" in r.cabecalhos) return true;
    if (ESTATICOS.some((e) => e.test(r.url.pathname))) return false;
    const texto = decodeURIComponent(r.url.href);
    if (FORMAS_PROIBIDAS.some((f) => texto.includes(f))) return true;
    if (r.url.pathname === "/uso/calculo") return false;
    return !(r.tipo === "document" && r.url.pathname === "/");
  });
  expect(proibidos.map((r) => `${r.metodo} ${r.url.href} (${r.tipo})`)).toEqual(
    [],
  );
}

const modo = (page: Page, nome: string) =>
  page.getByRole("radio", { name: nome });

/** Espera curta para um pedido que não deveria sair ter tempo de aparecer. */
const aguardar = (page: Page) => page.waitForTimeout(400);

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});

test("fluxo completo: só o sinal e arquivos do build; sinal uma vez, nunca no exemplo", async ({
  page,
}) => {
  const dialogos: string[] = [];
  page.on("dialog", (d) => {
    dialogos.push(d.message());
    void d.dismiss();
  });
  const registros = registrarRede(page);
  await page.goto("/");
  await page.waitForLoadState("load");

  // O exemplo tem resultado válido nos três modos, mas não envia o sinal.
  for (const nome of [
    "Que preço cobrar",
    "Comparar marketplaces",
    "Quanto eu lucro",
  ]) {
    await modo(page, nome).check();
    await aguardar(page);
  }
  // Copiar o resultado do exemplo e trocar o tema também não enviam.
  await areaResultado(page)
    .getByRole("button", { name: "Copiar resultado" })
    .click();
  await expect(page.locator("#mensagem-copia")).toHaveText("Resultado copiado");
  await page
    .getByRole("banner")
    .getByRole("button", { name: "Tema escuro" })
    .click();
  await aguardar(page);
  expect(sinais(registros)).toHaveLength(0);

  // Limpar deixa tudo vazio, sem resultado: nada sai.
  await page.getByRole("button", { name: "Limpar", exact: true }).click();
  await aguardar(page);
  expect(sinais(registros)).toHaveLength(0);

  // Cálculo próprio: o sinal sai uma vez, sem corpo, consulta, cookie nem referer.
  const sinal = page.waitForRequest((r) => r.url().endsWith("/uso/calculo"));
  await preencherLucro(page, VALORES);
  const pedido = await sinal;
  expect(pedido.method()).toBe("GET");
  expect(pedido.postData()).toBeNull();
  expect(new URL(pedido.url()).search).toBe("");
  const cabecalhos = await pedido.allHeaders();
  expect(cabecalhos.referer).toBeUndefined();
  expect(cabecalhos.cookie).toBeUndefined();
  expect((await pedido.response())?.status()).toBe(204);

  // Os outros modos, copiar, limpar e um segundo cálculo: nenhum sinal novo.
  await modo(page, "Que preço cobrar").check();
  await campo(page, "Margem desejada").fill("23,5");
  await modo(page, "Comparar marketplaces").check();
  await modo(page, "Quanto eu lucro").check();
  await areaResultado(page)
    .getByRole("button", { name: "Copiar resultado" })
    .click();
  await expect(page.locator("#mensagem-copia")).toHaveText("Resultado copiado");
  await page.getByRole("button", { name: "Limpar", exact: true }).click();
  await preencherLucro(page, { precoVenda: "90", custoProduto: "40" });
  await aguardar(page);
  expect(sinais(registros)).toHaveLength(1);

  conferirPedidos(registros);
  expect(dialogos).toEqual([]);

  // Nada no endereço: nem consulta, nem fragmento.
  const endereco = new URL(page.url());
  expect(endereco.pathname).toBe("/");
  expect(endereco.search).toBe("");
  expect(endereco.hash).toBe("");

  // Armazenamento: só a escolha do tema.
  const guardado = await page.evaluate(async () => ({
    local: Object.keys(localStorage).sort(),
    sessao: Object.keys(sessionStorage),
    bancos: (await indexedDB.databases()).map((b) => b.name),
    cookies: document.cookie,
  }));
  expect(guardado).toEqual({
    local: [CHAVE_TEMA],
    sessao: [],
    bancos: [],
    cookies: "",
  });
  expect((await page.context().cookies()).length).toBe(0);
});

test("recarregar permite um novo sinal", async ({ page }) => {
  const registros = registrarRede(page);
  await page.goto("/");
  const primeiro = page.waitForRequest((r) => r.url().endsWith("/uso/calculo"));
  await campo(page, "Outros custos").fill("1,00");
  await primeiro;

  await page.reload();
  await aguardar(page);
  expect(sinais(registros)).toHaveLength(1);
  const segundo = page.waitForRequest((r) => r.url().endsWith("/uso/calculo"));
  await campo(page, "Outros custos").fill("2,00");
  await segundo;
  await aguardar(page);
  expect(sinais(registros)).toHaveLength(2);
  conferirPedidos(registros);
});

test("na comparação, o sinal sai com o primeiro cenário calculado", async ({
  page,
}) => {
  const registros = registrarRede(page);
  await page.goto("/");
  await modo(page, "Comparar marketplaces").check();
  await page.getByRole("button", { name: "Limpar", exact: true }).click();
  await campo(page, "Preço de venda").fill("150");
  await aguardar(page);
  expect(sinais(registros)).toHaveLength(0);
  const sinal = page.waitForRequest((r) => r.url().endsWith("/uso/calculo"));
  await campo(page, "Custo do produto").fill("70");
  await sinal;
  await aguardar(page);
  expect(sinais(registros)).toHaveLength(1);
});

test("sem trocar o tema, o armazenamento fica vazio", async ({ page }) => {
  await page.goto("/");
  await preencherLucro(page, VALORES);
  await expect(areaResultado(page)).toContainText("R$");
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
});

test("falha no sinal não afeta o cálculo nem gera erro", async ({ page }) => {
  const erros: string[] = [];
  page.on("pageerror", (erro) => erros.push(erro.message));
  await page.route("**/uso/calculo", (rota) => rota.abort());
  await page.goto("/");
  await campo(page, "Outros custos").fill("1,00");
  await expect(areaResultado(page).locator(".painel-lucro")).toContainText(
    "R$ 27,83",
  );
  await aguardar(page);
  expect(erros).toEqual([]);
});
