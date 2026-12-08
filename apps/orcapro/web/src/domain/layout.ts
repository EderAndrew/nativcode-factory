import { pontosSuportados } from "./caracteres";
import {
  ASCENDENTE,
  DESCENDENTE,
  LARGURAS_REGULAR,
  LARGURAS_SEMIBOLD,
  UNIDADES_POR_EM,
} from "./metricas-inter";
import type { Peso } from "./tipos";

// Medidas do documento (contracts/documento.md). Tudo em mm, A4 retrato. A largura do
// texto vem da tabela de métricas da Inter do PDF (research §4), a mesma que o jsPDF
// usa, para a prévia, a impressão e o PDF quebrarem as linhas igual.

export const MM_POR_PONTO = 25.4 / 72;

export const PAGINA = { largura: 210, altura: 297 } as const;

/** Margens 16 mm laterais e no topo, 18 mm embaixo; rodapé nos últimos 8 mm da área. */
export const AREA = {
  esquerda: 16,
  direita: 194,
  topo: 16,
  base: 279,
  /** Limite do conteúdo acima do rodapé reservado. */
  limiteConteudo: 271,
} as const;

export const LARGURA_UTIL = AREA.direita - AREA.esquerda;

/** Folga na largura de cada coluna de texto (kerning da fonte da página, research §3). */
export const FOLGA = 0.015;

/** Altura de linha: 1,35 × tamanho. */
export const ALTURA_LINHA = 1.35;

export const CORES = {
  texto: "#292524",
  secundario: "#57534E",
  linha: "#E7E5E4",
  fundoTabela: "#F5F5F4",
} as const;

export interface EstiloTexto {
  /** Tamanho em pontos. */
  readonly tamanho: number;
  readonly peso: Peso;
  /** Espaçamento entre letras, em mm. */
  readonly espacamento?: number;
}

const ESPACAMENTO_ROTULO = 0.4 * MM_POR_PONTO;

export const ESTILOS = {
  corpo: { tamanho: 9, peso: "regular" },
  corpoForte: { tamanho: 9, peso: "semibold" },
  /** Rótulos em caixa alta. */
  rotulo: { tamanho: 7, peso: "semibold", espacamento: ESPACAMENTO_ROTULO },
  tituloDocumento: {
    tamanho: 8,
    peso: "semibold",
    espacamento: ESPACAMENTO_ROTULO,
  },
  numero: { tamanho: 16, peso: "semibold" },
  destaque: { tamanho: 15, peso: "semibold" },
  tituloProposta: { tamanho: 11, peso: "semibold" },
  total: { tamanho: 18, peso: "semibold" },
  rodape: { tamanho: 7, peso: "regular" },
  legenda: { tamanho: 7, peso: "regular" },
  compacto: { tamanho: 8, peso: "regular" },
} as const satisfies Record<string, EstiloTexto>;

/** Colunas da tabela de itens (x da borda esquerda e largura). */
export const COLUNAS = {
  descricao: { x: AREA.esquerda, largura: LARGURA_UTIL - 22 - 28 - 28 },
  quantidade: { x: AREA.direita - 78, largura: 22 },
  unitario: { x: AREA.direita - 56, largura: 28 },
  total: { x: AREA.direita - 28, largura: 28 },
} as const;

/** Tabela de larguras usada para medir (a da Inter do PDF por padrão). */
export interface Metricas {
  readonly unidadesPorEm: number;
  readonly regular: readonly number[];
  readonly semibold: readonly number[];
}

export const METRICAS_INTER: Metricas = {
  unidadesPorEm: UNIDADES_POR_EM,
  regular: LARGURAS_REGULAR,
  semibold: LARGURAS_SEMIBOLD,
};

const INDICE = new Map(pontosSuportados().map((p, i) => [p, i]));
/** Caractere fora da tabela (não deve ocorrer: a entrada é validada) mede como "?". */
const INDICE_RESERVA = INDICE.get(0x3f) ?? 0;

const tamanhoMm = (estilo: EstiloTexto) => estilo.tamanho * MM_POR_PONTO;

/** Largura do texto em mm, como o jsPDF a calcula (sem kerning), mais o espaçamento. */
export function larguraTexto(
  texto: string,
  estilo: EstiloTexto,
  metricas: Metricas = METRICAS_INTER,
): number {
  const tabela =
    estilo.peso === "semibold" ? metricas.semibold : metricas.regular;
  let unidades = 0;
  let caracteres = 0;
  for (const c of texto) {
    unidades +=
      tabela[INDICE.get(c.codePointAt(0) ?? 0) ?? INDICE_RESERVA] ?? 0;
    caracteres++;
  }
  return (
    (unidades / metricas.unidadesPorEm) * tamanhoMm(estilo) +
    (estilo.espacamento ?? 0) * caracteres
  );
}

/** Altura de uma linha de texto no estilo, em mm. */
export function alturaLinha(estilo: EstiloTexto): number {
  return tamanhoMm(estilo) * ALTURA_LINHA;
}

/** Distância do topo da linha até a linha de base, com o texto centrado na altura da linha. */
export function deslocamentoBase(estilo: EstiloTexto): number {
  const t = tamanhoMm(estilo);
  return (
    (t * ALTURA_LINHA - (ASCENDENTE + DESCENDENTE) * t) / 2 + ASCENDENTE * t
  );
}

/** Largura disponível para texto numa coluna, já descontada a folga. */
export function larguraDeTexto(largura: number): number {
  return largura * (1 - FOLGA);
}
