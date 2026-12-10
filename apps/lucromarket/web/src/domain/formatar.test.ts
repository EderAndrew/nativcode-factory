import { describe, expect, it } from "vitest";

import { porcentagem, reais, reaisDespesa, taxa } from "./formatar";

// T012: contracts/dominio.md, "Formatação". O sinal de menos é U+2212.

describe("reais", () => {
  it.each([
    [0, "R$ 0,00"],
    [1, "R$ 0,01"],
    [50, "R$ 0,50"],
    [2883, "R$ 28,83"],
    [123456, "R$ 1.234,56"],
    [100_000_000, "R$ 1.000.000,00"],
    [80_030_000, "R$ 800.300,00"],
    [-500, "−R$ 5,00"],
    [-79_930_000, "−R$ 799.300,00"],
    [-1, "−R$ 0,01"],
    [800_000_000, "R$ 8.000.000,00"],
  ])("%i → %s", (centavos, esperado) => {
    expect(reais(centavos)).toBe(esperado);
  });
});

describe("reaisDespesa", () => {
  it.each([
    [6850, "− R$ 68,50"],
    [123456, "− R$ 1.234,56"],
    [0, "R$ 0,00"],
  ])("%i → %s", (centavos, esperado) => {
    expect(reaisDespesa(centavos)).toBe(esperado);
  });
});

describe("porcentagem (décimos de ponto)", () => {
  it.each([
    [222, "22,2%"],
    [-100, "−10,0%"],
    [0, "0,0%"],
    [-799_300, "−79.930,0%"],
    [5, "0,5%"],
    [-5, "−0,5%"],
    [999, "99,9%"],
  ])("%i → %s", (decimos, esperado) => {
    expect(porcentagem(decimos)).toBe(esperado);
  });
});

describe("taxa (pontos-base)", () => {
  it.each([
    [1600, "16,00%"],
    [1650, "16,50%"],
    [600, "6,00%"],
    [0, "0,00%"],
    [9999, "99,99%"],
    [5, "0,05%"],
  ])("%i → %s", (bp, esperado) => {
    expect(taxa(bp)).toBe(esperado);
  });
});
