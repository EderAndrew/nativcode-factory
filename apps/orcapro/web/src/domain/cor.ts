import type { Leitura } from "./tipos";

// Cor de destaque do documento (research §15; FR-029, FR-030). Só `#RRGGBB`, nunca um
// valor CSS livre (research §23). A cor entra só no documento, nunca na interface.

export const COR_PADRAO = "#C2410C";
export const CONTRASTE_MINIMO = 4.5;
/** Proporção da cor na faixa do total (o resto é branco). */
const PROPORCAO_FAIXA = 0.08;

export const CORES_SUGERIDAS = [
  { hex: "#C2410C", nome: "Laranja (padrão)" },
  { hex: "#B91C1C", nome: "Vermelho" },
  { hex: "#BE123C", nome: "Carmim" },
  { hex: "#A21CAF", nome: "Magenta" },
  { hex: "#6D28D9", nome: "Roxo" },
  { hex: "#1D4ED8", nome: "Azul" },
  { hex: "#0F766E", nome: "Verde-petróleo" },
  { hex: "#334155", nome: "Grafite" },
] as const;

const HEX = /^#[0-9A-Fa-f]{6}$/;

function canais(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ];
}

const paraHex = (c: readonly number[]) =>
  `#${c
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;

/** Luminância relativa (WCAG 2.x). */
function luminancia(hex: string): number {
  const [r, g, b] = canais(hex).map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste WCAG entre duas cores `#RRGGBB`. */
export function contraste(a: string, b: string): number {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort(
    (x, y) => y - x,
  ) as [number, number];
  return (claro + 0.05) / (escuro + 0.05);
}

/** Faixa do total: a cor a 8% sobre o branco, como o navegador e o PDF a desenham. */
export function faixaDaCor(hex: string): string {
  return paraHex(
    canais(hex).map((v) => Math.round(255 + (v - 255) * PROPORCAO_FAIXA)),
  );
}

/** Aceita a cor se tiver 4,5:1 com o branco e com a faixa do total; em maiúsculas. */
export function aceitarCor(texto: string): Leitura<string> {
  if (!HEX.test(texto)) return { situacao: "invalido", erro: "formato" };
  const cor = texto.toUpperCase();
  if (
    contraste(cor, "#FFFFFF") < CONTRASTE_MINIMO ||
    contraste(cor, faixaDaCor(cor)) < CONTRASTE_MINIMO
  ) {
    return { situacao: "invalido", erro: "contraste" };
  }
  return { situacao: "valido", valor: cor };
}
