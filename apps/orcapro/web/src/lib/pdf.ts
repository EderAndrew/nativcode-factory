import type * as Layout from "../domain/layout";
import type {
  Elemento,
  OrcamentoDocumento,
  Pagina,
  Peso,
} from "../domain/tipos";

// Geração do PDF no dispositivo (FR-043–FR-047; research §5; contracts/documento.md,
// "PDF"). O jsPDF e as fontes só são baixados no primeiro pedido, da própria origem;
// nada sai do dispositivo. Cada `Pagina` de `paginar` vira uma página A4, com o texto
// nas coordenadas do modelo, sem quebrar linhas de novo: prévia, impressão e PDF
// desenham as mesmas linhas. A paginação (com as métricas) vem do chunk da prévia, por
// importação dinâmica: nada dela entra no JS inicial (research §22).

/** Altura do A4 em mm; o tipo a prende a `PAGINA.altura` (importação só de tipo). */
const ALTURA_A4: (typeof Layout.PAGINA)["altura"] = 297;

const FONTES = {
  regular: "/fontes/Inter-Regular.ttf",
  semibold: "/fontes/Inter-SemiBold.ttf",
} as const;

/** Tempo máximo de uma geração (FR-047, E33; research §5). */
export const LIMITE_GERACAO_MS = 20_000;

type JsPdfModulo = typeof import("jspdf");
type JsPdf = InstanceType<JsPdfModulo["jsPDF"]>;

let modulo: Promise<JsPdfModulo> | null = null;
let fontes: Promise<{ regular: string; semibold: string }> | null = null;

/** Importa o jsPDF sob demanda (chunk separado do carregamento inicial). */
function carregarJsPdf(): Promise<JsPdfModulo> {
  modulo ??= import("jspdf").catch((erro: unknown) => {
    modulo = null; // permite tentar de novo depois de uma falha de rede
    throw erro;
  });
  return modulo;
}

/**
 * Pré-carrega o chunk do jsPDF (primeiro `pointerenter`/`focus` de "Baixar PDF").
 * Só o código: as fontes ficam para o pedido. Uma falha aqui é ignorada; o pedido
 * tenta de novo e, se falhar, mostra a mensagem de falha.
 */
export function preCarregarPdf(): void {
  carregarJsPdf().catch(() => undefined);
}

function paraBase64(bytes: ArrayBuffer): string {
  const dados = new Uint8Array(bytes);
  let binario = "";
  const bloco = 0x8000;
  for (let i = 0; i < dados.length; i += bloco) {
    binario += String.fromCharCode(...dados.subarray(i, i + bloco));
  }
  return btoa(binario);
}

async function baixarFonte(url: string): Promise<string> {
  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error(`Fonte indisponível (${resposta.status}).`);
  return paraBase64(await resposta.arrayBuffer());
}

function carregarFontes(): Promise<{ regular: string; semibold: string }> {
  fontes ??= Promise.all([
    baixarFonte(FONTES.regular),
    baixarFonte(FONTES.semibold),
  ])
    .then(([regular, semibold]) => ({ regular, semibold }))
    .catch((erro: unknown) => {
      fontes = null;
      throw erro;
    });
  return fontes;
}

/**
 * Corre `promessa` contra o limite: passado `ms`, rejeita com "limite" (E33). O
 * resultado tardio da promessa original é ignorado por quem chamou (tentativa numerada).
 */
export function comLimite<T>(promessa: Promise<T>, ms: number): Promise<T> {
  let relogio: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_, rejeitar) => {
    relogio = setTimeout(
      () => rejeitar(new Error("A geração passou do limite de tempo.")),
      ms,
    );
  });
  return Promise.race([promessa, limite]).finally(() => clearTimeout(relogio));
}

const ESTILO_FONTE: Record<Peso, string> = {
  regular: "normal",
  semibold: "bold",
};

function desenhar(pdf: JsPdf, e: Elemento): void {
  switch (e.tipo) {
    case "texto":
      pdf.setFont("Inter", ESTILO_FONTE[e.peso]);
      pdf.setFontSize(e.tamanho);
      pdf.setTextColor(e.cor);
      // `x` já é a borda esquerda (alinhamento resolvido na paginação).
      pdf.text(e.texto, e.x, e.y, {
        baseline: "alphabetic",
        charSpace: e.espacamento,
      });
      return;
    case "linha":
      pdf.setDrawColor(e.cor);
      pdf.setLineWidth(e.espessura);
      pdf.line(e.x1, e.y1, e.x2, e.y2);
      return;
    case "retangulo":
      pdf.setFillColor(e.cor);
      pdf.rect(e.x, e.y, e.largura, e.altura, "F");
      return;
    case "imagem":
      pdf.addImage(e.dataUrl, "PNG", e.x, e.y, e.largura, e.altura);
      return;
  }
}

/** Desenha as páginas do modelo num PDF A4 retrato. */
function desenharPaginas(
  { jsPDF }: JsPdfModulo,
  { regular, semibold }: { regular: string; semibold: string },
  paginas: readonly Pagina[],
): Blob {
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  pdf.addFileToVFS("Inter-Regular.ttf", regular);
  pdf.addFont("Inter-Regular.ttf", "Inter", "normal");
  pdf.addFileToVFS("Inter-SemiBold.ttf", semibold);
  pdf.addFont("Inter-SemiBold.ttf", "Inter", "bold");
  // Metadados sem nome, documento nem valor (contracts/documento.md, "PDF").
  pdf.setProperties({ title: "Orçamento", creator: "OrçaPro" });

  paginas.forEach((pagina, i) => {
    if (i > 0) pdf.addPage("a4", "portrait");
    for (const elemento of pagina.elementos) desenhar(pdf, elemento);
  });

  // Última barreira: o número de páginas e o tamanho batem com o modelo. O jsPDF guarda
  // a altura do A4 com arredondamento (297,000… mm).
  const altura = pdf.internal.pageSize.getHeight();
  if (
    pdf.getNumberOfPages() !== paginas.length ||
    Math.abs(altura - ALTURA_A4) > 0.5
  ) {
    throw new Error("O PDF não corresponde ao modelo paginado.");
  }
  return pdf.output("blob");
}

/**
 * PDF do orçamento. Recusa o documento de exemplo (FR-036): os dados fictícios da
 * prévia nunca vão para o arquivo.
 */
export async function gerarPdf(documento: OrcamentoDocumento): Promise<Blob> {
  if (documento.exemplo) {
    throw new Error("O orçamento ainda é o exemplo.");
  }
  const [{ paginar }, jsPdf, fontesPdf] = await Promise.all([
    import("../domain/paginar"),
    carregarJsPdf(),
    carregarFontes(),
  ]);
  return desenharPaginas(jsPdf, fontesPdf, paginar(documento));
}
