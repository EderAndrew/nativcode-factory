import { describe, expect, it } from "vitest";

import { formatarValor, interpretarValor, VALOR_MAXIMO } from "./valor";

// spec "Regras de entrada monetária", E1–E6; data-model.md EstadoFormulario.valor e Valor.

function centavos(texto: string): bigint {
  const campo = interpretarValor(texto);
  if (campo.situacao !== "valido")
    throw new Error(`${texto}: ${JSON.stringify(campo)}`);
  return campo.valor;
}

function erro(texto: string): string {
  const campo = interpretarValor(texto);
  return campo.situacao === "invalido" ? campo.erro : campo.situacao;
}

describe("interpretarValor — aceitos (E2, E4, E5)", () => {
  it.each([
    ["0,01", 1n],
    ["1", 100n],
    ["1,00", 100n],
    ["10.5", 1050n],
    ["10,5", 1050n],
    ["10,50", 1050n],
    ["10.50", 1050n],
    ["850", 85000n],
    ["1234,56", 123456n],
    ["1.234,56", 123456n],
    ["1.000.000,00", 100000000n],
    ["999.999.999,99", 99999999999n],
    ["999999999,99", 99999999999n],
    ["007", 700n],
  ])("%s → %s centavos", (texto, esperado) => {
    expect(centavos(texto)).toBe(esperado);
  });

  it.each([
    ["R$ 1.234,56", 123456n],
    ["R$1.234,56", 123456n],
    ["  850  ", 85000n],
    ["\u00a0R$\u00a0850,00\u00a0", 85000n],
    ["\u202f10,50", 1050n],
  ])("colado com R$ e espaços: %j", (texto, esperado) => {
    expect(centavos(texto)).toBe(esperado);
  });
});

describe("interpretarValor — recusados (E1, E3, E4, E5, E6)", () => {
  it.each(["", "   ", "R$", "R$ "])("vazio: %j", (texto) => {
    expect(erro(texto)).toBe("vazio");
  });

  it.each(["0", "0,00", "0.0", "000"])("zero: %s", (texto) => {
    expect(erro(texto)).toBe("valor-zero");
  });

  it.each([
    "-10",
    "+10",
    "abc",
    "10a",
    "1 000",
    "10,5,5",
    "1.23.4",
    "12.34,5",
    "10 20",
    "R$ R$ 10",
    "1e3",
    ",50",
    "10,",
    "Infinity",
    "1.234.56",
  ])("formato: %j", (texto) => {
    expect(erro(texto)).toBe("valor-formato");
  });

  it.each(["10,505", "1,2345", "1,234", "0,001", "10.5055", "1.234,567"])(
    "mais de duas casas: %s",
    (texto) => {
      expect(erro(texto)).toBe("valor-casas");
    },
  );

  it.each(["1.234", "1.000.000", "12.345", "1,234.56", "1.234.567"])(
    "ambíguo: %s",
    (texto) => {
      expect(erro(texto)).toBe("valor-ambiguo");
    },
  );

  it.each(["1.000.000.000,00", "1000000000", "999999999,991"])(
    "acima do máximo ou inválido: %s",
    (texto) => {
      expect(["valor-limite", "valor-casas"]).toContain(erro(texto));
    },
  );

  it("acima do máximo é valor-limite", () => {
    expect(erro("1.000.000.000,00")).toBe("valor-limite");
    expect(erro("1000000000")).toBe("valor-limite");
    expect(VALOR_MAXIMO).toBe(99999999999n);
  });
});

describe("formatarValor", () => {
  it.each([
    [1n, "R$\u00a00,01"],
    [85000n, "R$\u00a0850,00"],
    [123456n, "R$\u00a01.234,56"],
    [100000000n, "R$\u00a01.000.000,00"],
    [99999999999n, "R$\u00a0999.999.999,99"],
  ])("%s → %j", (valor, esperado) => {
    expect(formatarValor(valor)).toBe(esperado);
  });

  it("usa o mesmo número interpretado, sem arredondar (FR-025)", () => {
    expect(formatarValor(centavos("1.234,56"))).toBe("R$\u00a01.234,56");
    expect(formatarValor(centavos("10.5"))).toBe("R$\u00a010,50");
  });
});
