import { expect, test, type Page } from "@playwright/test";

import { abrir } from "./helpers";

// Busca e compartilhamento (contracts/seo.md; FR-021). O JSON-LD nunca tem `email` (spec
// 004: o destino do contato fica só no servidor) e, sem produto disponível, não tem
// `makesOffer`.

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

  test("JSON-LD válido, sem email, com o Precifica, o ReciboJá, o OrçaPro, o PrintCost e o LucroMarket em makesOffer", async ({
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
      makesOffer: [
        {
          "@type": "Offer",
          price: "0",
          priceCurrency: "BRL",
          itemOffered: {
            "@type": "WebApplication",
            name: "Precifica",
            url: "https://precifica.nativcode.com.br",
            applicationCategory: "BusinessApplication",
            description:
              "Calcule o preço de venda dos seus produtos considerando custos, taxas e margem de lucro. Simples, rápido e gratuito.",
          },
        },
        {
          "@type": "Offer",
          price: "0",
          priceCurrency: "BRL",
          itemOffered: {
            "@type": "WebApplication",
            name: "ReciboJá",
            url: "https://reciboja.nativcode.com.br",
            applicationCategory: "BusinessApplication",
            description:
              "Crie recibos profissionais em PDF gratuitamente, sem cadastro e em poucos segundos.",
          },
        },
        {
          "@type": "Offer",
          price: "0",
          priceCurrency: "BRL",
          itemOffered: {
            "@type": "WebApplication",
            name: "OrçaPro",
            url: "https://orcapro.nativcode.com.br",
            applicationCategory: "BusinessApplication",
            description:
              "Crie orçamentos profissionais em PDF gratuitamente, sem cadastro, e salve para editar depois.",
          },
        },
        {
          "@type": "Offer",
          price: "0",
          priceCurrency: "BRL",
          itemOffered: {
            "@type": "WebApplication",
            name: "PrintCost",
            url: "https://printcost.nativcode.com.br",
            applicationCategory: "BusinessApplication",
            description:
              "Calcule o custo de uma peça impressa em 3D e descubra por quanto vender, de graça e sem cadastro.",
          },
        },
        {
          "@type": "Offer",
          price: "0",
          priceCurrency: "BRL",
          itemOffered: {
            "@type": "WebApplication",
            name: "LucroMarket",
            url: "https://lucromarket.nativcode.com.br",
            applicationCategory: "BusinessApplication",
            description:
              "Descubra quanto sobra de cada venda em marketplace, depois de comissões, frete e impostos, de graça e sem cadastro.",
          },
        },
      ],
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

// Ajustes pós-encerramento (T061): imagem de compartilhamento na Política e página 404.
test("/privacidade/ usa a mesma imagem de compartilhamento de /", async ({
  page,
}) => {
  await abrir(page);
  const og = await meta(page, 'meta[property="og:image"]');
  const tw = await meta(page, 'meta[name="twitter:image"]');
  expect(og).toBeTruthy();
  await abrir(page, "/privacidade/");
  expect(await meta(page, 'meta[property="og:image"]')).toBe(og);
  expect(await meta(page, 'meta[property="og:image:alt"]')).toBe(
    "nativcode factory. Problemas reais. Soluções simples.",
  );
  expect(await meta(page, 'meta[name="twitter:image"]')).toBe(tw);
});

test("página 404 em português, sem indexação", async ({ page }) => {
  const resposta = await page.goto("/nao-existe/", { waitUntil: "load" });
  expect(resposta?.status()).toBe(404);
  await expect(page.locator("head title")).toHaveCount(1);
  await expect(page).toHaveTitle("Página não encontrada — NativCode");
  expect(await meta(page, 'meta[name="robots"]')).toBe("noindex");
  await expect(page.locator('head link[rel="canonical"]')).toHaveCount(0);
  const descricao = await meta(page, 'meta[name="description"]');
  expect(descricao).toBeTruthy();
  expect(descricao).not.toBe(DESCRICAO);
  await expect(
    page.getByRole("heading", { level: 1, name: "Página não encontrada" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Voltar para o início" }),
  ).toHaveAttribute("href", "/");
});
