import { describe, expect, it } from "vitest";

import { valorPorExtenso } from "./extenso";
import { interpretarValor } from "./valor";

// spec "Regras do valor por extenso" e "Cenários do valor por extenso"; research §5.

const reais = (n: number): bigint => BigInt(n) * 100n;

describe("tabela da spec", () => {
  it.each([
    [1n, "Um centavo"],
    [50n, "Cinquenta centavos"],
    [100n, "Um real"],
    [101n, "Um real e um centavo"],
    [200n, "Dois reais"],
    [1050n, "Dez reais e cinquenta centavos"],
    [10000n, "Cem reais"],
    [10100n, "Cento e um reais"],
    [35000n, "Trezentos e cinquenta reais"],
    [85000n, "Oitocentos e cinquenta reais"],
    [100000n, "Mil reais"],
    [110000n, "Mil e cem reais"],
    [
      123456n,
      "Mil duzentos e trinta e quatro reais e cinquenta e seis centavos",
    ],
    [100000000n, "Um milhão de reais"],
    [200000000n, "Dois milhões de reais"],
    [100000100n, "Um milhão e um reais"],
  ])("%s centavos → %s", (valor, esperado) => {
    expect(valorPorExtenso(valor)).toBe(esperado);
  });
});

describe("dezenas de 11 a 19", () => {
  const nomes = [
    "onze",
    "doze",
    "treze",
    "catorze",
    "quinze",
    "dezesseis",
    "dezessete",
    "dezoito",
    "dezenove",
  ];
  it.each(nomes.map((nome, i) => [11 + i, nome] as const))(
    "%i reais",
    (n, nome) => {
      expect(valorPorExtenso(reais(n))).toBe(
        `${nome[0]?.toUpperCase()}${nome.slice(1)} reais`,
      );
    },
  );
  it("centavos de 11 a 19", () => {
    expect(valorPorExtenso(14n)).toBe("Catorze centavos");
    expect(valorPorExtenso(119n)).toBe("Um real e dezenove centavos");
  });
});

describe("centenas", () => {
  it.each([
    [200, "Duzentos reais"],
    [300, "Trezentos reais"],
    [400, "Quatrocentos reais"],
    [500, "Quinhentos reais"],
    [600, "Seiscentos reais"],
    [700, "Setecentos reais"],
    [800, "Oitocentos reais"],
    [900, "Novecentos reais"],
    [100, "Cem reais"],
    [110, "Cento e dez reais"],
    [199, "Cento e noventa e nove reais"],
    [999, "Novecentos e noventa e nove reais"],
  ])("%i", (n, esperado) => {
    expect(valorPorExtenso(reais(n))).toBe(esperado);
  });
});

describe("milhar e o 'e'", () => {
  it.each([
    [1050, "Mil e cinquenta reais"],
    [1001, "Mil e um reais"],
    [1200, "Mil e duzentos reais"],
    [1234, "Mil duzentos e trinta e quatro reais"],
    [1999, "Mil novecentos e noventa e nove reais"],
    [2000, "Dois mil reais"],
    [21000, "Vinte e um mil reais"],
    [100000, "Cem mil reais"],
    [101000, "Cento e um mil reais"],
    [100100, "Cem mil e cem reais"],
    [250300, "Duzentos e cinquenta mil e trezentos reais"],
    [
      999999,
      "Novecentos e noventa e nove mil novecentos e noventa e nove reais",
    ],
  ])("%i", (n, esperado) => {
    expect(valorPorExtenso(reais(n))).toBe(esperado);
  });
});

describe("milhões", () => {
  it.each([
    [1500000, "Um milhão e quinhentos mil reais"],
    [
      1234567,
      "Um milhão duzentos e trinta e quatro mil quinhentos e sessenta e sete reais",
    ],
    [1000100, "Um milhão e cem reais"],
    [1500300, "Um milhão quinhentos mil e trezentos reais"],
    [2000001, "Dois milhões e um reais"],
    [10000000, "Dez milhões de reais"],
    [100000000, "Cem milhões de reais"],
  ])("%i", (n, esperado) => {
    expect(valorPorExtenso(reais(n))).toBe(esperado);
  });

  it("milhão exato com centavos mantém o 'de'", () => {
    expect(valorPorExtenso(100000050n)).toBe(
      "Um milhão de reais e cinquenta centavos",
    );
  });

  it("o máximo R$ 999.999.999,99", () => {
    expect(valorPorExtenso(99999999999n)).toBe(
      "Novecentos e noventa e nove milhões novecentos e noventa e nove mil novecentos e noventa e nove reais e noventa e nove centavos",
    );
  });
});

describe("forma e consistência", () => {
  it("minúscula para a declaração", () => {
    expect(valorPorExtenso(85000n, "minuscula")).toBe(
      "oitocentos e cinquenta reais",
    );
  });

  it("usa o mesmo número que a interpretação (SC-003)", () => {
    const campo = interpretarValor("1.234,56");
    expect(campo.situacao).toBe("valido");
    if (campo.situacao === "valido") {
      expect(valorPorExtenso(campo.valor)).toBe(
        "Mil duzentos e trinta e quatro reais e cinquenta e seis centavos",
      );
    }
  });

  it("recusa valores fora da faixa", () => {
    expect(() => valorPorExtenso(0n)).toThrow();
    expect(() => valorPorExtenso(100000000000n)).toThrow();
  });
});
