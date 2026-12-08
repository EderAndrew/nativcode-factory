import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { documentoDaPrevia } from "../domain/documento-previa";
import { estadoInicial, montarOrcamento, novoItem } from "../domain/orcamento";
import { paginar } from "../domain/paginar";
import type {
  EstadoFormulario,
  OrcamentoDocumento,
  Pagina,
} from "../domain/tipos";
import { comLimite, gerarPdf } from "./pdf";

// T035 (US1; FR-040, FR-043; contracts/documento.md, "PDF"). O PDF real, com o jsPDF e
// as fontes do subconjunto em `public/fontes/`, lido de volta com `pdfjs-dist` e
// comparado, página a página, com o modelo de `paginar`. Dados fictícios.

const PUBLICO = fileURLToPath(new URL("../../public", import.meta.url));
const HOJE = "2026-12-07";
let contador = 0;
const novoId = () => `id-${++contador}`;

beforeAll(() => {
  // No navegador, `fetch("/fontes/…")` vem da própria origem; aqui, do disco.
  vi.stubGlobal("fetch", async (url: string) => {
    const bytes = await readFile(`${PUBLICO}${url}`);
    return new Response(bytes);
  });
});
afterAll(() => vi.unstubAllGlobals());

function estado(itens: number): EstadoFormulario {
  const base = estadoInicial(HOJE, novoId);
  return {
    ...base,
    fornecedor: {
      ...base.fornecedor,
      nome: "Conceição Reformas Ltda.",
      documento: "52998224725",
      telefone: "11999991234",
    },
    cliente: { ...base.cliente, nome: "Mário Araújo" },
    identificacao: { ...base.identificacao, numero: "ORC-001" },
    itens: Array.from({ length: itens }, (_, i) => ({
      ...novoItem(novoId()),
      descricao: `Instalação elétrica nº ${i + 1} — revisão e manutenção`,
      unidade: "h",
      quantidade: "2,5",
      valorUnitario: "120,00",
    })),
  };
}

function montar(e: EstadoFormulario): OrcamentoDocumento {
  const r = montarOrcamento(e);
  if (!("documento" in r)) throw new Error(JSON.stringify(r.erros));
  return r.documento;
}

/** Menor número de itens que gera `paginas` páginas (o modelo é determinístico). */
function itensPara(paginas: number): number {
  for (let n = 1; n <= 100; n++) {
    if (paginar(montar(estado(n))).length === paginas) return n;
  }
  throw new Error(`Nenhum orçamento com ${paginas} páginas.`);
}

interface Lido {
  readonly paginas: readonly {
    readonly largura: number;
    readonly altura: number;
    readonly texto: string;
  }[];
  readonly metadados: string;
}

async function ler(arquivo: Blob): Promise<Lido> {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  expect(new TextDecoder().decode(bytes.subarray(0, 5))).toBe("%PDF-");
  const tarefa = getDocument({ data: bytes });
  const pdf = await tarefa.promise;
  const paginas = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const pagina = await pdf.getPage(n);
    const [, , largura, altura] = pagina.view as [
      number,
      number,
      number,
      number,
    ];
    const { items } = await pagina.getTextContent();
    const texto = items.map((it) => ("str" in it ? it.str : "")).join("");
    paginas.push({ largura, altura, texto });
  }
  const { info, metadata } = await pdf.getMetadata();
  const metadados = JSON.stringify({
    info,
    xmp: (metadata?.getRaw() as unknown) ?? null,
  });
  await tarefa.destroy();
  return { paginas, metadados };
}

// Rótulos com espaçamento entre letras saem do pdfjs com espaços entre os caracteres
// (como no ReciboJá): a comparação é feita sem espaços.
const compacto = (t: string) => t.replace(/\s+/g, "");
const textoDoModelo = (p: Pagina) =>
  compacto(
    p.elementos.map((e) => (e.tipo === "texto" ? e.texto : "")).join(""),
  );

async function conferir(itens: number, paginasEsperadas: number) {
  const documento = montar(estado(itens));
  const modelo = paginar(documento);
  expect(modelo).toHaveLength(paginasEsperadas);

  const lido = await ler(await gerarPdf(documento));
  expect(lido.paginas).toHaveLength(modelo.length);
  lido.paginas.forEach((pagina, i) => {
    expect(Math.round(pagina.largura)).toBe(595);
    expect(Math.round(pagina.altura)).toBe(842);
    expect(compacto(pagina.texto)).toBe(textoDoModelo(modelo[i] as Pagina));
    expect(pagina.texto).toContain(`Página ${i + 1} de ${modelo.length}`);
  });
  return lido;
}

describe("gerarPdf", () => {
  it("1 página: A4, texto igual ao modelo, acentos e contas", async () => {
    const lido = await conferir(1, 1);
    const texto = lido.paginas[0]?.texto ?? "";
    for (const trecho of [
      "Conceição Reformas Ltda.",
      "CPF 529.982.247-25",
      "(11) 99999-1234",
      "Mário Araújo",
      "ORC-001",
      "Instalação elétrica nº 1 — revisão e manutenção",
      "2,5 h",
      "R$ 120,00",
      "R$ 300,00",
      "07/12/2026",
      "22/12/2026",
      "Criado com OrçaPro",
    ]) {
      expect(texto).toContain(trecho);
    }
    expect(compacto(texto)).toContain("VALORTOTAL");
  });

  it("3 páginas: cada página igual ao modelo, com “Página X de Y”", async () => {
    await conferir(itensPara(3), 3);
  });

  it("metadados sem nome, documento nem valor", async () => {
    const { metadados } = await conferir(1, 1);
    expect(metadados).toContain("Orçamento");
    expect(metadados).toContain("OrçaPro");
    for (const dado of [
      "Conceição",
      "Mário",
      "529.982",
      "52998224725",
      "99999",
      "ORC-001",
      // Valores com a vírgula: só dígitos coincidiriam com a data de criação.
      "120,00",
      "300,00",
      "Instalação",
    ]) {
      expect(metadados).not.toContain(dado);
    }
  });

  it("recusa o documento de exemplo", async () => {
    const exemplo = documentoDaPrevia(estadoInicial(HOJE, novoId), HOJE);
    expect(exemplo.exemplo).toBe(true);
    await expect(gerarPdf(exemplo)).rejects.toThrow("exemplo");
  });
});

describe("comLimite", () => {
  it("devolve o resultado dentro do limite", async () => {
    await expect(comLimite(Promise.resolve(7), 1000)).resolves.toBe(7);
  });

  it("falha quando o limite passa (E33)", async () => {
    vi.useFakeTimers();
    try {
      const nunca = new Promise<never>(() => undefined);
      const corrida = comLimite(nunca, 20_000);
      const conferido = expect(corrida).rejects.toThrow("limite");
      await vi.advanceTimersByTimeAsync(20_000);
      await conferido;
    } finally {
      vi.useRealTimers();
    }
  });
});
