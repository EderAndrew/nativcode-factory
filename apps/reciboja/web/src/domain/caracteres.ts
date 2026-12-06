// Caracteres que a fonte do documento (Inter Regular e SemiBold em `public/fontes/`)
// sabe desenhar. Gerado do `cmap` do subconjunto (T007, `validation.md`); se as fontes
// mudarem, gere de novo. Texto com caractere fora desta lista é recusado na entrada, em
// vez de sumir no PDF (spec E20, research §3).

/** Faixas inclusivas de pontos de código suportados, em ordem. */
export const FAIXAS_SUPORTADAS: readonly (readonly [number, number])[] = [
  [0x0020, 0x007e],
  [0x00a0, 0x00ac],
  [0x00ae, 0x0148],
  [0x014a, 0x017f],
  [0x2010, 0x2014],
  [0x2018, 0x201a],
  [0x201c, 0x201e],
  [0x2022, 0x2022],
  [0x2026, 0x2026],
];

/** `true` se a fonte do documento tem o caractere (um ponto de código). */
export function caractereSuportado(pontoDeCodigo: number): boolean {
  return FAIXAS_SUPORTADAS.some(
    ([inicio, fim]) => pontoDeCodigo >= inicio && pontoDeCodigo <= fim,
  );
}
