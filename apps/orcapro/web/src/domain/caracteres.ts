// Caracteres que a fonte do documento (Inter Regular e SemiBold em `public/fontes/`)
// sabe desenhar. As fontes são o mesmo subconjunto Latin do ReciboJá (SHA-256 iguais,
// `validation.md`, T006), então as faixas são as mesmas que ele derivou do `cmap`
// (spec 006, T007), reescritas aqui sem importar código de outro produto (research §4).
// Texto com caractere fora desta lista é recusado na entrada e no arquivo aberto, em vez
// de sumir no PDF (spec E20). Se as fontes mudarem, derive as faixas de novo e rode
// `pnpm --filter @nativcode/orcapro-web metricas`.

/** Faixas inclusivas de pontos de código suportados, em ordem crescente. */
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

/** Todos os pontos de código suportados, em ordem crescente. */
export function pontosSuportados(): number[] {
  const pontos: number[] = [];
  for (const [inicio, fim] of FAIXAS_SUPORTADAS) {
    for (let p = inicio; p <= fim; p++) pontos.push(p);
  }
  return pontos;
}
