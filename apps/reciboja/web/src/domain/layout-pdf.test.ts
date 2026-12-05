import { describe, expect, it } from "vitest";

import {
  AREA_UTIL,
  layoutPdf,
  quebrarLinhas,
  type Medidor,
  type Operacao,
} from "./layout-pdf";
import { estadoInicial, LIMITES, montarRecibo } from "./recibo";
import type { EstadoFormulario } from "./tipos";

// contracts/documento.md; research §6 e §8. Medidor falso conservador: cada caractere
// ocupa 0,62 em (a Inter fica abaixo disso em texto comum), mais largo que o real, para
// que "cabe em uma página" aqui implique caber no PDF. O PDF real é conferido na T036.

const PT_EM_MM = 25.4 / 72;
const medir: Medidor = (texto, estilo) =>
  [...texto].length * estilo.tamanho * PT_EM_MM * 0.62;

const HOJE = "2026-12-05";

function estado(mudancas: Partial<EstadoFormulario> = {}): EstadoFormulario {
  return {
    ...estadoInicial(HOJE),
    emitenteNome: "Estúdio Horizonte",
    pagadorNome: "Mariana Costa",
    valor: "850",
    formaPagamento: "pix",
    descricao: "Criação de identidade visual.",
    data: "2026-12-04",
    cidade: "Curitiba",
    uf: "PR",
    ...mudancas,
  };
}

const textos = (ops: readonly Operacao[]) =>
  ops.flatMap((op) => (op.tipo === "texto" ? [op] : []));

describe("quebrarLinhas", () => {
  const estilo = { tamanho: 10, peso: "regular" } as const;
  const larguraDe = (n: number) => n * 10 * PT_EM_MM * 0.62;

  it("quebra por palavras sem passar da largura", () => {
    const linhas = quebrarLinhas(
      "aaa bbb ccc ddd",
      larguraDe(8),
      medir,
      estilo,
    );
    expect(linhas).toEqual(["aaa bbb", "ccc ddd"]);
    for (const linha of linhas)
      expect(medir(linha, estilo)).toBeLessThanOrEqual(larguraDe(8));
  });

  it("preserva quebras de linha e linhas vazias", () => {
    expect(quebrarLinhas("um\n\ndois", 100, medir, estilo)).toEqual([
      "um",
      "",
      "dois",
    ]);
  });

  it("parte palavra maior que a largura", () => {
    expect(quebrarLinhas("abcdefghij", larguraDe(4), medir, estilo)).toEqual([
      "abcd",
      "efgh",
      "ij",
    ]);
  });

  it("não quebra no espaço não separável", () => {
    expect(quebrarLinhas("de R$ 850,00", larguraDe(9), medir, estilo)).toEqual([
      "de",
      "R$ 850,00",
    ]);
  });
});

describe("layoutPdf", () => {
  it("desenha os blocos na ordem de contracts/documento.md", () => {
    const { operacoes } = layoutPdf(
      montarRecibo(estado({ numero: "001" }), HOJE),
      medir,
    );
    const ordem = [...new Set(operacoes.map((op) => op.bloco))];
    expect(ordem).toEqual([
      "faixa",
      "cabecalho",
      "titulo",
      "localData",
      "valor",
      "partes",
      "declaracao",
      "referente",
      "assinatura",
    ]);
  });

  it("tem os textos do documento, com o número à direita", () => {
    const { operacoes } = layoutPdf(
      montarRecibo(estado({ numero: "001" }), HOJE),
      medir,
    );
    const todos = textos(operacoes).map((op) => op.texto);
    expect(todos).toEqual(
      expect.arrayContaining([
        "ESTÚDIO HORIZONTE",
        "Nº 001",
        "Recibo de pagamento",
        "Curitiba, PR · 4 de dezembro de 2026",
        "VALOR RECEBIDO",
        "R$ 850,00",
        "Oitocentos e cinquenta reais",
        "RECEBIDO DE",
        "EMITENTE",
        "REFERENTE A",
        "Forma de pagamento: Pix",
        "Assinatura do emitente",
      ]),
    );
    const numero = textos(operacoes).find((op) => op.texto === "Nº 001");
    expect(numero?.alinhamento).toBe("direita");
    expect(numero?.x).toBeCloseTo(AREA_UTIL.x + AREA_UTIL.largura);
  });

  it("nenhum texto passa da largura útil nem da margem inferior", () => {
    const { operacoes, alturaUsada } = layoutPdf(
      montarRecibo(estado(), HOJE),
      medir,
    );
    for (const op of textos(operacoes)) {
      const largura =
        medir(op.texto, op) + (op.espacamento ?? 0) * [...op.texto].length;
      const inicio =
        op.alinhamento === "direita"
          ? op.x - largura
          : op.alinhamento === "centro"
            ? op.x - largura / 2
            : op.x;
      expect(inicio).toBeGreaterThanOrEqual(AREA_UTIL.x - 0.01);
      expect(inicio + largura).toBeLessThanOrEqual(
        AREA_UTIL.x + AREA_UTIL.largura + 0.01,
      );
      expect(op.y).toBeLessThanOrEqual(AREA_UTIL.y + AREA_UTIL.altura);
    }
    expect(alturaUsada).toBeLessThanOrEqual(AREA_UTIL.altura);
  });

  it("com todos os campos no limite e logotipo de 48 × 20 mm cabe em uma página (E19)", () => {
    const longo = (n: number, base = "Mw ") =>
      base
        .repeat(Math.ceil(n / base.length))
        .slice(0, n)
        .trim()
        .padEnd(n, "M");
    const linhas = Array.from({ length: LIMITES.descricaoLinhas }, () =>
      longo(Math.floor(LIMITES.descricao / LIMITES.descricaoLinhas) - 1),
    );
    const doc = montarRecibo(
      estado({
        emitenteNome: longo(LIMITES.nome),
        pagadorNome: longo(LIMITES.nome),
        emitenteDocumento: "12.ABC.345/01DE-35",
        pagadorDocumento: "529.982.247-25",
        valor: "999.999.999,99",
        formaPagamento: "outros",
        formaOutros: longo(LIMITES.formaOutros),
        descricao: linhas.join("\n"),
        cidade: longo(LIMITES.cidade),
        numero: longo(LIMITES.numero),
        logotipo: {
          dataUrl: "data:image/png;base64,AA==",
          largura: 480,
          altura: 200,
          nome: "l.png",
        },
      }),
      HOJE,
    );
    expect(doc.exemplo).toBe(false);
    const { operacoes, alturaUsada } = layoutPdf(doc, medir);
    expect(alturaUsada).toBeLessThanOrEqual(AREA_UTIL.altura);
    for (const op of operacoes) {
      if (op.tipo === "texto")
        expect(op.y).toBeLessThanOrEqual(AREA_UTIL.y + AREA_UTIL.altura);
    }
    const imagem = operacoes.find((op) => op.tipo === "imagem");
    expect(imagem).toMatchObject({ largura: 48, altura: 20 });
  });

  it("logotipo alto fica contido em 48 × 20 mm, sem distorcer", () => {
    const doc = montarRecibo(
      estado({
        logotipo: {
          dataUrl: "data:image/png;base64,AA==",
          largura: 100,
          altura: 400,
          nome: "l.png",
        },
      }),
      HOJE,
    );
    const imagem = layoutPdf(doc, medir).operacoes.find(
      (op) => op.tipo === "imagem",
    );
    expect(imagem).toMatchObject({ altura: 20, largura: 5 });
  });

  it("sem número nem logotipo, nada disso é desenhado", () => {
    const { operacoes } = layoutPdf(montarRecibo(estado(), HOJE), medir);
    expect(operacoes.some((op) => op.tipo === "imagem")).toBe(false);
    expect(textos(operacoes).some((op) => op.texto.startsWith("Nº"))).toBe(
      false,
    );
  });
});
