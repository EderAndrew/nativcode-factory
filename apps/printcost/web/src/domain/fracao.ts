import type { Fracao } from "./tipos";

// Aritmética exata em frações de `bigint` (research §3; contracts/dominio.md, "Frações").

function mdc(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}

/** Fração reduzida, com o sinal no numerador. `d = 0` lança (nunca chega da interface). */
export function fracao(n: bigint, d: bigint): Fracao {
  if (d === 0n) throw new RangeError("denominador zero");
  const sinal = d < 0n ? -1n : 1n;
  const g = mdc(n, d) || 1n;
  return { n: (sinal * n) / g, d: (sinal * d) / g };
}

export const ZERO: Fracao = { n: 0n, d: 1n };

export function inteiro(n: bigint): Fracao {
  return { n, d: 1n };
}

export function somar(a: Fracao, b: Fracao): Fracao {
  return fracao(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function multiplicar(a: Fracao, b: Fracao): Fracao {
  return fracao(a.n * b.n, a.d * b.d);
}

export function dividir(a: Fracao, b: Fracao): Fracao {
  return fracao(a.n * b.d, a.d * b.n);
}

/** -1, 0 ou 1. */
export function comparar(a: Fracao, b: Fracao): -1 | 0 | 1 {
  const x = a.n * b.d;
  const y = b.n * a.d;
  return x < y ? -1 : x > y ? 1 : 0;
}

/** Arredonda `f ≥ 0` meio para cima; devolve o inteiro na escala `10^casas`. */
export function arredondar(f: Fracao, casas: number): bigint {
  const escala = 10n ** BigInt(casas);
  return (2n * f.n * escala + f.d) / (2n * f.d);
}

/** Menor inteiro de centavos ≥ `f` (`f ≥ 0`, em reais). */
export function tetoCentavos(f: Fracao): bigint {
  const n = f.n * 100n;
  return (n + f.d - 1n) / f.d;
}
