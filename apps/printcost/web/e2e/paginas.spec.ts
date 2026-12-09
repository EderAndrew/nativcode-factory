import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import { verificarAcessibilidade } from "./helpers";

// T052 e T079 — metadados, SEO, páginas de texto e 404 (NFR-006, FR-021; research §20;
// contracts/ui.md; contracts/publicacao.md, smoke test).

const URL_PUBLICA = "https://printcost.nativcode.com.br";
const TITULO = "PrintCost — Calculadora de custo de impressão 3D";
const NAO_EXISTE = "/nao-existe-printcost-teste/";

/** Páginas de texto (FR-021; Clarifications 2026-12-09), na ordem do rodapé. */
const PAGINAS = [
  { rota: "/como-funciona/", titulo: "Como o cálculo funciona" },
  { rota: "/perguntas-frequentes/", titulo: "Perguntas frequentes" },
  { rota: "/privacidade/", titulo: "Privacidade" },
] as const;

/** Termos da NFR-006 que a página precisa cobrir. */
const TERMOS = [
  "calculadora de impressão 3D",
  "custo de impressão 3D",
  "quanto cobrar por impressão 3D",
  "calculadora de custo de filamento",
  "precificação de peças 3D",
  "custo de energia de impressora 3D",
];

const meta = (page: Page, seletor: string) =>
  page.locator(seletor).getAttribute("content");

/** Largura e altura de um PNG, lidas do cabeçalho IHDR. */
function dimensoesPng(bytes: Buffer): { largura: number; altura: number } {
  expect(bytes.subarray(1, 4).toString("ascii")).toBe("PNG");
  return { largura: bytes.readUInt32BE(16), altura: bytes.readUInt32BE(20) };
}

test("inicial: título, descrição, canônica, Open Graph e ícones", async ({
  page,
}) => {
  const resposta = await page.goto("/");
  expect(resposta?.status()).toBe(200);
  await expect(page).toHaveTitle(TITULO);
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Quanto custa sua impressão 3D?",
    }),
  ).toBeVisible();

  const descricao = await meta(page, 'meta[name="description"]');
  expect(descricao).toBeTruthy();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${URL_PUBLICA}/`,
  );
  expect(await meta(page, 'meta[property="og:url"]')).toBe(`${URL_PUBLICA}/`);
  expect(await meta(page, 'meta[property="og:type"]')).toBe("website");
  expect(await meta(page, 'meta[property="og:locale"]')).toBe("pt_BR");
  expect(await meta(page, 'meta[property="og:site_name"]')).toBe("PrintCost");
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

test("termos da NFR-006 na inicial e nas páginas de texto, juntas", async ({
  page,
}) => {
  const partes: string[] = [];
  for (const rota of ["/", ...PAGINAS.map((p) => p.rota)]) {
    await page.goto(rota);
    partes.push(
      await page.title(),
      (await meta(page, 'meta[name="description"]')) ?? "",
      await page.locator("main").innerText(),
    );
  }
  const texto = partes.join(" ").toLowerCase();
  for (const termo of TERMOS) expect(texto).toContain(termo.toLowerCase());
});

test("inicial: JSON-LD WebApplication", async ({ page }) => {
  await page.goto("/");
  const blocos = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  expect(blocos).toHaveLength(1);
  const dados = JSON.parse(blocos[0]!) as Record<string, unknown>;
  expect(dados).toMatchObject({
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "PrintCost",
    url: `${URL_PUBLICA}/`,
    description: await meta(page, 'meta[name="description"]'),
    applicationCategory: "BusinessApplication",
    inLanguage: "pt-BR",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: 0, priceCurrency: "BRL" },
  });
});

test("inicial: sem o conteúdo explicativo; rodapé com as páginas de texto", async ({
  page,
}) => {
  await page.goto("/");
  for (const { titulo } of PAGINAS)
    await expect(
      page.getByRole("heading", { name: titulo, exact: true }),
    ).toHaveCount(0);
  const rodape = page.getByRole("navigation", { name: "Rodapé" });
  for (const { rota, titulo } of PAGINAS)
    await expect(
      rodape.getByRole("link", { name: titulo, exact: true }),
    ).toHaveAttribute("href", rota);
});

for (const { rota, titulo } of PAGINAS) {
  test(`${rota}: um <h1>, metadados, canônica, volta à calculadora`, async ({
    page,
  }) => {
    const resposta = await page.goto(rota);
    expect(resposta?.status()).toBe(200);
    await expect(page).toHaveTitle(`${titulo} — PrintCost`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: titulo }),
    ).toBeVisible();
    expect(await meta(page, 'meta[name="description"]')).toBeTruthy();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${URL_PUBLICA}${rota}`,
    );
    expect(await meta(page, 'meta[property="og:url"]')).toBe(
      `${URL_PUBLICA}${rota}`,
    );
    expect(await meta(page, 'meta[property="og:image"]')).toMatch(
      /opengraph-image/,
    );
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Voltar para a calculadora" }),
    ).toHaveAttribute("href", "/");
    await expect(
      page.getByRole("navigation", { name: "Rodapé" }),
    ).toBeVisible();
  });
}

test("perguntas frequentes: as sete perguntas em <h2>", async ({ page }) => {
  await page.goto("/perguntas-frequentes/");
  for (const pergunta of [
    "Como descobrir quanto filamento a peça usa?",
    "Qual potência usar para a minha impressora?",
    "Onde encontro a tarifa de energia?",
    "Qual a diferença entre margem e acréscimo sobre o custo?",
    "O que é a vida útil da impressora?",
    "Quanto cobrar por impressão 3D?",
    "O PrintCost guarda meus dados?",
  ])
    await expect(
      page.getByRole("heading", { level: 2, name: pergunta, exact: true }),
    ).toBeVisible();
});

test("404: status, PrintCost, um <h1>, volta à calculadora, sem indexar", async ({
  page,
}) => {
  const resposta = await page.goto(NAO_EXISTE);
  expect(resposta?.status()).toBe(404);
  await expect(page.locator("body")).toContainText("PrintCost");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: "Página não encontrada" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Voltar para a calculadora" }),
  ).toHaveAttribute("href", "/");
  expect(await meta(page, 'meta[name="robots"]')).toContain("noindex");
});

test("robots.txt e sitemap.xml", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  const textoRobots = await robots.text();
  expect(textoRobots).toContain("Allow: /");
  expect(textoRobots).toContain(`Sitemap: ${URL_PUBLICA}/sitemap.xml`);

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const locs = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => m[1],
  );
  expect(locs).toEqual([
    `${URL_PUBLICA}/`,
    ...PAGINAS.map((p) => `${URL_PUBLICA}${p.rota}`),
  ]);
});

test("imagens da marca: Open Graph 1200 × 630 e apple-icon 180 × 180", async () => {
  const og = await readFile(
    new URL("../out/opengraph-image.png", import.meta.url),
  );
  expect(dimensoesPng(og)).toEqual({ largura: 1200, altura: 630 });
  const apple = await readFile(
    new URL("../out/apple-icon.png", import.meta.url),
  );
  expect(dimensoesPng(apple)).toEqual({ largura: 180, altura: 180 });
});

for (const rota of ["/", ...PAGINAS.map((p) => p.rota), NAO_EXISTE]) {
  test(`axe nos dois temas: ${rota}`, async ({ page }) => {
    // Claro por padrão; o escuro só pela escolha salva (Clarifications 2026-12-09).
    await page.goto(rota);
    await verificarAcessibilidade(page);
    await page.evaluate(() => localStorage.setItem("printcost-tema", "dark"));
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute(
      "data-color-scheme",
      "dark",
    );
    await verificarAcessibilidade(page);
  });
}
