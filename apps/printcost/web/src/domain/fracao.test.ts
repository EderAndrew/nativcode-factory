import { describe, expect, it } from "vitest";

import {
  arredondar,
  comparar,
  dividir,
  fracao,
  multiplicar,
  somar,
  tetoCentavos,
} from "./fracao";

// T008 — contracts/dominio.md, "Frações".
describe("fracao", () => {
  it("reduz e normaliza o sinal", () => {
    expect(fracao(6n, 8n)).toEqual({ n: 3n, d: 4n });
    expect(fracao(3n, -6n)).toEqual({ n: -1n, d: 2n });
    expect(fracao(0n, 5n)).toEqual({ n: 0n, d: 1n });
  });

  it("lança com denominador zero", () => {
    expect(() => fracao(1n, 0n)).toThrow();
  });

  it("soma, multiplica e divide exatamente", () => {
    expect(somar(fracao(1n, 3n), fracao(1n, 6n))).toEqual({ n: 1n, d: 2n });
    expect(multiplicar(fracao(2n, 3n), fracao(9n, 4n))).toEqual({
      n: 3n,
      d: 2n,
    });
    expect(dividir(fracao(1n, 2n), fracao(1n, 4n))).toEqual({ n: 2n, d: 1n });
    expect(() => dividir(fracao(1n, 2n), fracao(0n, 1n))).toThrow();
  });

  it("compara", () => {
    expect(comparar(fracao(1n, 3n), fracao(1n, 2n))).toBe(-1);
    expect(comparar(fracao(2n, 4n), fracao(1n, 2n))).toBe(0);
    expect(comparar(fracao(3n, 4n), fracao(1n, 2n))).toBe(1);
  });

  it.each([
    [fracao(825n, 1000n), 2, 83n],
    [fracao(1125n, 10000n), 2, 11n],
    [fracao(34485n, 10000n), 2, 345n],
    [fracao(375n, 1000n), 2, 38n],
    [fracao(25n, 10000n), 2, 0n],
    [fracao(5n, 1000n), 2, 1n],
    [fracao(16875n, 10000n), 2, 169n],
    [fracao(30011n, 10n), 0, 3001n],
    [fracao(0n, 1n), 2, 0n],
  ])("arredonda %o com %i casas, meio para cima → %s", (f, casas, esperado) => {
    expect(arredondar(f, casas)).toBe(esperado);
  });

  it("teto ao centavo", () => {
    expect(tetoCentavos(fracao(16250n, 600n))).toBe(2709n); // 27,0833…
    expect(tetoCentavos(fracao(125n, 1n))).toBe(12500n);
    expect(tetoCentavos(fracao(1n, 1000n))).toBe(1n);
    expect(tetoCentavos(fracao(0n, 1n))).toBe(0n);
  });
});
