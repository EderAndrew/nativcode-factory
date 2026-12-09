import { describe, expect, it } from "vitest";

import { fracao } from "./fracao";
import { gramas, kwh, moeda, percentual, tempo } from "./formatar";

// T011 — contracts/dominio.md, "Formatação".
const NBSP = " ";

describe("moeda", () => {
  it.each([
    [0n, `R$${NBSP}0,00`],
    [5n, `R$${NBSP}0,05`],
    [1625n, `R$${NBSP}16,25`],
    [123456n, `R$${NBSP}1.234,56`],
    [10_000_000_000n, `R$${NBSP}100.000.000,00`],
  ])("%s centavos → %s", (centavos, esperado) => {
    expect(moeda(centavos)).toBe(esperado);
  });

  it("é igual ao Intl pt-BR / BRL", () => {
    const intl = new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
    for (const c of [0n, 7n, 99n, 2709n, 123456n, 98765432n]) {
      expect(moeda(c)).toBe(intl.format(Number(c) / 100));
    }
  });
});

describe("percentual, kWh, tempo e gramas", () => {
  it.each([
    [3001n, "30,01%"],
    [0n, "0,00%"],
    [5000n, "50,00%"],
    [499n, "4,99%"],
  ])("percentual(%s) → %s", (c, esperado) => {
    expect(percentual(c)).toBe(esperado);
  });

  it.each([
    [75n, "0,75 kWh"],
    [363n, "3,63 kWh"],
    [123456n, "1.234,56 kWh"],
  ])("kwh(%s) → %s", (c, esperado) => {
    expect(kwh(c)).toBe(esperado);
  });

  it.each([
    [5, 30, "5 h 30 min"],
    [0, 45, "45 min"],
    [30, 0, "30 h"],
    [30, 15, "30 h 15 min"],
    [1234, 1, "1.234 h 1 min"],
  ])("tempo(%i, %i) → %s", (h, m, esperado) => {
    expect(tempo(h, m)).toBe(esperado);
  });

  it.each([
    [fracao(161n, 2n), "80,5 g"],
    [fracao(80n, 1n), "80 g"],
    [fracao(1250n, 1n), "1.250 g"],
    [fracao(1n, 10n), "0,1 g"],
    [fracao(1234567n, 100n), "12.345,67 g"],
  ])("gramas(%o) → %s", (f, esperado) => {
    expect(gramas(f)).toBe(esperado);
  });
});
