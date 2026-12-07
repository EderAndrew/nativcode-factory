import { readFileSync } from "node:fs";

import { jsPDF } from "jspdf";
import { describe, expect, it } from "vitest";

import { caractereSuportado, pontosSuportados } from "./caracteres";
import {
  FATOR_ALTURA_LINHA,
  LARGURAS_REGULAR,
  LARGURAS_SEMIBOLD,
  UNIDADES_POR_EM,
} from "./metricas-inter";

// research §4: a tabela gerada tem de bater com o jsPDF que desenha o PDF. Se as fontes
// de `public/fontes/` mudarem sem `pnpm metricas`, este teste falha.

const PESOS = [
  { arquivo: "Inter-Regular.ttf", estilo: "normal", tabela: LARGURAS_REGULAR },
  { arquivo: "Inter-SemiBold.ttf", estilo: "bold", tabela: LARGURAS_SEMIBOLD },
] as const;

const AMOSTRAS = [
  "Orçamento nº 2026-001",
  "Instalação elétrica — quadro de distribuição",
  "R$ 4.465,00",
  "Ação, coração, pão, avó, irmã, Über, ½ “aspas” ‘simples’…",
  "WWWWWWWWWW iiiiiiiiii 0123456789",
  "Página 1 de 3",
];

const MM_POR_PONTO = 25.4 / 72;
const pontos = pontosSuportados();
const indice = new Map(pontos.map((p, i) => [p, i]));

function documento(arquivo: string, estilo: string): jsPDF {
  const url = new URL(`../../public/fontes/${arquivo}`, import.meta.url);
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.addFileToVFS(arquivo, readFileSync(url).toString("base64"));
  doc.addFont(arquivo, "Inter", estilo);
  doc.setFont("Inter", estilo);
  return doc;
}

/** Largura em mm calculada só pela tabela, como a paginação fará. */
function larguraPelaTabela(
  texto: string,
  tabela: readonly number[],
  tamanhoPt: number,
): number {
  let unidades = 0;
  for (const caractere of texto) {
    const i = indice.get(caractere.codePointAt(0) ?? -1);
    if (i === undefined) throw new Error(`fora da tabela: ${caractere}`);
    unidades += tabela[i] ?? 0;
  }
  return (unidades / UNIDADES_POR_EM) * tamanhoPt * MM_POR_PONTO;
}

describe("metricas-inter", () => {
  it("tem uma largura por caractere suportado em cada peso", () => {
    expect(pontos).toHaveLength(330);
    expect(LARGURAS_REGULAR).toHaveLength(pontos.length);
    expect(LARGURAS_SEMIBOLD).toHaveLength(pontos.length);
    expect(pontos.every(caractereSuportado)).toBe(true);
  });

  for (const peso of PESOS) {
    describe(peso.arquivo, () => {
      const doc = documento(peso.arquivo, peso.estilo);

      it("bate com getStringUnitWidth do jsPDF em todos os caracteres", () => {
        const doJsPdf = pontos.map(
          (p) =>
            doc.getStringUnitWidth(String.fromCodePoint(p)) * UNIDADES_POR_EM,
        );
        expect(peso.tabela).toEqual(doJsPdf);
      });

      it.each([8, 9, 10, 18])(
        "bate com getTextWidth do jsPDF nas amostras a %i pt",
        (tamanho) => {
          doc.setFontSize(tamanho);
          for (const texto of AMOSTRAS) {
            expect(larguraPelaTabela(texto, peso.tabela, tamanho)).toBeCloseTo(
              doc.getTextWidth(texto),
              9,
            );
          }
        },
      );

      it("usa o mesmo fator de altura de linha do jsPDF", () => {
        expect(FATOR_ALTURA_LINHA).toBe(doc.getLineHeightFactor());
      });
    });
  }
});
