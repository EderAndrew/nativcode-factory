import { expect, test, type Page, type Request } from "@playwright/test";

// T048 — Privacidade e sinal anônimo de cálculo (SC-007, SC-011; FR-025; research §17 e
// §22; ADR 0011). Observa todas as requisições do fluxo completo: exemplo, sair do
// exemplo, cálculo próprio, lembrar, copiar, nova impressão e segundo cálculo. Os
// valores são incomuns, para que qualquer vazamento seja reconhecível.

const ORIGEM = "http://127.0.0.1:4177";

const VALORES = {
  precoRolo: "137,77",
  pesoRolo: "1913",
  consumo: "71,3",
  horas: "4",
  minutos: "37",
  potencia: "173",
  tarifa: "0,97",
  margem: "29",
} as const;

/** Formas em que os valores poderiam aparecer numa URL ou num corpo de pedido. */
const FORMAS_PROIBIDAS = [
  "137,77",
  "137.77",
  "13777",
  "1913",
  "71,3",
  "71.3",
  "713",
  "0,97",
  "0.97",
  encodeURIComponent("137,77"),
  encodeURIComponent("71,3"),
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
    // Arquivos do build têm nomes fixos (os hashes podem conter dígitos quaisquer).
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

async function preencher(page: Page, valores: Record<string, string>) {
  for (const [id, texto] of Object.entries(valores))
    await page.locator(`#${id}`).fill(texto);
}

const custoTotal = (page: Page) =>
  page
    .getByRole("region", { name: "Seu resultado" })
    .getByText("Custo total de produção", { exact: true })
    .locator("..");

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
  // O carregamento não envia o sinal.
  await aguardar(page);
  expect(sinais(registros)).toHaveLength(0);

  // Exemplo: custo positivo na tela, nenhum pedido.
  const antesDoExemplo = registros.length;
  await page.getByRole("button", { name: "Ver um exemplo" }).click();
  await expect(page.getByRole("note")).toBeVisible();
  await expect(custoTotal(page)).toContainText("R$");
  await aguardar(page);
  expect(registros.slice(antesDoExemplo)).toEqual([]);
  await page.getByRole("button", { name: "Sair do exemplo" }).click();
  await aguardar(page);
  expect(registros.slice(antesDoExemplo)).toEqual([]);

  // Cálculo próprio: o sinal sai uma vez, sem corpo, consulta, cookie nem referer.
  const sinal = page.waitForRequest((r) => r.url().endsWith("/uso/calculo"));
  await preencher(page, VALORES);
  const pedido = await sinal;
  expect(pedido.method()).toBe("GET");
  expect(pedido.postData()).toBeNull();
  expect(new URL(pedido.url()).search).toBe("");
  const cabecalhos = await pedido.allHeaders();
  expect(cabecalhos.referer).toBeUndefined();
  expect(cabecalhos.cookie).toBeUndefined();
  expect((await pedido.response())?.status()).toBe(204);

  // Lembrar, tema, copiar, nova impressão e segundo cálculo: nenhum sinal novo.
  await page.getByRole("checkbox", { name: /Lembrar configurações/ }).check();
  await page
    .locator("header")
    .getByRole("button", { name: "Tema escuro" })
    .click();
  await page
    .getByRole("region", { name: "Seu resultado" })
    .getByRole("button", { name: "Copiar resultado" })
    .click();
  await expect(page.locator("#mensagem-copia")).toHaveText("Resultado copiado");
  await page.getByRole("button", { name: "Nova impressão" }).click();
  await preencher(page, { consumo: "52", horas: "2", margem: "40" });
  await expect(custoTotal(page)).toContainText("R$");
  await aguardar(page);
  expect(sinais(registros)).toHaveLength(1);

  conferirPedidos(registros);
  expect(dialogos).toEqual([]);

  // Armazenamento: só o tema e as configurações (com a opção marcada).
  const guardado = await page.evaluate(async () => ({
    local: Object.keys(localStorage).sort(),
    sessao: Object.keys(sessionStorage),
    bancos: (await indexedDB.databases()).map((b) => b.name),
    cookies: document.cookie,
  }));
  expect(guardado).toEqual({
    local: ["printcost-configuracoes", "printcost-tema"],
    sessao: [],
    bancos: [],
    cookies: "",
  });
  expect((await page.context().cookies()).length).toBe(0);
});

test("recarregar permite um novo sinal; o exemplo nunca envia", async ({
  page,
}) => {
  const registros = registrarRede(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Ver um exemplo" }).click();
  await expect(custoTotal(page)).toContainText("R$");
  // Editar um valor com o exemplo ativo continua sem sinal.
  await page.locator("#consumo").fill("90");
  await aguardar(page);
  expect(sinais(registros)).toHaveLength(0);

  await page.reload();
  const sinal = page.waitForRequest((r) => r.url().endsWith("/uso/calculo"));
  await preencher(page, VALORES);
  await sinal;
  await aguardar(page);
  expect(sinais(registros)).toHaveLength(1);
  conferirPedidos(registros);
});

test("sem lembrar, o armazenamento fica vazio", async ({ page }) => {
  await page.goto("/");
  await preencher(page, VALORES);
  await expect(custoTotal(page)).toContainText("R$");
  const chaves = await page.evaluate(() => Object.keys(localStorage));
  expect(chaves).toEqual([]);
});

test("texto com <script> digitado não vira HTML", async ({ page }) => {
  const dialogos: string[] = [];
  page.on("dialog", (d) => {
    dialogos.push(d.message());
    void d.dismiss();
  });
  await page.goto("/");
  const scripts = await page.locator("script").count();
  const ataque = '<script>alert("x")</script><img src=x onerror=alert(1)>';
  for (const id of ["consumo", "precoRolo", "margem"]) {
    await page.locator(`#${id}`).fill(ataque);
    await page.locator(`#${id}`).blur();
  }
  await page.waitForTimeout(700);
  expect(await page.locator("script").count()).toBe(scripts);
  expect(await page.locator("img[src='x']").count()).toBe(0);
  expect(dialogos).toEqual([]);
  // O texto fica só no valor do campo, como texto.
  await expect(page.locator("#consumo")).toHaveValue(ataque);
});
