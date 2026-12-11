import { describe, expect, it } from "vitest";

import {
  dividirMeioLongeDoZero,
  dividirMeioParaCima,
  dividirTeto,
  linha,
} from "./inteiros";

// T008: contracts/dominio.md, "Aritmética".
describe("dividirMeioParaCima", () => {
  it.each([
    [0, 7, 0],
    [10, 4, 3], // 2,5 → 3
    [9, 4, 2], // 2,25 → 2
    [11, 4, 3], // 2,75 → 3
    [20784000, 10000, 2078], // 2.078,4
    [5000, 10000, 1], // metade exata sobe
    [4999, 10000, 0],
    [12, 3, 4],
  ])("%i ÷ %i = %i", (a, b, esperado) => {
    expect(dividirMeioParaCima(a, b)).toBe(esperado);
  });

  it("funciona perto do maior inteiro seguro", () => {
    const a = Number.MAX_SAFE_INTEGER;
    expect(dividirMeioParaCima(a, 2)).toBe(4503599627370496);
    expect(dividirMeioParaCima(a, 10000)).toBe(900719925474);
  });
});

describe("dividirMeioLongeDoZero", () => {
  it.each([
    [25, 10, 3],
    [-25, 10, -3],
    [24, 10, 2],
    [-24, 10, -2],
    [-26, 10, -3],
    [0, 10, 0],
    [-4, 10, 0],
    [2883000, 12990, 222], // margem do exemplo: 22,2%
    [-5000, 5000, -1],
  ])("%i ÷ %i = %i", (a, b, esperado) => {
    expect(dividirMeioLongeDoZero(a, b)).toBe(esperado);
  });

  it("nunca devolve −0", () => {
    expect(Object.is(dividirMeioLongeDoZero(-4, 10), 0)).toBe(true);
  });
});

describe("dividirTeto", () => {
  it.each([
    [0, 5, 0],
    [10, 5, 2],
    [11, 5, 3],
    [1, 10000, 1],
    [57010000, 8100, 7039], // (F + 1) × 10000 ÷ (10000 − r) do Cenário A
  ])("⌈%i ÷ %i⌉ = %i", (a, b, esperado) => {
    expect(dividirTeto(a, b)).toBe(esperado);
  });
});

describe("linha", () => {
  it("16% de R$ 129,90 = R$ 20,78", () => {
    expect(linha(12990, 1600)).toBe(2078);
  });
  it("6% de R$ 129,90 = R$ 7,79", () => {
    expect(linha(12990, 600)).toBe(779);
  });
  it("metade exata do centavo sobe: 1% de R$ 0,50", () => {
    expect(linha(50, 100)).toBe(1);
  });
  it("0% é zero", () => {
    expect(linha(12990, 0)).toBe(0);
  });
});

describe("argumentos recusados (erro de programação)", () => {
  it.each([
    ["não inteiro", () => dividirMeioParaCima(1.5, 2)],
    ["inseguro", () => dividirMeioParaCima(2 ** 53, 3)],
    ["NaN", () => dividirTeto(Number.NaN, 3)],
    ["Infinity", () => dividirMeioLongeDoZero(Infinity, 3)],
    ["divisor zero", () => dividirMeioParaCima(1, 0)],
    ["divisor negativo", () => dividirTeto(1, -2)],
    ["dividendo negativo no meio para cima", () => dividirMeioParaCima(-1, 2)],
    ["dividendo negativo no teto", () => dividirTeto(-1, 2)],
    ["produto inseguro na linha", () => linha(2 ** 50, 9999)],
  ])("%s", (_nome, chamar) => {
    expect(chamar).toThrow(RangeError);
  });
});
