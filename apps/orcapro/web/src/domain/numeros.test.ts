import { describe, expect, it } from "vitest";

import {
  DINHEIRO_MAXIMO,
  dinheiroCanonico,
  dinheiroParaEntrada,
  formatarMoeda,
  formatarPercentual,
  formatarQuantidade,
  lerDinheiro,
  lerDinheiroCanonico,
  lerPercentual,
  lerPercentualCanonico,
  lerQuantidade,
  lerQuantidadeCanonica,
  percentualCanonico,
  percentualParaEntrada,
  QUANTIDADE_MAXIMA,
  quantidadeCanonica,
  quantidadeParaEntrada,
} from "./numeros";

// spec "Regras de entrada numérica", E3, E4, E7; research §6. Dinheiro em centavos,
// quantidade em milésimos, percentual em centésimos de ponto, sempre `bigint`.

describe("lerDinheiro", () => {
  it.each([
    ["10", 1000n],
    ["10,5", 1050n],
    ["10,50", 1050n],
    ["10.50", 1050n],
    ["0", 0n],
    ["0,00", 0n],
    ["1.234,56", 123456n],
    ["1.000.000,0", 100000000n],
    ["R$ 1.234,56", 123456n],
    ["R$1234,56", 123456n],
    ["  R$\u00a0 99,9 ", 9990n],
    ["99.999.999,99", 9999999999n],
  ])("aceita %j", (texto, centavos) => {
    expect(lerDinheiro(texto)).toEqual({ situacao: "valido", valor: centavos });
  });

  it("aceita zero (item cortesia, E3)", () => {
    expect(lerDinheiro("0")).toEqual({ situacao: "valido", valor: 0n });
  });

  it.each(["", "   ", "R$", " R$ "])("vazio: %j", (texto) => {
    expect(lerDinheiro(texto)).toEqual({ situacao: "vazio" });
  });

  it.each([
    "1.234", // milhar sem centavos: ambíguo
    "1,234.56", // americano
    "-10",
    "+10",
    "10,123", // três casas
    "10.5.3",
    "abc",
    "10 50",
    "1,2,3",
    "US$ 10",
    "10R$",
    "1e3",
    "١٢",
  ])("recusa %j sem conversão silenciosa", (texto) => {
    expect(lerDinheiro(texto)).toMatchObject({
      situacao: "invalido",
      erro: "formato",
    });
  });

  it("recusa acima de R$ 99.999.999,99", () => {
    expect(DINHEIRO_MAXIMO).toBe(9999999999n);
    expect(lerDinheiro("100.000.000,00")).toMatchObject({
      situacao: "invalido",
      erro: "faixa",
    });
    expect(lerDinheiro("100000000")).toMatchObject({ erro: "faixa" });
  });
});

describe("lerQuantidade", () => {
  it.each([
    ["1", 1000n],
    ["2,5", 2500n],
    ["2.5", 2500n],
    ["0,125", 125n],
    ["0.125", 125n],
    ["0,001", 1n],
    ["1,234", 1234n],
    ["999999,999", 999999999n],
    [" 3 ", 3000n],
  ])("aceita %j", (texto, milesimos) => {
    expect(lerQuantidade(texto)).toEqual({
      situacao: "valido",
      valor: milesimos,
    });
  });

  it("vazio", () => {
    expect(lerQuantidade("  ")).toEqual({ situacao: "vazio" });
  });

  it.each([
    "0,1234", // quatro casas: sem arredondar (E4)
    "1.000", // ponto com três casas e inteiro diferente de zero: ambíguo
    "1.000,5", // sem milhar
    "R$ 2",
    "-1",
    "2,5 m",
    "abc",
  ])("recusa %j", (texto) => {
    expect(lerQuantidade(texto)).toMatchObject({
      situacao: "invalido",
      erro: "formato",
    });
  });

  it.each(["0", "0,000", "1000000", "999999,9991"])(
    "fora da faixa ou formato: %j",
    (texto) => {
      const r = lerQuantidade(texto);
      expect(r.situacao).toBe("invalido");
    },
  );

  it("zero e acima de 999.999,999 ficam fora da faixa", () => {
    expect(QUANTIDADE_MAXIMA).toBe(999999999n);
    expect(lerQuantidade("0")).toMatchObject({ erro: "faixa" });
    expect(lerQuantidade("1000000")).toMatchObject({ erro: "faixa" });
  });
});

describe("lerPercentual", () => {
  it.each([
    ["0", 0n],
    ["5", 500n],
    ["7,25", 725n],
    ["7.5", 750n],
    ["100", 10000n],
    ["100,00", 10000n],
  ])("aceita %j", (texto, centesimos) => {
    expect(lerPercentual(texto)).toEqual({
      situacao: "valido",
      valor: centesimos,
    });
  });

  it.each(["5,125", "-5", "5%", "abc", "1.000"])("recusa %j", (texto) => {
    expect(lerPercentual(texto)).toMatchObject({
      situacao: "invalido",
      erro: "formato",
    });
  });

  it("acima de 100 fica fora da faixa", () => {
    expect(lerPercentual("100,01")).toMatchObject({ erro: "faixa" });
    expect(lerPercentual("101")).toMatchObject({ erro: "faixa" });
  });
});

describe("formatação", () => {
  it.each([
    [0n, "R$\u00a00,00"],
    [5n, "R$\u00a00,05"],
    [123456n, "R$\u00a01.234,56"],
    [99999999999n, "R$\u00a0999.999.999,99"],
  ])("formatarMoeda(%s)", (centavos, texto) => {
    expect(formatarMoeda(centavos)).toBe(texto);
  });

  it("formatarMoeda é igual ao Intl pt-BR BRL", () => {
    const intl = new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
    for (const c of [0n, 1n, 99n, 100n, 446500n, 123456789n]) {
      expect(formatarMoeda(c)).toBe(intl.format(Number(c) / 100));
    }
  });

  it.each([
    [1000n, "un", "1 un"],
    [2500n, "m²", "2,5 m²"],
    [125n, "kg", "0,125 kg"],
    [1500000n, "h", "1.500 h"],
    [999999999n, "un", "999.999,999 un"],
    [2000n, "", "2"],
  ])("formatarQuantidade(%s, %j)", (milesimos, unidade, texto) => {
    expect(formatarQuantidade(milesimos, unidade)).toBe(texto);
  });

  it("formatarPercentual sem zeros à direita", () => {
    expect(formatarPercentual(500n)).toBe("5");
    expect(formatarPercentual(725n)).toBe("7,25");
    expect(formatarPercentual(750n)).toBe("7,5");
  });
});

describe("texto canônico do arquivo", () => {
  it("dinheiro com ponto e duas casas, sem milhar", () => {
    expect(dinheiroCanonico(350000n)).toBe("3500.00");
    expect(dinheiroCanonico(5n)).toBe("0.05");
    expect(lerDinheiroCanonico("3500.00")).toBe(350000n);
    expect(lerDinheiroCanonico("0.00")).toBe(0n);
    for (const t of ["3500", "3500.0", "3.500,00", "03500.00", "-1.00", ""]) {
      expect(lerDinheiroCanonico(t)).toBeNull();
    }
    expect(lerDinheiroCanonico("100000000.00")).toBeNull();
  });

  it("quantidade com ponto, até 3 casas, sem zeros à direita", () => {
    expect(quantidadeCanonica(2500n)).toBe("2.5");
    expect(quantidadeCanonica(1000n)).toBe("1");
    expect(quantidadeCanonica(125n)).toBe("0.125");
    expect(lerQuantidadeCanonica("2.5")).toBe(2500n);
    for (const t of ["2.50", "2,5", "0", "1.2345", "01", ""]) {
      expect(lerQuantidadeCanonica(t)).toBeNull();
    }
  });

  it("percentual com ponto, até 2 casas", () => {
    expect(percentualCanonico(725n)).toBe("7.25");
    expect(percentualCanonico(500n)).toBe("5");
    expect(lerPercentualCanonico("7.25")).toBe(725n);
    expect(lerPercentualCanonico("100")).toBe(10000n);
    for (const t of ["7.50", "101", "7,25", ""]) {
      expect(lerPercentualCanonico(t)).toBeNull();
    }
  });

  it("valores para os campos do formulário são lidos de volta iguais", () => {
    for (const c of [0n, 5n, 350000n, 9999999999n]) {
      expect(lerDinheiro(dinheiroParaEntrada(c))).toEqual({
        situacao: "valido",
        valor: c,
      });
    }
    for (const m of [1n, 125n, 2500n, 1000n, 999999999n]) {
      expect(lerQuantidade(quantidadeParaEntrada(m))).toEqual({
        situacao: "valido",
        valor: m,
      });
    }
    for (const p of [0n, 725n, 10000n]) {
      expect(lerPercentual(percentualParaEntrada(p))).toEqual({
        situacao: "valido",
        valor: p,
      });
    }
  });
});
