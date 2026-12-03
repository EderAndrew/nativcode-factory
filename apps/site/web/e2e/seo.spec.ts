import { expect, test, type Page } from "@playwright/test";

import { abrir } from "./helpers";

// Busca e compartilhamento (contracts/seo.md; FR-021). Estado real: e-mail não informado
// e nenhum produto disponível, então o JSON-LD não tem `email` nem `makesOffer`.

const BASE = "https://nativcode.com.br";
const TITULO = "NativCode — Problemas reais. Soluções simples.";
const DESCRICAO =
  "A NativCode cria produtos digitais simples que resolvem problemas reais do dia a dia de pessoas e pequenos negócios.";

const meta = (page: Page, seletor: string) =>
  page.locator(`head ${seletor}`).getAttribute("content");

// Os arquivos públicos não dependem do tamanho da tela: só no computador.
test.beforeEach(() => {
  test.skip(test.info().project.name === "celular", "igual nos dois projetos");
});

test.describe("<head> de /", () => {
  test.beforeEach(async ({ page }) => {
    await abrir(page);
  });

  test("título, descrição, idioma e canônica", async ({ page }) => {
    await expect(page).toHaveTitle(TITULO);
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
    expect(await meta(page, 'meta[name="description"]')).toBe(DESCRICAO);
    await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${BASE}/`,
    );
  });

  test("Open Graph e cartão", async ({ page }) => {
    expect(await meta(page, 'meta[property="og:type"]')).toBe("website");
    expect(await meta(page, 'meta[property="og:locale"]')).toBe("pt_BR");
    expect(await meta(page, 'meta[property="og:site_name"]')).toBe("NativCode");
    expect(await meta(page, 'meta[property="og:title"]')).toBe(TITULO);
    expect(await meta(page, 'meta[property="og:description"]')).toBe(DESCRICAO);
    expect(await meta(page, 'meta[property="og:url"]')).toBe(`${BASE}/`);
    // O Next acrescenta um parâmetro de versão (`?opengraph-image.<hash>.png`) ao
    // arquivo `src/app/opengraph-image.png`; o endereço do arquivo é o do contrato.
    const imagem = new URL(
      (await meta(page, 'meta[property="og:image"]')) ?? "",
    );
    expect(`${imagem.origin}${imagem.pathname}`).toBe(
      `${BASE}/opengraph-image.png`,
    );
    expect(await meta(page, 'meta[property="og:image:width"]')).toBe("1200");
    expect(await meta(page, 'meta[property="og:image:height"]')).toBe("630");
    expect(await meta(page, 'meta[property="og:image:alt"]')).toBe(
      "nativcode factory. Problemas reais. Soluções simples.",
    );
    expect(await meta(page, 'meta[name="twitter:card"]')).toBe(
      "summary_large_image",
    );
  });

  test("a imagem de compartilhamento existe e é PNG", async ({ request }) => {
    const resposta = await request.get("/opengraph-image.png");
    expect(resposta.status()).toBe(200);
    const bytes = await resposta.body();
    // Assinatura PNG e dimensões no cabeçalho IHDR.
    expect(bytes.subarray(1, 4).toString("ascii")).toBe("PNG");
    expect(bytes.readUInt32BE(16)).toBe(1200);
    expect(bytes.readUInt32BE(20)).toBe(630);
  });

  test("JSON-LD válido, sem email nem makesOffer no estado atual", async ({
    page,
  }) => {
    const scripts = page.locator('script[type="application/ld+json"]');
    await expect(scripts).toHaveCount(1);
    const dados = JSON.parse((await scripts.textContent()) ?? "");
    expect(dados).toEqual({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "NativCode",
      url: `${BASE}/`,
      slogan: "Problemas reais. Soluções simples.",
    });
  });
});

test("sitemap.xml só com as rotas da landing", async ({ request }) => {
  const resposta = await request.get("/sitemap.xml");
  expect(resposta.status()).toBe(200);
  const xml = await resposta.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs).toEqual([`${BASE}/`, `${BASE}/privacidade/`]);
  // `lastModified` = data do build, uma por rota.
  expect([...xml.matchAll(/<lastmod>\d{4}-\d{2}-\d{2}/g)]).toHaveLength(2);
});

test("robots.txt exato", async ({ request }) => {
  const resposta = await request.get("/robots.txt");
  expect(resposta.status()).toBe(200);
  expect((await resposta.text()).trim()).toBe(
    `User-Agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml`,
  );
});

test("<head> de /privacidade/", async ({ page }) => {
  await abrir(page, "/privacidade/");
  await expect(page).toHaveTitle("Política de privacidade — NativCode");
  await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${BASE}/privacidade/`,
  );
  expect(await meta(page, 'meta[name="description"]')).toBeTruthy();
  expect(await meta(page, 'meta[name="description"]')).not.toBe(DESCRICAO);
  expect(await meta(page, 'meta[property="og:url"]')).toBe(
    `${BASE}/privacidade/`,
  );
  expect(await meta(page, 'meta[property="og:site_name"]')).toBe("NativCode");
  expect(await meta(page, 'meta[name="twitter:card"]')).toBe(
    "summary_large_image",
  );
  // JSON-LD só na página inicial.
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(
    0,
  );
});
