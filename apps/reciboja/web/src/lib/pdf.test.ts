import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import {
  estadoInicial,
  LIMITES,
  montarRecibo,
  EXEMPLOS,
} from "../domain/recibo";
import type { EstadoFormulario } from "../domain/tipos";
import { gerarPdf } from "./pdf";

// T036 (US4; FR-045–FR-047, FR-053; contracts/documento.md "PDF"). O PDF real, com o
// jsPDF e as fontes do subconjunto em `public/fontes/`, lido de volta com `pdfjs-dist`.
// Dados fictícios.

const semEspaco = (t: string) => t.replace(/\s+/g, "");
const PUBLICO = fileURLToPath(new URL("../../public", import.meta.url));
const HOJE = "2026-12-05";

beforeAll(() => {
  // No navegador, `fetch("/fontes/…")` vem da própria origem; aqui, do disco.
  vi.stubGlobal("fetch", async (url: string) => {
    const bytes = await readFile(`${PUBLICO}${url}`);
    return new Response(bytes);
  });
});
afterAll(() => vi.unstubAllGlobals());

function estado(mudancas: Partial<EstadoFormulario> = {}): EstadoFormulario {
  return {
    ...estadoInicial(HOJE),
    emitenteNome: "José Conceição",
    pagadorNome: "Maria Oliveira",
    valor: "850",
    formaPagamento: "pix",
    descricao: "Serviços de manutenção elétrica.",
    data: "2026-12-04",
    cidade: "São Paulo",
    uf: "SP",
    ...mudancas,
  };
}

interface Lido {
  readonly paginas: number;
  readonly largura: number;
  readonly altura: number;
  readonly texto: string;
  readonly metadados: string;
}

async function ler(arquivo: Blob): Promise<Lido> {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  expect(new TextDecoder().decode(bytes.subarray(0, 5))).toBe("%PDF-");
  const tarefa = getDocument({ data: bytes });
  const pdf = await tarefa.promise;
  const pagina = await pdf.getPage(1);
  const [, , largura, altura] = pagina.view as [number, number, number, number];
  const { items } = await pagina.getTextContent();
  const texto = items.map((it) => ("str" in it ? it.str : "")).join(" ");
  const { info, metadata } = await pdf.getMetadata();
  const metadados = JSON.stringify({
    info,
    xmp: (metadata?.getRaw() as unknown) ?? null,
  });
  const lido = { paginas: pdf.numPages, largura, altura, texto, metadados };
  await tarefa.destroy();
  return lido;
}

/** Exemplos que não coincidem com os dados do teste (forma "Pix" e UF são escolhas). */
function textosDeExemplo(): string[] {
  const { emitente, pagador, descricao, cidade } = EXEMPLOS;
  return [emitente, emitente.toUpperCase(), pagador, descricao, cidade];
}

describe("gerarPdf", () => {
  it("recibo mínimo: 1 página A4, texto selecionável com acentos, sem exemplos", async () => {
    const doc = montarRecibo(estado({ numero: "001" }), HOJE);
    const lido = await ler(await gerarPdf(doc));

    expect(lido.paginas).toBe(1);
    expect(Math.round(lido.largura)).toBe(595);
    expect(Math.round(lido.altura)).toBe(842);

    // Cabeçalho e rótulos têm espaçamento entre letras: o pdfjs devolve um espaço entre
    // cada caractere (research §6), então esses são comparados sem espaços.
    const compacto = semEspaco(lido.texto);
    for (const trecho of [
      "JOSÉCONCEIÇÃO",
      "Nº001",
      "VALORRECEBIDO",
      "RECEBIDODE",
    ]) {
      expect(compacto).toContain(trecho);
    }
    for (const trecho of [
      "José Conceição",
      "Recibo de pagamento",
      "São Paulo, SP · 4 de dezembro de 2026",
      "R$ 850,00",
      "Oitocentos e cinquenta reais",
      "Serviços de manutenção elétrica.",
      "Forma de pagamento: Pix",
    ]) {
      expect(lido.texto).toContain(trecho);
    }
    for (const c of ["ç", "ã", "é", "º", "·"]) expect(lido.texto).toContain(c);
    for (const exemplo of textosDeExemplo()) {
      expect(lido.texto).not.toContain(exemplo);
    }
  });

  it("metadados sem nome, documento nem valor", async () => {
    const doc = montarRecibo(
      estado({
        emitenteDocumento: "529.982.247-25",
        pagadorDocumento: "12.ABC.345/01DE-35",
      }),
      HOJE,
    );
    const { metadados } = await ler(await gerarPdf(doc));
    expect(metadados).toContain("Recibo de pagamento");
    expect(metadados).toContain("ReciboJá");
    for (const dado of [
      "José",
      "JOSÉ",
      "Maria",
      "529",
      "982",
      "ABC",
      "850",
      "Oitocentos",
      "manutenção",
      "São Paulo",
    ]) {
      expect(metadados).not.toContain(dado);
    }
  });

  it("todos os campos no limite: continua em 1 página A4, nada cortado (E19)", async () => {
    const longo = (n: number, base = "Ação mw ") =>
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
      }),
      HOJE,
    );
    expect(doc.exemplo).toBe(false);
    const lido = await ler(await gerarPdf(doc));

    expect(lido.paginas).toBe(1);
    expect(Math.round(lido.largura)).toBe(595);
    expect(Math.round(lido.altura)).toBe(842);
    expect(lido.texto).toContain("R$ 999.999.999,99");
    expect(lido.texto).toContain("Novecentos e noventa e nove milhões");
    expect(lido.texto).toContain("CNPJ 12.ABC.345/01DE-35");
    expect(lido.texto).toContain("CPF 529.982.247-25");
    expect(lido.texto).toContain("Assinatura do emitente");
  });

  it("recusa documento com dados de exemplo", async () => {
    await expect(
      gerarPdf(montarRecibo(estadoInicial(HOJE), HOJE)),
    ).rejects.toThrow("exemplo");
  });
});
