import { expect, test, type Locator, type Page } from "@playwright/test";

import { campo, ROTULOS_LUCRO, verificarAcessibilidade } from "./helpers";

// T045 — User Story 7 (spec) e páginas de texto: rodapé de todas as páginas (FR-050),
// Perguntas frequentes (FR-051, US7 cenário 2, "Conflitos" item 4), Privacidade (FR-052),
// Termos (FR-053) e as ajudas dos campos (FR-047, US7 cenário 1). Canônica, Open Graph e
// dados estruturados entram na T053.

const NOME = "LucroMarket";

/** Páginas de texto, na ordem do rodapé (contracts/ui.md, "Páginas"). */
const PAGINAS = [
  {
    rota: "/perguntas-frequentes/",
    link: "Perguntas frequentes",
    titulo: "Perguntas frequentes",
  },
  { rota: "/privacidade/", link: "Privacidade", titulo: "Privacidade" },
  { rota: "/termos/", link: "Termos", titulo: "Termos de uso" },
] as const;

const LINKS_RODAPE = [
  ...PAGINAS.map(({ rota, link }) => ({ href: rota, nome: link })),
  { href: "https://nativcode.com.br/", nome: "NativCode" },
];

const rodape = (page: Page) => page.getByRole("contentinfo");
const navRodape = (page: Page) =>
  page.getByRole("navigation", { name: "Rodapé" });
const descricaoMeta = (page: Page) =>
  page.locator('meta[name="description"]').getAttribute("content");

/** Textos ligados ao campo por `aria-describedby`, na ordem dos ids. */
async function descricoes(alvo: Locator): Promise<string[]> {
  return alvo.evaluate((el) =>
    (el.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent?.trim() ?? ""),
  );
}

for (const rota of ["/", ...PAGINAS.map((p) => p.rota)]) {
  test(`${rota}: rodapé com as páginas, a NativCode e o aviso de produto independente`, async ({
    page,
  }) => {
    await page.goto(rota);
    await expect(rodape(page)).toContainText(
      "LucroMarket · Venda mais. Lucre de verdade.",
    );
    await expect(rodape(page)).toContainText(
      "Um produto independente da NativCode Factory.",
    );
    const nav = navRodape(page);
    await expect(nav.getByRole("link")).toHaveCount(LINKS_RODAPE.length);
    for (const { href, nome } of LINKS_RODAPE) {
      const link = nav.getByRole("link", { name: nome, exact: true });
      await expect(link).toHaveAttribute("href", href);
      if (href === rota)
        await expect(link).toHaveAttribute("aria-current", "page");
      else await expect(link).not.toHaveAttribute("aria-current");
    }
  });
}

test("o rodapé leva da calculadora a cada página de texto", async ({
  page,
}) => {
  for (const { rota, link, titulo } of PAGINAS) {
    await page.goto("/");
    await navRodape(page)
      .getByRole("link", { name: link, exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`${rota}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: titulo }),
    ).toBeVisible();
  }
});

for (const { rota, titulo } of PAGINAS) {
  test(`${rota}: um único <h1>, título e descrição próprios, volta à calculadora, axe`, async ({
    page,
  }) => {
    const resposta = await page.goto(rota);
    expect(resposta?.status()).toBe(200);
    await expect(page).toHaveTitle(`${titulo} — ${NOME}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: titulo }),
    ).toBeVisible();
    expect(await descricaoMeta(page)).toBeTruthy();
    // Cabeçalho igual ao da calculadora: a marca leva de volta.
    await expect(
      page.getByRole("banner").getByRole("link", { name: /LucroMarket/ }),
    ).toHaveAttribute("href", "/");
    await expect(
      page.getByRole("main").getByRole("link", {
        name: "Voltar para a calculadora",
      }),
    ).toHaveAttribute("href", "/");
    await verificarAcessibilidade(page);
  });
}

test("cada página tem descrição própria, diferente das outras", async ({
  page,
}) => {
  const vistas = new Set<string>();
  for (const { rota } of PAGINAS) {
    await page.goto(rota);
    const descricao = await descricaoMeta(page);
    expect(descricao).toBeTruthy();
    expect(vistas.has(descricao!)).toBe(false);
    vistas.add(descricao!);
  }
});

test("a calculadora não traz o conteúdo das páginas de texto", async ({
  page,
}) => {
  await page.goto("/");
  for (const { titulo } of PAGINAS)
    await expect(
      page.getByRole("heading", { name: titulo, exact: true }),
    ).toHaveCount(0);
});

test.describe("Perguntas frequentes (US7, cenário 2)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/perguntas-frequentes/");
  });

  // Uma pergunta por tema obrigatório, sempre visível como <h2> (research §21).
  const TEMAS = [
    {
      pergunta: "Qual a diferença entre receita, lucro e margem?",
      resposta: [/receita/i, /lucro/i, /margem/i, /preço de venda/i],
    },
    {
      pergunta: "O que são comissão e tarifa fixa?",
      resposta: [/comissão/i, /percentual/i, /tarifa fixa/i, /por venda/i],
    },
    {
      pergunta: "O que é o preço de equilíbrio?",
      resposta: [/menor preço/i, /prejuízo/i],
    },
    {
      pergunta: "Por que as taxas são informadas por mim?",
      resposta: [/mudar|mudam/i, /canal/i, /anúncio/i, /estimativa/i],
    },
    {
      pergunta:
        "Por que o preço de equilíbrio pode ficar um centavo abaixo da conta feita à mão?",
      resposta: [/centavo/i, /arredondad/i, /1 − percentuais|1 - percentuais/],
    },
  ] as const;

  for (const { pergunta, resposta } of TEMAS) {
    test(`responde "${pergunta}"`, async ({ page }) => {
      const titulo = page.getByRole("heading", { level: 2, name: pergunta });
      await expect(titulo).toBeVisible();
      // A resposta é o bloco da pergunta: o <section> rotulado por ela.
      const bloco = page.getByRole("region", { name: pergunta });
      for (const trecho of resposta) await expect(bloco).toContainText(trecho);
    });
  }
});

test("Privacidade cobre o que fica no dispositivo, o tema e as métricas (FR-052)", async ({
  page,
}) => {
  await page.goto("/privacidade/");
  const main = page.getByRole("main");
  await expect(main).toContainText(/ficam só no seu dispositivo/i);
  await expect(main).toContainText(/não são enviados nem guardados/i);
  await expect(main).toContainText(/tema/i);
  await expect(main).toContainText(/visitas por dia/i);
  await expect(main).toContainText(/pelo menos um cálculo/i);
  await expect(main).toContainText(/sem IP/i);
});

test("Termos cobre gratuidade, estimativas, taxas e decisão (FR-053)", async ({
  page,
}) => {
  await page.goto("/termos/");
  const main = page.getByRole("main");
  await expect(main).toContainText(/gratuita/i);
  await expect(main).toContainText(/estimativas/i);
  await expect(main).toContainText(/não são oficiais nem verificadas/i);
  await expect(main).toContainText(/decisão de preço é sua/i);
});

test.describe("ajudas dos campos (US7, cenário 1; FR-047)", () => {
  /** Ajudas de contracts/ui.md, "Campos"; embalagem e outros custos não têm. */
  const AJUDAS_LUCRO: Partial<Record<keyof typeof ROTULOS_LUCRO, string>> = {
    precoVenda: "Quanto o cliente paga pelo produto.",
    comissao: "Percentual que o marketplace fica de cada venda.",
    tarifaFixa: "Valor fixo cobrado por venda, se houver.",
    impostos: "Percentual de impostos sobre a venda, conforme seu regime.",
    custoProduto: "Quanto você pagou ou gastou para produzir uma unidade.",
    frete: "Parte do frete que sai do seu bolso.",
    publicidade: "Quanto você gasta em anúncios, por unidade vendida.",
  };

  test("cada ajuda está visível e ligada ao campo por aria-describedby", async ({
    page,
  }) => {
    await page.goto("/");
    for (const [chave, rotulo] of Object.entries(ROTULOS_LUCRO)) {
      const ajuda = AJUDAS_LUCRO[chave as keyof typeof ROTULOS_LUCRO];
      const alvo = campo(page, rotulo);
      if (ajuda) {
        await expect(page.getByText(ajuda, { exact: true })).toBeVisible();
        expect(await descricoes(alvo)).toContain(ajuda);
      } else {
        // Campos sem ajuda ficam só com o rótulo (e a unidade).
        const textos = await descricoes(alvo);
        expect(textos.every((t) => t === "R$" || t === "%")).toBe(true);
      }
    }
  });

  test("a margem desejada também tem ajuda, no modo de preço", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("radio", { name: "Que preço cobrar" }).check();
    const ajuda = "Quanto do preço de venda você quer que sobre como lucro.";
    await expect(page.getByText(ajuda, { exact: true })).toBeVisible();
    expect(await descricoes(campo(page, "Margem desejada"))).toContain(ajuda);
  });

  test("a ajuda é alcançada pelo teclado junto com o campo", async ({
    page,
  }) => {
    await page.goto("/");
    const alvo = campo(page, ROTULOS_LUCRO.comissao);
    await alvo.focus();
    await expect(alvo).toBeFocused();
    await expect(alvo).toHaveAccessibleDescription(
      /Percentual que o marketplace fica de cada venda\./,
    );
  });
});

// T053 — Metadados e SEO (NFR-011, FR-051; research §21; contracts/ui.md, "Páginas"):
// canônica, Open Graph, ícones, JSON-LD `WebApplication`, `robots.txt`, `sitemap.xml`,
// imagens derivadas da marca e a 404.

const URL_PUBLICA = "https://lucromarket.nativcode.com.br";
const TITULO = "LucroMarket — Calculadora de lucro para marketplace";
const NAO_EXISTE = "/nao-existe-lucromarket-teste/";

const meta = (page: Page, seletor: string) =>
  page.locator(seletor).getAttribute("content");

/** Largura e altura de um PNG, lidas do cabeçalho IHDR. */
function dimensoesPng(bytes: Buffer): { largura: number; altura: number } {
  expect(bytes.subarray(1, 4).toString("ascii")).toBe("PNG");
  return { largura: bytes.readUInt32BE(16), altura: bytes.readUInt32BE(20) };
}

test.describe("metadados e SEO (T053)", () => {
  test("inicial: título, descrição, canônica, Open Graph e ícones", async ({
    page,
  }) => {
    const resposta = await page.goto("/");
    expect(resposta?.status()).toBe(200);
    await expect(page).toHaveTitle(TITULO);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

    const descricao = await meta(page, 'meta[name="description"]');
    for (const termo of [
      "calculadora de lucro",
      "Mercado Livre",
      "Shopee",
      "taxas",
      "margem",
    ])
      expect(descricao).toContain(termo);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${URL_PUBLICA}/`,
    );
    expect(await meta(page, 'meta[property="og:url"]')).toBe(`${URL_PUBLICA}/`);
    expect(await meta(page, 'meta[property="og:type"]')).toBe("website");
    expect(await meta(page, 'meta[property="og:locale"]')).toBe("pt_BR");
    expect(await meta(page, 'meta[property="og:site_name"]')).toBe(NOME);
    expect(await meta(page, 'meta[property="og:title"]')).toBe(TITULO);
    expect(await meta(page, 'meta[property="og:description"]')).toBe(descricao);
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
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  });

  test("inicial: JSON-LD WebApplication gratuito", async ({ page }) => {
    await page.goto("/");
    const blocos = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    expect(blocos).toHaveLength(1);
    const dados = JSON.parse(blocos[0]!) as Record<string, unknown>;
    expect(dados).toMatchObject({
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: NOME,
      url: `${URL_PUBLICA}/`,
      description: await meta(page, 'meta[name="description"]'),
      applicationCategory: "BusinessApplication",
      inLanguage: "pt-BR",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: 0, priceCurrency: "BRL" },
    });
  });

  for (const { rota, titulo } of PAGINAS) {
    test(`${rota}: canônica e Open Graph próprios, com a imagem da marca`, async ({
      page,
    }) => {
      await page.goto(rota);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        `${URL_PUBLICA}${rota}`,
      );
      expect(await meta(page, 'meta[property="og:url"]')).toBe(
        `${URL_PUBLICA}${rota}`,
      );
      expect(await meta(page, 'meta[property="og:title"]')).toBe(
        `${titulo} — ${NOME}`,
      );
      expect(await meta(page, 'meta[property="og:description"]')).toBe(
        await descricaoMeta(page),
      );
      expect(await meta(page, 'meta[property="og:image"]')).toMatch(
        new RegExp(`^${URL_PUBLICA}/opengraph-image\\.png`),
      );
      await expect(
        page.locator('script[type="application/ld+json"]'),
      ).toHaveCount(0);
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    });
  }

  test("404: status, título, noindex, volta à calculadora e axe", async ({
    page,
  }) => {
    const resposta = await page.goto(NAO_EXISTE);
    expect(resposta?.status()).toBe(404);
    await expect(page).toHaveTitle(`Página não encontrada — ${NOME}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: "Página não encontrada" }),
    ).toBeVisible();
    expect(await meta(page, 'meta[name="robots"]')).toContain("noindex");
    await expect(
      page.getByRole("main").getByRole("link", {
        name: "Voltar para a calculadora",
      }),
    ).toHaveAttribute("href", "/");
    await expect(navRodape(page)).toBeVisible();
    await verificarAcessibilidade(page);
  });

  test("robots.txt permite tudo e aponta o sitemap", async ({ request }) => {
    const resposta = await request.get("/robots.txt");
    expect(resposta.status()).toBe(200);
    const texto = await resposta.text();
    expect(texto).toMatch(/User-Agent: \*/i);
    expect(texto).toMatch(/Allow: \//);
    expect(texto).not.toMatch(/Disallow: \//);
    expect(texto).toContain(`Sitemap: ${URL_PUBLICA}/sitemap.xml`);
  });

  test("sitemap.xml com as quatro páginas", async ({ request }) => {
    const resposta = await request.get("/sitemap.xml");
    expect(resposta.status()).toBe(200);
    const texto = await resposta.text();
    const enderecos = [...texto.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (m) => m[1],
    );
    expect(enderecos).toEqual([
      `${URL_PUBLICA}/`,
      ...PAGINAS.map(({ rota }) => `${URL_PUBLICA}${rota}`),
    ]);
  });

  test("ícones e imagem de compartilhamento nas medidas certas", async ({
    request,
  }) => {
    const icone = await request.get("/icon.svg");
    expect(icone.status()).toBe(200);
    expect(await icone.text()).toContain("<svg");

    const apple = await request.get("/apple-icon.png");
    expect(apple.status()).toBe(200);
    expect(dimensoesPng(await apple.body())).toEqual({
      largura: 180,
      altura: 180,
    });

    const og = await request.get("/opengraph-image.png");
    expect(og.status()).toBe(200);
    expect(dimensoesPng(await og.body())).toEqual({
      largura: 1200,
      altura: 630,
    });
  });
});
