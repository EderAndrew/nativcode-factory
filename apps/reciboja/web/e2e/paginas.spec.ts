import { expect, test, type Page } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// Institucional, textos legais e SEO (FR-075–FR-080, FR-090; contracts/ui.md "Estrutura
// e textos", "Páginas legais" e "SEO"; research §19).

const URL_PUBLICA = "https://reciboja.nativcode.com.br";
const TITULO = "ReciboJá — Gerador de recibo de pagamento grátis em PDF";
const DESCRICAO =
  "Crie recibos de pagamento profissionais em PDF, grátis e sem cadastro. Ideal para autônomos e MEI. Os dados ficam só no seu dispositivo.";

const PAGINAS = [
  { rota: "/", titulo: TITULO, h1: "Seu recibo pronto em segundos." },
  {
    rota: "/privacidade/",
    titulo: "Política de Privacidade — ReciboJá",
    h1: "Política de Privacidade",
  },
  {
    rota: "/termos/",
    titulo: "Termos de Uso — ReciboJá",
    h1: "Termos de Uso",
  },
] as const;

const NAO_EXISTE = "/nao-existe-reciboja-teste/";

/** Registra violações de CSP pelo evento e pelas mensagens do console. */
async function vigiarCsp(page: Page): Promise<() => Promise<string[]>> {
  const doConsole: string[] = [];
  page.on("console", (mensagem) => {
    if (/Content Security Policy/i.test(mensagem.text()))
      doConsole.push(mensagem.text());
  });
  await page.addInitScript(() => {
    const registro: string[] = [];
    (window as unknown as { __violacoesCsp: string[] }).__violacoesCsp =
      registro;
    document.addEventListener("securitypolicyviolation", (evento) => {
      registro.push(`${evento.effectiveDirective} ${evento.blockedURI}`);
    });
  });
  return async () => {
    const doEvento = await page.evaluate(
      () =>
        (window as unknown as { __violacoesCsp?: string[] }).__violacoesCsp ??
        [],
    );
    return [...doEvento, ...doConsole];
  };
}

const meta = (page: Page, seletor: string) =>
  page.locator(seletor).getAttribute("content");

/** Largura e altura de um PNG, lidas do cabeçalho IHDR. */
function dimensoesPng(bytes: Buffer): { largura: number; altura: number } {
  expect(bytes.subarray(1, 4).toString("ascii")).toBe("PNG");
  return { largura: bytes.readUInt32BE(16), altura: bytes.readUInt32BE(20) };
}

for (const pagina of PAGINAS) {
  test.describe(`página ${pagina.rota}`, () => {
    test("cabeçalho, rodapé, título e metadados", async ({ page }) => {
      const resposta = await page.goto(pagina.rota);
      expect(resposta?.status()).toBe(200);
      await expect(page).toHaveTitle(pagina.titulo);
      await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
      await expect(
        page.getByRole("heading", { level: 1, name: pagina.h1 }),
      ).toBeVisible();

      // Mesmo cabeçalho em todas as páginas: marca (link para "/"), selo e tema.
      const cabecalho = page.locator("header");
      await expect(
        cabecalho.getByRole("link", { name: "ReciboJá" }),
      ).toHaveAttribute("href", "/");
      await expect(cabecalho).toContainText("Gratuito e sem cadastro");
      await expect(
        cabecalho.getByRole("button", { name: /^Usar tema (escuro|claro)$/ }),
      ).toBeVisible();

      // Rodapé (FR-075, FR-076).
      const rodape = page.locator("footer");
      await expect(rodape).toContainText("ReciboJá");
      await expect(rodape).toContainText(
        "Gerador gratuito de recibos de pagamento",
      );
      await expect(rodape).toContainText("Desenvolvido por NativCode");
      await expect(
        rodape.getByRole("link", { name: "NativCode" }),
      ).toHaveAttribute("href", "https://nativcode.com.br");
      await expect(
        rodape.getByRole("link", { name: "Privacidade" }),
      ).toHaveAttribute("href", "/privacidade/");
      await expect(
        rodape.getByRole("link", { name: "Termos de uso" }),
      ).toHaveAttribute("href", "/termos/");

      // SEO (FR-090): canônica, Open Graph e ícones.
      const canonica = `${URL_PUBLICA}${pagina.rota}`;
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        canonica,
      );
      expect(await meta(page, 'meta[property="og:url"]')).toBe(canonica);
      expect(await meta(page, 'meta[property="og:type"]')).toBe("website");
      expect(await meta(page, 'meta[property="og:locale"]')).toBe("pt_BR");
      expect(await meta(page, 'meta[property="og:site_name"]')).toBe(
        "ReciboJá",
      );
      expect(await meta(page, 'meta[property="og:title"]')).toBe(pagina.titulo);
      expect(await meta(page, 'meta[name="description"]')).toBeTruthy();
      expect(await meta(page, 'meta[property="og:description"]')).toBe(
        await meta(page, 'meta[name="description"]'),
      );
      expect(await meta(page, 'meta[property="og:image"]')).toMatch(
        new RegExp(`^${URL_PUBLICA}/opengraph-image\\.png`),
      );
      expect(await meta(page, 'meta[property="og:image:width"]')).toBe("1200");
      expect(await meta(page, 'meta[property="og:image:height"]')).toBe("630");
      expect(await meta(page, 'meta[property="og:image:alt"]')).toBeTruthy();
      await expect(
        page.locator('link[rel="icon"][type="image/svg+xml"]'),
      ).toHaveCount(1);
      await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
    });

    test("CSP sem violações, inclusive ao trocar o tema", async ({ page }) => {
      const violacoes = await vigiarCsp(page);
      await page.goto(pagina.rota);
      await page
        .locator("header")
        .getByRole("button", { name: /^Usar tema (escuro|claro)$/ })
        .click();
      expect(await violacoes()).toEqual([]);
    });

    test("acessibilidade nos dois temas (axe)", async ({ page }) => {
      for (const tema of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme: tema });
        await page.goto(pagina.rota);
        await verificarAcessibilidade(page);
      }
    });
  });
}

test("página inicial: descrição, aviso de nota fiscal e JSON-LD WebApplication", async ({
  page,
}) => {
  await page.goto("/");
  expect(await meta(page, 'meta[name="description"]')).toBe(DESCRICAO);
  // FR-079: junto às ações de baixar e imprimir.
  await expect(page.locator("#previa")).toContainText(
    "Este recibo não substitui a nota fiscal quando a emissão dela for exigida por lei.",
  );

  const blocos = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  expect(blocos).toHaveLength(1);
  const dados = JSON.parse(blocos[0]!) as Record<string, unknown>;
  expect(dados).toMatchObject({
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "ReciboJá",
    url: `${URL_PUBLICA}/`,
    description: DESCRICAO,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Qualquer navegador",
    inLanguage: "pt-BR",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: 0, priceCurrency: "BRL" },
    creator: {
      "@type": "Organization",
      name: "NativCode",
      url: "https://nativcode.com.br",
    },
  });
});

test("páginas legais: conteúdo em <article>, aviso de nota fiscal e volta ao gerador", async ({
  page,
}) => {
  await page.goto("/privacidade/");
  const privacidade = page.getByRole("article");
  await expect(privacidade).toContainText("reciboja-tema");
  await expect(privacidade).toContainText("endereço IP");
  await page.getByRole("link", { name: "Voltar para o gerador" }).click();
  await expect(page).toHaveURL("/");

  await page.goto("/termos/");
  const termos = page.getByRole("article");
  await expect(termos).toContainText("nota fiscal");
  await expect(termos).toContainText("gratuito");
  await expect(
    page.getByRole("link", { name: "Voltar para o gerador" }),
  ).toHaveAttribute("href", "/");
});

test("404 do app, fora do índice, com volta ao gerador", async ({ page }) => {
  const violacoes = await vigiarCsp(page);
  const resposta = await page.goto(NAO_EXISTE);
  expect(resposta?.status()).toBe(404);
  await expect(page).toHaveTitle("Página não encontrada — ReciboJá");
  await expect(
    page.getByRole("heading", { level: 1, name: "Página não encontrada" }),
  ).toBeVisible();
  expect(await meta(page, 'meta[name="robots"]')).toContain("noindex");
  await expect(
    page.getByRole("link", { name: "Voltar para o gerador" }),
  ).toHaveAttribute("href", "/");
  await expect(page.locator("footer")).toContainText(
    "Desenvolvido por NativCode",
  );
  await verificarAcessibilidade(page);
  expect(await violacoes()).toEqual([]);
});

test("nenhum link interno aponta para página inexistente (FR-080)", async ({
  page,
  request,
}) => {
  const internos = new Set<string>();
  for (const rota of [...PAGINAS.map((p) => p.rota), NAO_EXISTE]) {
    await page.goto(rota);
    const hrefs = await page
      .locator("a[href]")
      .evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
    for (const href of hrefs) {
      if (href.startsWith("/")) internos.add(href);
      // Âncora na mesma página (atalho para a prévia, US5): o alvo existe.
      else if (href.startsWith("#"))
        await expect(page.locator(href), `${rota} ${href}`).toHaveCount(1);
      else expect(href).toBe("https://nativcode.com.br");
    }
  }
  expect([...internos].sort()).toEqual(["/", "/privacidade/", "/termos/"]);
  for (const href of internos) {
    expect((await request.get(href)).status(), href).toBe(200);
  }
});

test("robots.txt, sitemap.xml e imagens de compartilhamento", async ({
  request,
}) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/User-Agent: \*/i);
  expect(robots).toContain("Allow: /");
  expect(robots).toContain(`Sitemap: ${URL_PUBLICA}/sitemap.xml`);

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const locs = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => m[1],
  );
  expect(locs.sort()).toEqual(
    ["/", "/privacidade/", "/termos/"].map((r) => `${URL_PUBLICA}${r}`).sort(),
  );

  const og = await request.get("/opengraph-image.png");
  expect(og.status()).toBe(200);
  expect(dimensoesPng(await og.body())).toEqual({ largura: 1200, altura: 630 });
  const apple = await request.get("/apple-icon.png");
  expect(dimensoesPng(await apple.body())).toEqual({
    largura: 180,
    altura: 180,
  });
  const icone = await request.get("/icon.svg");
  expect(icone.status()).toBe(200);
  expect(await icone.text()).toContain("<svg");
});
