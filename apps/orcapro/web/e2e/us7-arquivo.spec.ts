import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import {
  expect,
  test,
  type Dialog,
  type Download,
  type Locator,
  type Page,
} from "@playwright/test";

import {
  anuncio,
  CAMPOS,
  contarDownloads,
  item,
  preencherObrigatorios,
  secao,
  verificarAcessibilidade,
} from "./helpers";

// T056 — US7: salvar e reabrir um orçamento (spec US7, cenários 1–6; FR-007, FR-050 a
// FR-054, FR-060 a FR-063; E26–E30; contracts/arquivo.md; contracts/ui.md, "Barra do
// orçamento" e "Diálogos"). Download real do JSON e reabertura pelo seletor de arquivo.
// Dados fictícios.

const FIXTURES = fileURLToPath(
  new URL("./fixtures/orcamentos/", import.meta.url),
);
const fixture = (nome: string) => `${FIXTURES}${nome}`;

const SALVO = "Arquivo do orçamento gerado. Confira a pasta de downloads.";
const INVALIDO =
  "Não foi possível abrir este arquivo. Ele não é um orçamento do OrçaPro ou está danificado.";
const VERSAO_FUTURA =
  "Este arquivo foi salvo por uma versão mais nova do OrçaPro. Recarregue a página e tente de novo.";

const botao = (page: Page, nome: string) =>
  page.getByRole("button", { name: nome, exact: true });
const selo = (page: Page) => page.locator("[data-selo-estado]");
const retorno = (page: Page) => page.locator("[data-retorno-arquivo]");
const dialogo = (page: Page) => page.locator("dialog[open]");
const formulario = (page: Page) =>
  page.locator('[role="group"][aria-labelledby="seu-orcamento"]');

async function abrirSecao(page: Page, nome: Parameters<typeof secao>[1]) {
  const s = secao(page, nome);
  if ((await s.getAttribute("open")) === null) {
    await s.locator(":scope > summary").click();
  }
  await expect(s).toHaveAttribute("open");
}

/** Preenche um orçamento completo, com valores no formato que o app mostra. */
async function preencherCompleto(page: Page): Promise<void> {
  await preencherObrigatorios(page);
  await page.locator(CAMPOS.fornecedorNomeFantasia).fill("Conceição Reformas");
  await page.locator(CAMPOS.fornecedorEmail).fill("contato@exemplo.test");
  await page
    .locator(CAMPOS.fornecedorEndereco)
    .fill("Rua das Acácias, 12\nCampinas, SP");
  await page.locator(CAMPOS.clienteEmail).fill("mario@exemplo.test");
  await page.locator(CAMPOS.numero).fill("ORC-77");
  await page.locator(CAMPOS.titulo).fill("Revisão elétrica");
  await page.locator(CAMPOS.emissao).fill("2026-11-30");
  await page.locator(CAMPOS.validade).fill("20");
  await botao(page, "Adicionar item").click();
  const segundo = item(page, 2);
  await segundo.getByLabel("Descrição", { exact: true }).fill("Tomadas novas");
  await segundo.getByLabel("Quantidade", { exact: true }).fill("4");
  await segundo.getByLabel("Valor unitário", { exact: true }).fill("35,50");
  await abrirSecao(page, "Descontos e despesas adicionais");
  const ajustes = secao(page, "Descontos e despesas adicionais");
  await ajustes.getByRole("radio", { name: "Percentual", exact: true }).check();
  await ajustes.getByLabel("Desconto (%)", { exact: true }).fill("5");
  await ajustes
    .getByLabel("Descrição das despesas (opcional)", { exact: true })
    .fill("Deslocamento");
  await ajustes
    .getByLabel("Valor das despesas (opcional)", { exact: true })
    .fill("40,00");
  await abrirSecao(page, "Condições comerciais");
  await secao(page, "Condições comerciais")
    .getByLabel("Condições de pagamento", { exact: false })
    .fill("50% na aprovação e 50% na entrega.");
}

/** Valores de todos os controles do formulário, na ordem, e o texto da prévia. */
async function retrato(page: Page): Promise<{
  readonly campos: readonly string[];
  readonly previa: string;
}> {
  // A prévia e a personalização chegam por `lazy()`: o retrato espera as duas, senão a
  // tela "antes" sai incompleta num navegador mais lento (como o da CI).
  await expect(page.locator("#previa").getByText(/^A4 · /)).toBeVisible();
  await expect(
    page.locator('input[name="cor-documento"]').first(),
  ).toBeAttached();
  const campos = await formulario(page).evaluate((raiz) =>
    [...raiz.querySelectorAll("input, textarea, select, output")].map((e) => {
      if (e instanceof HTMLInputElement && /radio|checkbox/.test(e.type))
        return `${e.name}:${e.checked}`;
      if (e instanceof HTMLOutputElement) return `out:${e.value}`;
      return (e as HTMLInputElement).value;
    }),
  );
  const previa = await page.locator("#previa").innerText();
  return { campos, previa };
}

type Grupo = Record<string, unknown>;
/** Arquivo salvo, lido como JSON (estrutura de contracts/arquivo.md). */
interface ArquivoJson {
  readonly formato: unknown;
  readonly versao: unknown;
  readonly orcamento: {
    readonly fornecedor: Grupo;
    readonly cliente: Grupo;
    readonly identificacao: Grupo;
    readonly itens: unknown[];
    readonly ajustes: Grupo;
    readonly condicoes: Grupo;
    readonly personalizacao: Grupo;
  };
}

async function salvar(page: Page): Promise<{
  readonly download: Download;
  readonly json: ArquivoJson;
  readonly texto: string;
}> {
  const baixou = page.waitForEvent("download");
  await botao(page, "Salvar orçamento").click();
  const download = await baixou;
  const texto = await readFile(await download.path(), "utf8");
  return { download, texto, json: JSON.parse(texto) };
}

/** Escolhe o arquivo em "Abrir orçamento". */
async function abrir(
  page: Page,
  arquivo:
    | string
    | { name: string; mimeType: string; buffer: Buffer }
    | readonly never[],
): Promise<void> {
  const escolha = page.waitForEvent("filechooser");
  await botao(page, "Abrir orçamento").click();
  await (await escolha).setFiles(arquivo as string);
}

/** Avisos nativos de saída (`beforeunload`), aceitos. */
function registrarAvisos(page: Page): Dialog[] {
  const avisos: Dialog[] = [];
  page.on("dialog", async (d) => {
    if (d.type() !== "beforeunload") return;
    avisos.push(d);
    await d.accept();
  });
  return avisos;
}

test.describe("cenário 1: salvar baixa o JSON, mesmo incompleto (FR-050, FR-063)", () => {
  test("orçamento completo: arquivo canônico, nome pelo número e retorno sem 'salvo no disco'", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(selo(page)).toHaveText("Exemplo");
    await preencherCompleto(page);
    await expect(selo(page)).toHaveText("Alterações não salvas");

    const { download, json, texto } = await salvar(page);
    expect(download.suggestedFilename()).toBe("orcamento-ORC-77.json");
    // JSON legível: indentação de 2 espaços e chaves na ordem do contrato.
    expect(
      texto.startsWith('{\n  "formato": "orcapro.orcamento",\n  "versao": 1,'),
    ).toBe(true);
    expect(json.formato).toBe("orcapro.orcamento");
    expect(json.versao).toBe(1);
    const o = json.orcamento;
    expect(Object.keys(o)).toEqual([
      "fornecedor",
      "cliente",
      "identificacao",
      "itens",
      "ajustes",
      "condicoes",
      "personalizacao",
    ]);
    expect(o.fornecedor).toMatchObject({
      nome: "Conceição Reformas Ltda.",
      endereco: "Rua das Acácias, 12\nCampinas, SP",
    });
    expect(o.identificacao).toEqual({
      numero: "ORC-77",
      titulo: "Revisão elétrica",
      emissao: "2026-11-30",
      validadeDias: 20,
    });
    expect(o.itens).toEqual([
      {
        descricao: "Instalação elétrica — revisão",
        unidade: "h",
        quantidade: "2.5",
        valorUnitario: "120.00",
      },
      {
        descricao: "Tomadas novas",
        unidade: "un",
        quantidade: "4",
        valorUnitario: "35.50",
      },
    ]);
    expect(o.ajustes).toEqual({
      desconto: { tipo: "percentual", valor: "5" },
      despesas: { descricao: "Deslocamento", valor: "40.00" },
    });
    expect(o.condicoes).toMatchObject({
      pagamento: "50% na aprovação e 50% na entrega.",
    });
    expect(o.personalizacao).toEqual({
      cor: "#C2410C",
      assinaturaFornecedor: expect.any(Boolean),
      aceiteCliente: expect.any(Boolean),
      logotipo: null,
    });
    // Sem dados de exemplo nem estado de interface.
    expect(texto).not.toContain('"id"');

    await expect(retorno(page)).toHaveText(SALVO);
    await expect(anuncio(page)).toHaveText(SALVO);
    await expect(page.locator("main")).not.toContainText(/salvo no disco/i);
    await expect(selo(page)).toHaveText("Salvo em arquivo");
  });

  test("rascunho incompleto: salva com obrigatórios vazios; nome pela emissão", async ({
    page,
  }) => {
    await page.goto("/");
    await page.locator(CAMPOS.clienteNome).fill("Cliente Rascunho");
    await page.locator(CAMPOS.emissao).fill("2026-12-01");
    const { download, json } = await salvar(page);
    expect(download.suggestedFilename()).toBe("orcamento-2026-12-01.json");
    expect(json.orcamento.fornecedor.nome).toBe("");
    expect(json.orcamento.cliente.nome).toBe("Cliente Rascunho");
    expect(json.orcamento.itens).toEqual([]);
    await expect(retorno(page)).toHaveText(SALVO);
    // Os obrigatórios vazios não viram erro ao salvar o rascunho.
    await expect(page.locator(CAMPOS.fornecedorNome)).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  test("campo preenchido com formato inválido bloqueia o salvamento, com a indicação no campo (FR-034)", async ({
    page,
  }) => {
    await page.goto("/");
    const downloads = contarDownloads(page);
    const email = page.locator(CAMPOS.fornecedorEmail);
    await email.fill("sem-arroba");
    await page.locator(CAMPOS.clienteNome).click();
    await page.locator(CAMPOS.clienteNome).fill("Mário");
    await botao(page, "Salvar orçamento").click();
    await expect(email).toBeFocused();
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(anuncio(page)).toHaveText(
      "Revise 1 campo antes de salvar o orçamento.",
    );
    await expect(retorno(page)).toHaveCount(0);
    await expect(selo(page)).toHaveText("Alterações não salvas");
    expect(downloads()).toBe(0);
  });
});

test("cenário 2: salvar, começar um novo e abrir devolve formulário, prévia e totais idênticos", async ({
  page,
}) => {
  await page.goto("/");
  await preencherCompleto(page);
  const antes = await retrato(page);
  expect(antes.previa).toContain("Conceição Reformas");
  const { download } = await salvar(page);
  const caminho = await download.path();

  // Salvo: "Novo orçamento" não pergunta nada.
  await botao(page, "Novo orçamento").click();
  await expect(dialogo(page)).toHaveCount(0);
  await expect(page.locator(CAMPOS.fornecedorNome)).toHaveValue("");
  await expect(page.locator(CAMPOS.fornecedorNome)).toBeFocused();
  await expect(selo(page)).toHaveText("Exemplo");

  // Sem alterações, abrir não pede confirmação.
  await abrir(page, caminho);
  await expect(anuncio(page)).toHaveText("Orçamento aberto.");
  await expect(retorno(page)).toHaveText("Orçamento aberto.");
  await expect(dialogo(page)).toHaveCount(0);
  await expect(selo(page)).toHaveText("Salvo em arquivo");
  const depois = await retrato(page);
  expect(depois.campos).toEqual(antes.campos);
  expect(depois.previa).toEqual(antes.previa);

  // Salvar de novo o que foi aberto gera o mesmo arquivo.
  const original = await readFile(caminho, "utf8");
  const { texto } = await salvar(page);
  expect(texto).toBe(original);
});

test("cenário 2: arquivos de fixture abrem (completo, rascunho e com logotipo reprocessado)", async ({
  page,
}) => {
  await page.goto("/");
  await abrir(page, fixture("valido-completo.json"));
  await expect(page.locator(CAMPOS.fornecedorNome)).toHaveValue("Sofia Costa");
  await expect(page.locator(CAMPOS.numero)).toHaveValue("ORC-2026-001");
  await expect(page.locator(CAMPOS.emissao)).toHaveValue("2026-12-06");
  await expect(page.locator("#previa")).toContainText("Estúdio Aurora");
  // Ida e volta: o arquivo salvo é o mesmo conteúdo canônico da fixture.
  const completo = await readFile(fixture("valido-completo.json"), "utf8");
  expect((await salvar(page)).texto).toBe(completo);

  // Rascunho: obrigatórios vazios abertos sem erro visível.
  await abrir(page, fixture("valido-rascunho.json"));
  await expect(page.locator(CAMPOS.clienteNome)).toHaveValue(
    "Cliente Rascunho",
  );
  await expect(page.locator(CAMPOS.fornecedorNome)).toHaveValue("");
  await expect(page.locator(CAMPOS.fornecedorNome)).not.toHaveAttribute(
    "aria-invalid",
    "true",
  );

  // Logotipo: reprocessado como um upload e gravado como PNG de novo.
  await abrir(page, fixture("valido-com-logotipo.json"));
  await expect(anuncio(page)).toHaveText("Orçamento aberto.");
  const comLogotipo = (await salvar(page)).json.orcamento.personalizacao;
  expect(comLogotipo.logotipo).toMatch(
    /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/,
  );
  const fonte = JSON.parse(
    await readFile(fixture("valido-com-logotipo.json"), "utf8"),
  ) as { orcamento: { personalizacao: Record<string, unknown> } };
  expect({ ...comLogotipo, logotipo: null }).toEqual({
    ...fonte.orcamento.personalizacao,
    logotipo: null,
  });
});

test.describe("cenário 3: com alterações não salvas, abrir pede confirmação (FR-052)", () => {
  test("cancelar (botão ou Esc) não muda nada; confirmar substitui", async ({
    page,
  }) => {
    await page.goto("/");
    await page.locator(CAMPOS.clienteNome).fill("Cliente Atual");
    const antes = await retrato(page);

    await abrir(page, fixture("valido-completo.json"));
    const d = dialogo(page);
    await expect(d).toBeVisible();
    await expect(
      d.getByRole("heading", { name: "Substituir o orçamento atual?" }),
    ).toBeVisible();
    await expect(d).toContainText(
      "O orçamento aberto vai substituir o atual. As alterações não salvas serão perdidas.",
    );
    await expect(botao(page, "Cancelar")).toBeFocused();
    await verificarAcessibilidade(page);
    await botao(page, "Cancelar").click();
    await expect(d).toHaveCount(0);
    expect(await retrato(page)).toEqual(antes);
    await expect(selo(page)).toHaveText("Alterações não salvas");
    // O foco volta a quem abriu o diálogo.
    await expect(botao(page, "Abrir orçamento")).toBeFocused();

    await abrir(page, fixture("valido-completo.json"));
    await expect(dialogo(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialogo(page)).toHaveCount(0);
    expect(await retrato(page)).toEqual(antes);

    await abrir(page, fixture("valido-completo.json"));
    await dialogo(page).getByRole("button", { name: "Substituir" }).click();
    await expect(dialogo(page)).toHaveCount(0);
    await expect(page.locator(CAMPOS.clienteNome)).toHaveValue(
      "Estúdio Aurora",
    );
    await expect(anuncio(page)).toHaveText("Orçamento aberto.");
    await expect(selo(page)).toHaveText("Salvo em arquivo");
  });

  test("o mesmo arquivo pode ser aberto duas vezes seguidas", async ({
    page,
  }) => {
    await page.goto("/");
    await abrir(page, fixture("valido-completo.json"));
    await expect(page.locator(CAMPOS.clienteNome)).toHaveValue(
      "Estúdio Aurora",
    );
    await page.locator(CAMPOS.clienteNome).fill("Outro cliente");
    await abrir(page, fixture("valido-completo.json"));
    await dialogo(page).getByRole("button", { name: "Substituir" }).click();
    await expect(page.locator(CAMPOS.clienteNome)).toHaveValue(
      "Estúdio Aurora",
    );
  });

  test("cancelar a escolha do arquivo não muda nada (E30)", async ({
    page,
  }) => {
    await page.goto("/");
    await page.locator(CAMPOS.clienteNome).fill("Cliente Atual");
    const antes = await retrato(page);
    await abrir(page, []);
    await expect(dialogo(page)).toHaveCount(0);
    await expect(retorno(page)).toHaveCount(0);
    expect(await retrato(page)).toEqual(antes);
    await expect(selo(page)).toHaveText("Alterações não salvas");
  });
});

test.describe("cenário 4: arquivo inválido é recusado sem mudar a tela (FR-053, E26–E29)", () => {
  const casos: readonly [string, string][] = [
    ["invalido-nao-json.txt", INVALIDO],
    ["invalido-formato.json", INVALIDO],
    ["invalido-versao-futura.json", VERSAO_FUTURA],
    ["invalido-numero.json", INVALIDO],
    ["invalido-cor.json", INVALIDO],
    ["invalido-limite.json", INVALIDO],
    ["invalido-caractere.json", INVALIDO],
    ["invalido-logotipo.json", INVALIDO],
  ];

  test("cada fixture inválida e o arquivo acima de 4 MB", async ({ page }) => {
    await page.goto("/");
    await page.locator(CAMPOS.clienteNome).fill("Cliente Atual");
    const antes = await retrato(page);

    for (const [nome, mensagem] of casos) {
      await abrir(page, fixture(nome));
      await expect(retorno(page), nome).toHaveText(mensagem);
      await expect(retorno(page)).toHaveAttribute(
        "data-retorno-arquivo",
        "erro",
      );
      await expect(anuncio(page)).toHaveText(mensagem);
      await expect(dialogo(page)).toHaveCount(0);
      expect(await retrato(page), nome).toEqual(antes);
    }

    // Acima de 4 MB: recusado antes de ler.
    const valido = await readFile(fixture("valido-completo.json"), "utf8");
    const grande = valido.replace(
      "{",
      `{"preenchimento": "${"a".repeat(4 * 1024 * 1024)}",`,
    );
    await abrir(page, {
      name: "invalido-grande.json",
      mimeType: "application/json",
      buffer: Buffer.from(grande),
    });
    await expect(retorno(page)).toHaveText(INVALIDO);
    expect(await retrato(page)).toEqual(antes);
    await expect(selo(page)).toHaveText("Alterações não salvas");

    // O aviso some com a próxima alteração.
    await page.locator(CAMPOS.clienteNome).fill("Cliente Atual 2");
    await expect(retorno(page)).toHaveCount(0);
  });

  test("texto do arquivo não é interpretado nem ecoado; chave __proto__ ignorada", async ({
    page,
  }) => {
    await page.goto("/");
    await abrir(page, fixture("prototipo.json"));
    await expect(page.locator(CAMPOS.fornecedorNome)).toHaveValue(
      "Fornecedora Exemplo",
    );
    expect(
      await page.evaluate(
        () => (({}) as Record<string, unknown>).poluido === undefined,
      ),
    ).toBe(true);
  });
});

test("cenário 5: Novo, Abrir e Salvar têm aparência distinta de Baixar PDF (FR-007)", async ({
  page,
}) => {
  await page.goto("/");
  const fundo = (l: Locator) =>
    l.evaluate((e) => getComputedStyle(e).backgroundColor);
  const pdf = await fundo(
    page.locator("#previa").getByRole("button", { name: "Baixar PDF" }),
  );
  for (const nome of [
    "Novo orçamento",
    "Abrir orçamento",
    "Salvar orçamento",
  ]) {
    const b = botao(page, nome);
    await expect(b).toBeVisible();
    expect(await fundo(b), nome).not.toBe(pdf);
  }
  await expect(page.locator("main")).toContainText(
    "Nada fica guardado neste navegador. Salve o arquivo para continuar depois.",
  );
  await verificarAcessibilidade(page);
});

test.describe("cenário 6: alterações depois de salvar contam como não salvas (FR-060, FR-061)", () => {
  test("alterar depois de salvar: selo, retorno, aviso ao sair e confirmação no Novo", async ({
    page,
  }) => {
    const avisos = registrarAvisos(page);
    await page.goto("/");
    await preencherCompleto(page);
    await salvar(page);
    await expect(selo(page)).toHaveText("Salvo em arquivo");

    await page.locator(CAMPOS.titulo).fill("Revisão elétrica completa");
    await expect(selo(page)).toHaveText("Alterações não salvas");
    await expect(retorno(page)).toHaveCount(0);

    // Baixar o PDF não marca como salvo.
    const pdf = page.waitForEvent("download");
    await page
      .locator("#previa")
      .getByRole("button", { name: "Baixar PDF" })
      .click();
    await pdf;
    await expect(selo(page)).toHaveText("Alterações não salvas");

    // Novo pede confirmação; cancelar mantém.
    await botao(page, "Novo orçamento").click();
    await expect(
      dialogo(page).getByRole("heading", {
        name: "Começar um novo orçamento?",
      }),
    ).toBeVisible();
    await expect(botao(page, "Cancelar")).toBeFocused();
    await botao(page, "Cancelar").click();
    await expect(page.locator(CAMPOS.titulo)).toHaveValue(
      "Revisão elétrica completa",
    );

    // Abrir outro arquivo pede confirmação.
    await abrir(page, fixture("valido-rascunho.json"));
    await expect(
      dialogo(page).getByRole("heading", {
        name: "Substituir o orçamento atual?",
      }),
    ).toBeVisible();
    await botao(page, "Cancelar").click();

    // Sair avisa.
    await page.reload();
    expect(avisos).toHaveLength(1);
  });

  test("logo depois de salvar, sair não avisa", async ({ page }) => {
    const avisos = registrarAvisos(page);
    await page.goto("/");
    await preencherCompleto(page);
    await salvar(page);
    await page.reload();
    expect(avisos).toHaveLength(0);
  });

  test("logo depois de abrir, sair não avisa", async ({ page }) => {
    const avisos = registrarAvisos(page);
    await page.goto("/");
    await page.locator(CAMPOS.clienteNome).fill("Cliente Atual");
    await abrir(page, fixture("valido-completo.json"));
    await dialogo(page).getByRole("button", { name: "Substituir" }).click();
    await expect(selo(page)).toHaveText("Salvo em arquivo");
    await page.reload();
    expect(avisos).toHaveLength(0);
  });
});
