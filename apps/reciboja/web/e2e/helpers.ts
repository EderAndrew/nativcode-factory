import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/**
 * axe-core sem violações WCAG 2.0/2.1/2.2 A e AA, inclusive `target-size` (WCAG 2.2,
 * NFR-010). Configuração única, usada por todos os E2E de acessibilidade.
 */
export async function verificarAcessibilidade(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations).toEqual([]);
}

/** Seletor de cada campo (contracts/ui.md, "Campos"). */
export const CAMPOS = {
  emitenteNome: "#emitente-nome",
  emitenteDocumento: "#emitente-documento",
  pagadorNome: "#pagador-nome",
  pagadorDocumento: "#pagador-documento",
  valor: "#valor",
  formaPagamento: "#forma-pagamento",
  formaOutros: "#forma-outros",
  descricao: "#descricao",
  data: "#data",
  cidade: "#cidade",
  uf: "#uf",
  numero: "#numero",
} as const;

/** Preenche os obrigatórios com dados fictícios válidos. */
export async function preencherObrigatorios(
  page: Page,
  mudancas: Partial<Record<"valor" | "descricao", string>> = {},
): Promise<void> {
  await page.locator(CAMPOS.emitenteNome).fill("João da Silva");
  await page.locator(CAMPOS.pagadorNome).fill("Maria Oliveira");
  await page.locator(CAMPOS.valor).fill(mudancas.valor ?? "850");
  await page.locator(CAMPOS.formaPagamento).selectOption("pix");
  await page
    .locator(CAMPOS.descricao)
    .fill(mudancas.descricao ?? "Serviços de manutenção");
  await page.locator(CAMPOS.cidade).fill("São Paulo");
  await page.locator(CAMPOS.uf).selectOption("SP");
}

/**
 * Texto de todas as páginas de um PDF, na ordem do conteúdo, extraído com `pdfjs-dist`
 * (research §20). Itens separados por espaço; quebras de linha não são preservadas.
 */
export async function textoDoPdf(bytes: Uint8Array): Promise<string> {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const tarefa = getDocument({ data: new Uint8Array(bytes) });
  const pdf = await tarefa.promise;
  const partes: string[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const pagina = await pdf.getPage(n);
    const { items } = await pagina.getTextContent();
    for (const it of items) if ("str" in it) partes.push(it.str);
  }
  await tarefa.destroy();
  return partes.join(" ");
}

/**
 * Imagens desenhadas na primeira página de um PDF, com o tamanho em mm, lido da matriz
 * de transformação em vigor no `Do` (o jsPDF desenha cada imagem com `q … cm /I Do Q`).
 */
export async function imagensDoPdf(
  bytes: Uint8Array,
): Promise<{ largura: number; altura: number }[]> {
  const { getDocument, OPS } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const tarefa = getDocument({ data: new Uint8Array(bytes) });
  const pagina = await (await tarefa.promise).getPage(1);
  const { fnArray, argsArray } = await pagina.getOperatorList();
  const PT_EM_MM = 25.4 / 72;
  const imagens: { largura: number; altura: number }[] = [];
  let matriz = [1, 0, 0, 1, 0, 0];
  const pilha: number[][] = [];
  fnArray.forEach((fn, i) => {
    if (fn === OPS.save) pilha.push(matriz);
    else if (fn === OPS.restore) matriz = pilha.pop() ?? [1, 0, 0, 1, 0, 0];
    else if (fn === OPS.transform) {
      const [a, b, c, d, e, f] = argsArray[i] as number[];
      const [A, B, C, D, E, F] = matriz as [
        number,
        number,
        number,
        number,
        number,
        number,
      ];
      matriz = [
        a! * A + b! * C,
        a! * B + b! * D,
        c! * A + d! * C,
        c! * B + d! * D,
        e! * A + f! * C + E,
        e! * B + f! * D + F,
      ];
    } else if (fn === OPS.paintImageXObject) {
      imagens.push({
        largura: Math.hypot(matriz[0]!, matriz[1]!) * PT_EM_MM,
        altura: Math.hypot(matriz[2]!, matriz[3]!) * PT_EM_MM,
      });
    }
  });
  await tarefa.destroy();
  return imagens;
}

/** Data local do navegador (`AAAA-MM-DD`), como o app calcula "hoje". */
export async function hojeNoNavegador(page: Page): Promise<string> {
  return page.evaluate(() => {
    const d = new Date();
    const dois = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
  });
}
