import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import {
  expect,
  test,
  type Locator,
  type Page,
  type PageScreenshotOptions,
} from "@playwright/test";

import {
  CAMPOS,
  esperarAnimacoes,
  item,
  lerPdf,
  secao,
  SECOES,
  segurarFontes,
} from "./helpers";

// T072 — entregáveis de design (Clarifications, Q3; research §28; contracts/ui.md,
// "Estados obrigatórios"). Projeto `evidencias`, fora do `test:e2e`: roda com
// `pnpm --filter @nativcode/orcapro-web evidencias` (exige o build) e grava em
// `specs/007-orcapro-mvp/evidencias/`. Dados fictícios fixos e data simulada, para cada
// rodada gerar as mesmas imagens e PDFs.

const SAIDA = fileURLToPath(
  new URL("../../../../specs/007-orcapro-mvp/evidencias/", import.meta.url),
);
/** "Hoje" simulado: só `Date` fica parado; os temporizadores correm normalmente. */
const AGORA = new Date("2026-12-07T10:00:00-03:00");
/** Itens que levam o documento a exatamente 3 páginas (conferido no PDF). */
const ITENS_TRES_PAGINAS = 45;

test.use({ locale: "pt-BR", timezoneId: "America/Sao_Paulo" });

interface Item {
  readonly descricao: string;
  readonly unidade: string;
  readonly quantidade: string;
  readonly valorUnitario: string;
}

const ITENS: readonly Item[] = [
  {
    descricao: "Revisão do quadro de distribuição",
    unidade: "un",
    quantidade: "1",
    valorUnitario: "450.00",
  },
  {
    descricao: "Instalação de tomadas 20 A",
    unidade: "un",
    quantidade: "6",
    valorUnitario: "85.00",
  },
  {
    descricao: "Troca de fiação do circuito da cozinha",
    unidade: "m",
    quantidade: "18.5",
    valorUnitario: "22.40",
  },
  {
    descricao: "Instalação de luminárias de LED",
    unidade: "un",
    quantidade: "8",
    valorUnitario: "60.00",
  },
  {
    descricao: "Mão de obra — instalação elétrica",
    unidade: "h",
    quantidade: "12",
    valorUnitario: "95.00",
  },
];

/** Arquivo de orçamento (contracts/arquivo.md) com dados fictícios fixos. */
function arquivo(itens: readonly Item[]) {
  const json = {
    formato: "orcapro.orcamento",
    versao: 1,
    orcamento: {
      fornecedor: {
        nome: "Conceição Reformas Ltda.",
        nomeFantasia: "Conceição Reformas",
        documento: "12.345.678/0001-95",
        telefone: "(19) 99999-1234",
        email: "contato@exemplo.test",
        endereco: "Rua das Acácias, 12\nCampinas, SP",
      },
      cliente: {
        nome: "Mário Araújo",
        documento: "",
        telefone: "(19) 98888-4321",
        email: "mario@exemplo.test",
        endereco: "Av. dos Ipês, 450, ap. 32\nCampinas, SP",
      },
      identificacao: {
        numero: "ORC-2026-014",
        titulo: "Reforma elétrica do apartamento",
        emissao: "2026-12-07",
        validadeDias: 15,
      },
      itens,
      ajustes: {
        desconto: { tipo: "percentual", valor: "5" },
        despesas: { descricao: "Deslocamento", valor: "60.00" },
      },
      condicoes: {
        pagamento: "50% na aprovação e 50% na entrega.",
        prazo: "10 dias úteis após a aprovação.",
        garantia: "90 dias para a mão de obra.",
        observacoes: "Materiais elétricos por conta do cliente.",
      },
      personalizacao: {
        cor: "#C2410C",
        assinaturaFornecedor: true,
        aceiteCliente: true,
        logotipo: null,
      },
    },
  };
  return {
    name: "orcamento-ORC-2026-014.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(json, null, 2)),
  };
}

/** `n` itens, repetindo os cinco de base com o número da repetição. */
function muitosItens(n: number): Item[] {
  return Array.from({ length: n }, (_, i) => {
    const base = ITENS[i % ITENS.length]!;
    return { ...base, descricao: `${base.descricao} — etapa ${i + 1}` };
  });
}

const botao = (page: Page, nome: string) =>
  page.getByRole("button", { name: nome, exact: true });
const formulario = (page: Page) =>
  page.locator('[role="group"][aria-labelledby="seu-orcamento"]');
const barra = (page: Page) =>
  page.locator("#seu-orcamento").locator("xpath=../..");
const previa = (page: Page) => page.locator("#previa");
const lista = (page: Page) =>
  page.getByRole("list", { name: "Itens do orçamento" });
const dialogo = (page: Page) => page.locator("dialog[open]");
const personalizacao = (page: Page) => secao(page, "Personalização");
const ajustes = (page: Page) => secao(page, "Descontos e despesas adicionais");
const botaoPdf = (page: Page) =>
  previa(page).getByRole("button", { name: /^(Baixar PDF|Gerando PDF…)$/ });

async function abrirPagina(page: Page): Promise<void> {
  await page.clock.setFixedTime(AGORA);
  await page.goto("/");
  // Os controles só respondem depois da hidratação.
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
}

/**
 * Abre o arquivo pelo botão "Abrir orçamento" e espera o orçamento aberto. Com
 * `esperar: false`, só escolhe o arquivo (a confirmação de substituição fica aberta).
 */
async function abrirArquivo(
  page: Page,
  dados: ReturnType<typeof arquivo>,
  { esperar = true }: { esperar?: boolean } = {},
): Promise<void> {
  const escolha = page.waitForEvent("filechooser");
  await botao(page, "Abrir orçamento").click();
  await (await escolha).setFiles(dados);
  if (esperar) {
    await expect(page.locator("[data-selo-estado]")).toHaveText(
      "Salvo em arquivo",
    );
  }
}

async function abrirSecao(page: Page, nome: (typeof SECOES)[number]) {
  const s = secao(page, nome);
  if ((await s.getAttribute("open")) === null) {
    await s.locator(":scope > summary").click();
  }
  await expect(s).toHaveAttribute("open");
  return s;
}

async function fecharSecao(page: Page, nome: (typeof SECOES)[number]) {
  const s = secao(page, nome);
  if ((await s.getAttribute("open")) !== null) {
    await s.locator(":scope > summary").click();
  }
  await expect(s).not.toHaveAttribute("open");
}

/** Remove o item `n` pelo menu (celular) ou pelo botão direto (computador). */
async function removerItem(page: Page, n: number): Promise<void> {
  const nome = `Remover item ${n}`;
  const menu = botao(page, `Ações do item ${n}`);
  if (await menu.isVisible()) {
    await menu.click();
    await page.locator(`[popover]:popover-open [aria-label="${nome}"]`).click();
    return;
  }
  await page.locator(`button[aria-label="${nome}"]:visible`).click();
}

/** Logotipo fictício desenhado no navegador (PNG). */
async function logotipo(page: Page) {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 360;
    canvas.height = 120;
    const c = canvas.getContext("2d");
    if (!c) throw new Error("Sem canvas 2D.");
    c.fillStyle = "#1c1917";
    c.beginPath();
    c.roundRect(0, 10, 100, 100, 20);
    c.fill();
    c.fillStyle = "#fb923c";
    c.fillRect(30, 40, 40, 40);
    c.fillStyle = "#1c1917";
    c.font = "bold 56px sans-serif";
    c.fillText("CR", 120, 82);
    const url = canvas.toDataURL("image/png");
    return url.slice(url.indexOf(",") + 1);
  });
  return {
    name: "logotipo.png",
    mimeType: "image/png",
    buffer: Buffer.from(base64, "base64"),
  };
}

async function enviarLogotipo(
  page: Page,
  imagem: { name: string; mimeType: string; buffer: Buffer },
) {
  const s = await abrirSecao(page, "Personalização");
  const escolha = page.waitForEvent("filechooser");
  await s
    .getByRole("button", { name: /^(Enviar logotipo|Substituir)$/ })
    .click();
  await (await escolha).setFiles(imagem);
}

/** Captura de página (ou da tela visível), sem animações e sem cursor de texto. */
async function capturar(
  page: Page,
  nome: string,
  opcoes: PageScreenshotOptions = {},
): Promise<void> {
  await esperarAnimacoes(page);
  await page.screenshot({
    path: `${SAIDA}${nome}.png`,
    animations: "disabled",
    ...opcoes,
  });
}

/** Recorte de um componente. */
async function recortar(alvo: Locator, nome: string): Promise<void> {
  await alvo.scrollIntoViewIfNeeded();
  await esperarAnimacoes(alvo.page());
  await alvo.screenshot({
    path: `${SAIDA}${nome}.png`,
    animations: "disabled",
  });
}

test.beforeAll(async () => {
  await mkdir(SAIDA, { recursive: true });
});

test.describe("as quatro capturas da página preenchida", () => {
  for (const [largura, altura, rotulo] of [
    [1440, 900, "1440"],
    [390, 844, "390"],
  ] as const) {
    for (const [tema, sufixo] of [
      ["light", "claro"],
      ["dark", "escuro"],
    ] as const) {
      test(`${rotulo} px, tema ${sufixo}`, async ({ page }) => {
        await page.setViewportSize({ width: largura, height: altura });
        await page.emulateMedia({ colorScheme: tema });
        await abrirPagina(page);
        await abrirArquivo(page, arquivo(ITENS));
        await expect(page.locator(CAMPOS.clienteNome)).toHaveValue(
          "Mário Araújo",
        );
        await capturar(page, `pagina-${rotulo}-${sufixo}`, { fullPage: true });
      });
    }
  }
});

test.describe("estados (contracts/ui.md, “Estados obrigatórios”)", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ colorScheme: "light" });
    await abrirPagina(page);
  });

  test("formulário vazio, com o exemplo na prévia", async ({ page }) => {
    await expect(
      previa(page).getByText("Exemplo", { exact: true }),
    ).toBeVisible();
    await capturar(page, "estado-01-vazio-exemplo");
  });

  test("preenchido, seções e itens", async ({ page }) => {
    await abrirArquivo(page, arquivo(ITENS));
    await expect(page.locator(CAMPOS.fornecedorNome)).toHaveValue(
      "Conceição Reformas Ltda.",
    );
    await capturar(page, "estado-02-preenchido");

    // Seções 1–3 fechadas (com o resumo) e a 4 aberta.
    for (const nome of SECOES.slice(0, 3)) await fecharSecao(page, nome);
    await recortar(formulario(page), "estado-03-secoes-abertas-e-fechadas");

    await expect(item(page, 5)).toBeVisible();
    await recortar(lista(page), "estado-04-cinco-itens");

    // Aviso de remoção com "Desfazer".
    await removerItem(page, 3);
    await expect(
      lista(page).getByRole("button", { name: "Desfazer", exact: true }),
    ).toBeFocused();
    await recortar(lista(page), "estado-05-remocao-com-desfazer");
  });

  test("campos inválidos com resumo", async ({ page }) => {
    await botaoPdf(page).click();
    await expect(page.locator(CAMPOS.fornecedorNome)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    // A seção 2 fechada mostra o resumo do erro (FR-009).
    await fecharSecao(page, "Dados do cliente");
    await expect(
      secao(page, "Dados do cliente").locator(":scope > summary"),
    ).toContainText("Revise 1 campo");
    await page.locator(CAMPOS.fornecedorNome).focus();
    await capturar(page, "estado-06-campos-invalidos");
  });

  test("desconto inválido", async ({ page }) => {
    await abrirArquivo(page, arquivo(ITENS.slice(0, 2)));
    const s = await abrirSecao(page, "Descontos e despesas adicionais");
    await s.getByRole("radio", { name: "Valor fixo", exact: true }).check();
    const fixo = s.getByLabel("Desconto (R$)", { exact: true });
    await fixo.fill("5.000,00");
    await fixo.blur();
    await expect(fixo).toHaveAttribute("aria-invalid", "true");
    await recortar(ajustes(page), "estado-07-desconto-invalido");
  });

  test("logotipo carregado e recusado", async ({ page }) => {
    await abrirArquivo(page, arquivo(ITENS.slice(0, 2)));
    await enviarLogotipo(page, await logotipo(page));
    await expect(
      personalizacao(page).getByRole("img", { name: "Logotipo carregado" }),
    ).toBeVisible();
    await recortar(personalizacao(page), "estado-08-logotipo-carregado");
    await recortar(
      page.locator("#previa-folha article"),
      "estado-08b-logotipo-na-previa",
    );

    await enviarLogotipo(page, {
      name: "logotipo.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    });
    await expect(
      personalizacao(page).locator('[data-erro="logotipo"]'),
    ).toBeVisible();
    await recortar(personalizacao(page), "estado-09-logotipo-recusado");
  });

  test("cor personalizada e recusada", async ({ page }) => {
    await abrirArquivo(page, arquivo(ITENS.slice(0, 2)));
    const s = await abrirSecao(page, "Personalização");
    const cores = s.getByRole("group", {
      name: "Cor de destaque do documento",
    });
    await cores.getByLabel("Outra cor").fill("#14532d");
    await expect(cores.getByRole("radio", { checked: true })).toHaveCount(0);
    await recortar(personalizacao(page), "estado-10-cor-personalizada");
    await recortar(
      page.locator("#previa-folha article"),
      "estado-10b-cor-na-previa",
    );

    await cores.getByLabel("Outra cor").fill("#fde68a");
    await expect(cores.locator('[data-erro="cor"]')).toBeVisible();
    await recortar(personalizacao(page), "estado-11-cor-recusada");
  });

  test("arquivo aberto, inválido e confirmação de substituição", async ({
    page,
  }) => {
    await abrirArquivo(page, arquivo(ITENS));
    await expect(page.locator("[data-selo-estado]")).toHaveText(
      "Salvo em arquivo",
    );
    await recortar(barra(page), "estado-12-orcamento-aberto");

    const escolha = page.waitForEvent("filechooser");
    await botao(page, "Abrir orçamento").click();
    await (
      await escolha
    ).setFiles({
      name: "nao-e-orcamento.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"formato":"outro"}'),
    });
    await expect(page.locator("[data-retorno-arquivo]")).toHaveAttribute(
      "data-retorno-arquivo",
      "erro",
    );
    await recortar(barra(page), "estado-13-arquivo-invalido");

    await page.locator(CAMPOS.clienteNome).fill("Mário Araújo Filho");
    await abrirArquivo(page, arquivo(ITENS), { esperar: false });
    await expect(
      dialogo(page).getByRole("heading", {
        name: "Substituir o orçamento atual?",
      }),
    ).toBeVisible();
    await capturar(page, "estado-14-confirmacao-de-substituicao");
  });

  test("gerando PDF e falha na geração", async ({ page }) => {
    await abrirArquivo(page, arquivo(ITENS));
    const liberar = await segurarFontes(page);
    await botaoPdf(page).click();
    await expect(botaoPdf(page)).toHaveText("Gerando PDF…");
    await recortar(previa(page), "estado-15-gerando-pdf");
    liberar();
    await expect(botaoPdf(page)).toHaveText("Baixar PDF");

    await page.unroute("**/fontes/**");
    await page.route("**/fontes/**", (rota) => rota.abort("failed"));
    // As fontes já carregadas ficam em memória: recarregar força a nova busca.
    await page.reload();
    await page.waitForLoadState("networkidle");
    await abrirArquivo(page, arquivo(ITENS));
    await botaoPdf(page).click();
    await expect(botao(page, "Tentar de novo")).toBeVisible();
    await recortar(previa(page), "estado-16-falha-na-geracao");
  });

  test("documento com 3 páginas e ampliação", async ({ page }) => {
    test.setTimeout(90_000);
    await abrirArquivo(page, arquivo(muitosItens(ITENS_TRES_PAGINAS)));
    await expect(page.locator("#previa-pagina-atual")).toHaveText(
      "Página 1 de 3",
    );
    await botao(page, "Próxima página").click();
    await expect(page.locator("#previa-pagina-atual")).toHaveText(
      "Página 2 de 3",
    );
    await recortar(previa(page), "estado-17-documento-com-3-paginas");

    await botao(page, "Ampliar pré-visualização").click();
    await expect(
      page.getByRole("dialog", { name: "Pré-visualização ampliada" }),
    ).toBeVisible();
    await capturar(page, "estado-18-ampliacao");
  });

  test("confirmação de novo orçamento", async ({ page }) => {
    await abrirArquivo(page, arquivo(ITENS));
    await page.locator(CAMPOS.titulo).fill("Reforma elétrica — 2ª etapa");
    await botao(page, "Novo orçamento").click();
    await expect(
      dialogo(page).getByRole("heading", {
        name: "Começar um novo orçamento?",
      }),
    ).toBeVisible();
    await capturar(page, "estado-19-confirmacao-de-novo-orcamento");
  });
});

test.describe("PDFs reais", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await abrirPagina(page);
  });

  for (const [nome, itens, paginas] of [
    ["orcamento-simples", ITENS, 1],
    ["orcamento-varias-paginas", muitosItens(ITENS_TRES_PAGINAS), 3],
  ] as const) {
    test(`${nome}.pdf (${paginas} página${paginas > 1 ? "s" : ""})`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await abrirArquivo(page, arquivo(itens));
      await expect(page.locator(CAMPOS.fornecedorNome)).toHaveValue(
        "Conceição Reformas Ltda.",
      );
      const download = page.waitForEvent("download");
      await botaoPdf(page).click();
      const caminho = `${SAIDA}${nome}.pdf`;
      await (await download).saveAs(caminho);
      const pdf = await lerPdf(await readFile(caminho));
      expect(pdf.paginas).toBe(paginas);
      expect(pdf.texto).toContain("Conceição Reformas Ltda.");
      expect(pdf.texto).toContain(`Página ${paginas} de ${paginas}`);
    });
  }
});
