import { describe, expect, it } from "vitest";

import { formatMoney, formatPercent } from "./format";

describe("formatMoney (FR-015)", () => {
  it.each([
    [0n, "R$ 0,00"],
    [1n, "R$ 0,01"],
    [10n, "R$ 0,10"],
    [100n, "R$ 1,00"],
    [99999n, "R$ 999,99"],
    [100000n, "R$ 1.000,00"],
    [123456n, "R$ 1.234,56"],
    [100000000n, "R$ 1.000.000,00"],
    [10000000000n, "R$ 100.000.000,00"],
  ])("%s centavos → %j", (centavos, texto) => {
    expect(formatMoney(centavos)).toBe(texto);
  });

  it("usa espaço comum (U+0020) depois de R$", () => {
    expect(formatMoney(123456n).charCodeAt(2)).toBe(0x20);
    expect(formatMoney(123456n)).not.toMatch(/[  ]/);
  });
});

describe("formatPercent (FR-010, FR-015)", () => {
  it.each([
    [0n, "0,00%"],
    [1n, "0,01%"],
    [499n, "4,99%"],
    [2000n, "20,00%"],
    [3002n, "30,02%"],
    [9999n, "99,99%"],
    [10000n, "100,00%"],
    [19998n, "199,98%"],
  ])("%s centésimos → %j", (valor, texto) => {
    expect(formatPercent(valor)).toBe(texto);
  });
});
