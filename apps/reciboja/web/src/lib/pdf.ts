import {
  layoutPdf,
  PAGINA,
  type EstiloTexto,
  type Operacao,
} from "../domain/layout-pdf";
import type { ReciboDocumento } from "../domain/tipos";

// Geração do PDF no dispositivo (FR-045–FR-047; research §2, §14; ADR 0009). O jsPDF
// e as fontes só são baixados no primeiro pedido, da própria origem; nada sai do
// dispositivo. O texto vai como texto (selecionável) na Inter do subconjunto.

const FONTES = {
  regular: "/fontes/Inter-Regular.ttf",
  semibold: "/fontes/Inter-SemiBold.ttf",
} as const;

type JsPdfModulo = typeof import("jspdf");

let modulo: Promise<JsPdfModulo> | null = null;
let fontes: Promise<{ regular: string; semibold: string }> | null = null;

/** Importa o jsPDF sob demanda (chunk separado do carregamento inicial). */
export function carregarJsPdf(): Promise<JsPdfModulo> {
  modulo ??= import("jspdf").catch((erro: unknown) => {
    modulo = null; // permite tentar de novo depois de uma falha de rede
    throw erro;
  });
  return modulo;
}

/**
 * Pré-carrega o chunk do jsPDF (primeiro `pointerenter`/`focus` do botão; research §14).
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
 * Desenha o documento num PDF A4 retrato e devolve o arquivo. Só aceita documento sem
 * dado de exemplo (FR-041, FR-053).
 */
export async function gerarPdf(documento: ReciboDocumento): Promise<Blob> {
  if (documento.exemplo) {
    throw new Error("O recibo ainda tem dados de exemplo.");
  }
  const [{ jsPDF }, { regular, semibold }] = await Promise.all([
    carregarJsPdf(),
    carregarFontes(),
  ]);

  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  pdf.addFileToVFS("Inter-Regular.ttf", regular);
  pdf.addFont("Inter-Regular.ttf", "Inter", "normal");
  pdf.addFileToVFS("Inter-SemiBold.ttf", semibold);
  pdf.addFont("Inter-SemiBold.ttf", "Inter", "bold");
  // Metadados sem nome, documento nem valor (contracts/documento.md, "PDF").
  pdf.setProperties({ title: "Recibo de pagamento", creator: "ReciboJá" });

  const usarEstilo = (estilo: EstiloTexto) => {
    pdf.setFont("Inter", estilo.peso === "semibold" ? "bold" : "normal");
    pdf.setFontSize(estilo.tamanho);
  };
  const medir = (texto: string, estilo: EstiloTexto) => {
    usarEstilo(estilo);
    return pdf.getTextWidth(texto);
  };

  const { operacoes } = layoutPdf(documento, medir);
  for (const op of operacoes) desenhar(pdf, op, usarEstilo);

  // O layout já garante uma página (layoutPdf); conferido aqui como última barreira.
  // O jsPDF guarda a altura do A4 com arredondamento (297,000… mm).
  const altura = pdf.internal.pageSize.getHeight();
  if (pdf.getNumberOfPages() !== 1 || Math.abs(altura - PAGINA.altura) > 0.5) {
    throw new Error("O recibo não coube em uma página A4.");
  }
  return pdf.output("blob");
}

type JsPdf = InstanceType<JsPdfModulo["jsPDF"]>;

function desenhar(
  pdf: JsPdf,
  op: Operacao,
  usarEstilo: (estilo: EstiloTexto) => void,
): void {
  switch (op.tipo) {
    case "texto": {
      usarEstilo(op);
      pdf.setTextColor(op.cor);
      const alinhamento =
        op.alinhamento === "direita"
          ? "right"
          : op.alinhamento === "centro"
            ? "center"
            : "left";
      pdf.text(op.texto, op.x, op.y, {
        align: alinhamento,
        baseline: "alphabetic",
        charSpace: op.espacamento ?? 0,
      });
      return;
    }
    case "linha":
      pdf.setDrawColor(op.cor);
      pdf.setLineWidth(op.espessura);
      pdf.line(op.x1, op.y1, op.x2, op.y2);
      return;
    case "retangulo":
      if (op.preenchimento) pdf.setFillColor(op.preenchimento);
      if (op.borda) {
        pdf.setDrawColor(op.borda);
        pdf.setLineWidth(0.3);
      }
      pdf.roundedRect(
        op.x,
        op.y,
        op.largura,
        op.altura,
        op.borda ? 2 : 0,
        op.borda ? 2 : 0,
        op.preenchimento && op.borda ? "FD" : op.preenchimento ? "F" : "S",
      );
      return;
    case "imagem":
      pdf.addImage(op.dataUrl, "PNG", op.x, op.y, op.largura, op.altura);
      return;
  }
}
