// Aritmética inteira (research §3, contracts/dominio.md "Aritmética"). Toda divisão é por
// quociente e resto: `a % b` e `(a − resto) / b` são exatos para inteiros seguros, então
// nenhum resultado depende de arredondamento de ponto flutuante.

function exigirInteiros(...valores: number[]): void {
  for (const v of valores) {
    if (!Number.isSafeInteger(v)) {
      throw new RangeError(`Esperado um inteiro seguro, recebido ${v}`);
    }
  }
}

function exigirDivisor(b: number): void {
  if (b <= 0) throw new RangeError(`Divisor deve ser positivo: ${b}`);
}

function quocienteEResto(a: number, b: number): [number, number] {
  const resto = a % b;
  return [(a - resto) / b, resto];
}

/** ⌊(2a + b) / 2b⌋: a ÷ b arredondado ao inteiro mais próximo, metade para cima. */
export function dividirMeioParaCima(a: number, b: number): number {
  exigirInteiros(a, b);
  exigirDivisor(b);
  if (a < 0) throw new RangeError(`Dividendo deve ser ≥ 0: ${a}`);
  const [q, resto] = quocienteEResto(a, b);
  return resto >= b - resto ? q + 1 : q;
}

/** a ÷ b ao inteiro mais próximo, metade se afastando do zero; nunca −0. */
export function dividirMeioLongeDoZero(a: number, b: number): number {
  exigirInteiros(a, b);
  exigirDivisor(b);
  const modulo = dividirMeioParaCima(Math.abs(a), b);
  return a < 0 && modulo !== 0 ? -modulo : modulo;
}

/** ⌈a / b⌉. */
export function dividirTeto(a: number, b: number): number {
  exigirInteiros(a, b);
  exigirDivisor(b);
  if (a < 0) throw new RangeError(`Dividendo deve ser ≥ 0: ${a}`);
  const [q, resto] = quocienteEResto(a, b);
  return resto > 0 ? q + 1 : q;
}

/** Linha de um percentual: preço (centavos) × pontos-base ÷ 10.000, meio para cima. */
export function linha(preco: number, pontosBase: number): number {
  exigirInteiros(preco, pontosBase);
  return dividirMeioParaCima(preco * pontosBase, 10000);
}
