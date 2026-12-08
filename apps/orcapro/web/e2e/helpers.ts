import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

/**
 * axe-core sem violações WCAG 2.0/2.1/2.2 A e AA, inclusive `target-size` (WCAG 2.2).
 * Configuração única, usada por todos os E2E de acessibilidade do OrçaPro.
 */
export async function verificarAcessibilidade(page: Page): Promise<void> {
  // Audita a tela parada: no meio da abertura de uma seção, o conteúdo ainda recortado
  // fica sob o resumo da seção seguinte e o `target-size` o acusaria como encoberto.
  await esperarAnimacoes(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations).toEqual([]);
}

/**
 * Espera o fim das animações e transições dos elementos renderizados. As de elementos
 * fora da renderização (seção fechada, com `content-visibility: hidden`, ou a barra do
 * celular oculta) nunca avançam e não afetam o axe: esperar por elas travaria o teste
 * (por exemplo, as transições de cor da troca de tema).
 */
export async function esperarAnimacoes(page: Page): Promise<void> {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => {
          const alvo = (a.effect as KeyframeEffect | null)?.target;
          return !alvo || alvo.checkVisibility();
        })
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
}

/** Campos de identificador fixo (contracts/ui.md, "Seções"). */
export const CAMPOS = {
  fornecedorNome: "#fornecedor-nome",
  fornecedorNomeFantasia: "#fornecedor-nome-fantasia",
  fornecedorDocumento: "#fornecedor-documento",
  fornecedorTelefone: "#fornecedor-telefone",
  fornecedorEmail: "#fornecedor-email",
  fornecedorEndereco: "#fornecedor-endereco",
  clienteNome: "#cliente-nome",
  clienteDocumento: "#cliente-documento",
  clienteTelefone: "#cliente-telefone",
  clienteEmail: "#cliente-email",
  clienteEndereco: "#cliente-endereco",
  numero: "#identificacao-numero",
  titulo: "#identificacao-titulo",
  emissao: "#identificacao-emissao",
  validade: "#identificacao-validade",
  vencimento: "#identificacao-vencimento",
} as const;

/** Nomes das sete seções, na ordem de FR-008. */
export const SECOES = [
  "Dados do fornecedor",
  "Dados do cliente",
  "Identificação do orçamento",
  "Produtos e serviços",
  "Descontos e despesas adicionais",
  "Condições comerciais",
  "Personalização",
] as const;

/** O `<details>` da seção, pelo nome no `<summary>`. */
export function secao(page: Page, nome: (typeof SECOES)[number]): Locator {
  return page.locator("details").filter({
    has: page.locator(":scope > summary", { hasText: nome }),
  });
}

/** O grupo de campos do item N (1, 2, …) da lista de itens. */
export function item(page: Page, n: number): Locator {
  return page
    .getByRole("list", { name: "Itens do orçamento" })
    .getByRole("group", { name: `Item ${n}`, exact: true });
}

/** Preenche os obrigatórios e um item com dados fictícios válidos. */
export async function preencherObrigatorios(page: Page): Promise<void> {
  await page.locator(CAMPOS.fornecedorNome).fill("Conceição Reformas Ltda.");
  await page.locator(CAMPOS.clienteNome).fill("Mário Araújo");
  const primeiro = item(page, 1);
  await primeiro
    .getByLabel("Descrição", { exact: true })
    .fill("Instalação elétrica — revisão");
  await primeiro.getByLabel("Unidade", { exact: true }).fill("h");
  await primeiro.getByLabel("Quantidade", { exact: true }).fill("2,5");
  await primeiro.getByLabel("Valor unitário", { exact: true }).fill("120,00");
}

/** Região de anúncios (uma por página). */
export const anuncio = (page: Page): Locator => page.locator("#anuncio");

/**
 * Texto de um PDF, extraído com `pdfjs-dist`: o de todas as páginas, o de cada página e
 * o número de páginas. Itens separados por espaço; quebras de linha não são preservadas.
 */
export async function lerPdf(bytes: Uint8Array): Promise<{
  readonly paginas: number;
  readonly texto: string;
  readonly porPagina: readonly string[];
}> {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const tarefa = getDocument({ data: new Uint8Array(bytes) });
  const pdf = await tarefa.promise;
  const porPagina: string[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const pagina = await pdf.getPage(n);
    const { items } = await pagina.getTextContent();
    const partes: string[] = [];
    for (const it of items) if ("str" in it) partes.push(it.str);
    porPagina.push(partes.join(" "));
  }
  const paginas = pdf.numPages;
  await tarefa.destroy();
  return { paginas, texto: porPagina.join(" "), porPagina };
}

/** Data local do navegador (`AAAA-MM-DD`), como o app calcula "hoje". */
export async function hojeNoNavegador(page: Page): Promise<string> {
  return page.evaluate(() => {
    const d = new Date();
    const dois = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
  });
}

/** Segura as fontes do PDF até `liberar()`, para observar o estado "gerando". */
export async function segurarFontes(page: Page): Promise<() => void> {
  let liberar!: () => void;
  const liberado = new Promise<void>((r) => (liberar = r));
  await page.route("**/fontes/**", async (rota) => {
    await liberado;
    await rota.continue().catch(() => undefined);
  });
  return liberar;
}

/** Conta os downloads da página a partir de agora. */
export function contarDownloads(page: Page): () => number {
  let n = 0;
  page.on("download", () => n++);
  return () => n;
}
