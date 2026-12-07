import { expect, test, type Page } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// T070 — páginas legais, 404 e metadados (FR-057, FR-058, FR-065; contracts/ui.md,
// "Estrutura e marcos" e "Páginas legais, 404 e metadados"; contracts/publicacao.md;
// research §27).

const URL_PUBLICA = "https://orcapro.nativcode.com.br";
const TITULO =
  "OrçaPro — Orçamentos profissionais em PDF, grátis e sem cadastro";
const DESCRICAO =
  "Crie, personalize e compartilhe seus orçamentos gratuitamente, sem cadastro.";

const PAGINAS = [
  {
    rota: "/",
    titulo: TITULO,
    h1: "Orçamentos profissionais, sem complicação.",
  },
  {
    rota: "/privacidade/",
    titulo: "Política de Privacidade — OrçaPro",
    h1: "Política de Privacidade",
  },
  {
    rota: "/termos/",
    titulo: "Termos de uso — OrçaPro",
    // Texto que o smoke test procura (contracts/publicacao.md).
    h1: "Termos de uso",
  },
] as const;

const NAO_EXISTE = "/nao-existe-orcapro-teste/";
const BOTAO_TEMA = /^Usar tema (escuro|claro)$/;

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

/** Cabeçalho e rodapé comuns a todas as páginas (contracts/ui.md; FR-057). */
async function conferirCabecalhoERodape(page: Page): Promise<void> {
  const cabecalho = page.locator("header");
  await expect(
    cabecalho.getByRole("link", { name: "OrçaPro", exact: true }),
  ).toHaveAttribute("href", "/");
  await expect(cabecalho).toContainText("Uma criação NativCode");
  await expect(
    cabecalho.getByRole("button", { name: BOTAO_TEMA }),
  ).toBeVisible();

  const rodape = page.locator("footer");
  await expect(rodape).toContainText("OrçaPro");
  await expect(
    rodape.getByRole("link", { name: "Desenvolvido por NativCode" }),
  ).toHaveAttribute("href", "https://nativcode.com.br");
  await expect(
    rodape.getByRole("link", { name: "Política de Privacidade" }),
  ).toHaveAttribute("href", "/privacidade/");
  await expect(
    rodape.getByRole("link", { name: "Termos de Uso" }),
  ).toHaveAttribute("href", "/termos/");
}

for (const pagina of PAGINAS) {
  test.describe(`página ${pagina.rota}`, () => {
    test("cabeçalho, rodapé, título e metadados", async ({ page }) => {
      const resposta = await page.goto(pagina.rota);
      expect(resposta?.status()).toBe(200);
      await expect(page).toHaveTitle(pagina.titulo);
      await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
      await expect(
        page.getByRole("heading", { level: 1, name: pagina.h1, exact: true }),
      ).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await conferirCabecalhoERodape(page);

      // Canônica, Open Graph e ícones.
      const canonica = `${URL_PUBLICA}${pagina.rota}`;
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        canonica,
      );
      expect(await meta(page, 'meta[property="og:url"]')).toBe(canonica);
      expect(await meta(page, 'meta[property="og:type"]')).toBe("website");
      expect(await meta(page, 'meta[property="og:locale"]')).toBe("pt_BR");
      expect(await meta(page, 'meta[property="og:site_name"]')).toBe("OrçaPro");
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
      expect(await meta(page, 'meta[name="twitter:card"]')).toBe(
        "summary_large_image",
      );
      await expect(
        page.locator('link[rel="icon"][type="image/svg+xml"]'),
      ).toHaveCount(1);
      await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
    });

    test("CSP sem violações, inclusive ao trocar o tema", async ({ page }) => {
      const violacoes = await vigiarCsp(page);
      await page.goto(pagina.rota);
      await page.waitForLoadState("networkidle");
      await page
        .locator("header")
        .getByRole("button", { name: BOTAO_TEMA })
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

test("página inicial: descrição e JSON-LD WebApplication", async ({ page }) => {
  await page.goto("/");
  expect(await meta(page, 'meta[name="description"]')).toBe(DESCRICAO);

  const blocos = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  expect(blocos).toHaveLength(1);
  const dados = JSON.parse(blocos[0]!) as Record<string, unknown>;
  expect(dados).toMatchObject({
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "OrçaPro",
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

test("Política de Privacidade: funcionamento real e FR-065", async ({
  page,
}) => {
  await page.goto("/privacidade/");
  const texto = page.getByRole("article");
  // FR-065: nada do orçamento no navegador, só o tema; perda ao fechar sem salvar.
  await expect(texto).toContainText(
    "Nenhum dado do orçamento fica guardado no navegador",
  );
  await expect(texto).toContainText("orcapro-tema");
  await expect(texto).toContainText(
    "fechar ou recarregar a página sem salvar o arquivo",
  );
  // O arquivo salvo fica com a pessoa e contém dados do cliente.
  await expect(texto).toContainText("dados do seu cliente");
  await expect(texto).toContainText("endereço IP");
  await page.getByRole("link", { name: "Voltar para o gerador" }).click();
  await expect(page).toHaveURL("/");
});

test("Termos de uso: não é contrato nem documento fiscal", async ({ page }) => {
  await page.goto("/termos/");
  const texto = page.getByRole("article");
  await expect(texto).toContainText("gratuito");
  await expect(texto).toContainText("não é um contrato");
  await expect(texto).toContainText("documento fiscal");
  await expect(
    texto.getByRole("link", { name: "Política de Privacidade" }),
  ).toHaveAttribute("href", "/privacidade/");
  await expect(
    page.getByRole("link", { name: "Voltar para o gerador" }),
  ).toHaveAttribute("href", "/");
});

test("404 do OrçaPro, fora do índice, com volta ao gerador", async ({
  page,
}) => {
  const violacoes = await vigiarCsp(page);
  const resposta = await page.goto(NAO_EXISTE);
  expect(resposta?.status()).toBe(404);
  await expect(page).toHaveTitle("Página não encontrada — OrçaPro");
  await expect(
    page.getByRole("heading", { level: 1, name: "Página não encontrada" }),
  ).toBeVisible();
  expect(await meta(page, 'meta[name="robots"]')).toContain("noindex");
  await expect(
    page.getByRole("link", { name: "Voltar para o gerador" }),
  ).toHaveAttribute("href", "/");
  await conferirCabecalhoERodape(page);
  await verificarAcessibilidade(page);
  expect(await violacoes()).toEqual([]);
});

test("nenhum link interno aponta para página inexistente", async ({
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
      // Âncora na mesma página: o alvo existe.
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
