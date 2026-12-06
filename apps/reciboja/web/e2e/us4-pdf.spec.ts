import { expect, test, type Page, type Request } from "@playwright/test";

import { CAMPOS, preencherObrigatorios } from "./helpers";

// US4 — baixar o recibo em PDF (spec US4, FR-054–FR-056; contracts/ui.md "Ações e
// estados"; data-model.md EstadoGeracao; research §14). Dados fictícios.

const botaoPdf = (page: Page) =>
  page
    .locator("#previa")
    .getByRole("button", { name: /^(Baixar PDF|Gerando PDF…)$/ });
const status = (page: Page) => page.locator("p[role=status]");
const MENSAGEM_FALHA =
  "Não foi possível gerar o PDF. Seus dados continuam aqui.";
/** A mensagem visível junto às ações (a região `role=status` repete o texto). */
const avisoFalha = (page: Page) =>
  page
    .getByText(MENSAGEM_FALHA, { exact: true })
    .and(page.locator(":not([role=status])"));

/** Segura as fontes do PDF até `liberar()`, para observar o estado "gerando". */
async function segurarFontes(page: Page): Promise<() => void> {
  let liberar!: () => void;
  const liberado = new Promise<void>((r) => (liberar = r));
  await page.route("**/fontes/**", async (rota) => {
    await liberado;
    await rota.continue();
  });
  return liberar;
}

function contarDownloads(page: Page): () => number {
  let n = 0;
  page.on("download", () => n++);
  return () => n;
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await preencherObrigatorios(page);
});

test("durante a geração: “Gerando PDF…”, aria-busy e anúncio; depois, “PDF gerado”", async ({
  page,
}) => {
  const liberar = await segurarFontes(page);
  const botao = botaoPdf(page);

  await botao.click();
  await expect(botao).toHaveText("Gerando PDF…");
  await expect(botao).toHaveAttribute("aria-busy", "true");
  await expect(status(page)).toHaveText("Gerando o PDF…");

  const download = page.waitForEvent("download");
  liberar();
  await download;
  await expect(botao).toHaveText("Baixar PDF");
  await expect(botao).toHaveAttribute("aria-busy", "false");
  await expect(status(page)).toHaveText("PDF gerado.");
});

test("cliques repetidos geram um único download", async ({ page }) => {
  const downloads = contarDownloads(page);
  const liberar = await segurarFontes(page);
  const botao = botaoPdf(page);

  await botao.click({ clickCount: 3 });
  await expect(botao).toHaveText("Gerando PDF…");
  await botao.click();
  await botao.click();

  const download = page.waitForEvent("download");
  liberar();
  await download;
  await expect(botao).toHaveText("Baixar PDF");
  // Margem para um download duplicado aparecer, se houvesse.
  await page.waitForTimeout(1000);
  expect(downloads()).toBe(1);
});

test("falha (fonte indisponível): mensagem com “Tentar de novo”, dados intactos; nova tentativa funciona", async ({
  page,
}) => {
  await page.route("**/fontes/**", (rota) => rota.abort("failed"));
  const downloads = contarDownloads(page);

  await botaoPdf(page).click();
  await expect(avisoFalha(page)).toBeVisible();
  await expect(status(page)).toHaveText(MENSAGEM_FALHA);
  const tentar = page.getByRole("button", { name: "Tentar de novo" });
  await expect(tentar).toBeVisible();
  await expect(botaoPdf(page)).toHaveText("Baixar PDF");
  expect(downloads()).toBe(0);

  // Os dados continuam no formulário.
  await expect(page.locator(CAMPOS.emitenteNome)).toHaveValue("João da Silva");
  await expect(page.locator(CAMPOS.valor)).toHaveValue("850");
  await expect(page.locator(CAMPOS.descricao)).toHaveValue(
    "Serviços de manutenção",
  );

  await page.unroute("**/fontes/**");
  const download = page.waitForEvent("download");
  await tentar.click();
  const arquivo = await download;
  // O aviso sumiu; o foco não se perde: fica no botão principal.
  await expect(botaoPdf(page)).toBeFocused();
  expect(arquivo.suggestedFilename()).toMatch(
    /^recibo-\d{4}-\d{2}-\d{2}\.pdf$/,
  );
  await expect(avisoFalha(page)).toHaveCount(0);
  await expect(status(page)).toHaveText("PDF gerado.");
});

test("durante a geração, só as fontes de /fontes/ e o chunk do jsPDF são buscados", async ({
  page,
}) => {
  const origem = new URL(page.url()).origin;
  const pedidos: Request[] = [];
  page.on("request", (r) => pedidos.push(r));

  const download = page.waitForEvent("download");
  await botaoPdf(page).click();
  await download;

  const externos = pedidos
    .map((r) => r.url())
    .filter((url) => !url.startsWith("blob:")) // o próprio arquivo, no dispositivo
    .filter((url) => {
      const u = new URL(url);
      if (u.origin !== origem) return true;
      if (/^\/fontes\/Inter-(Regular|SemiBold)\.ttf$/.test(u.pathname))
        return false;
      return !/^\/_next\/static\/chunks\/[^/]+\.js$/.test(u.pathname);
    });
  expect(externos).toEqual([]);
  for (const r of pedidos) expect(r.method()).toBe("GET");
  expect(
    pedidos.filter((r) => new URL(r.url()).pathname.startsWith("/fontes/")),
  ).toHaveLength(2);
});

test("o chunk do jsPDF é pré-carregado no primeiro foco do botão, sem gerar", async ({
  page,
}) => {
  const scripts: string[] = [];
  page.on("request", (r) => {
    if (r.resourceType() === "script") scripts.push(r.url());
  });
  const fontes: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/fontes/")) fontes.push(r.url());
  });

  await botaoPdf(page).focus();
  await expect.poll(() => scripts.length).toBeGreaterThan(0);
  expect(fontes).toEqual([]);
  await expect(botaoPdf(page)).toHaveText("Baixar PDF");
});
