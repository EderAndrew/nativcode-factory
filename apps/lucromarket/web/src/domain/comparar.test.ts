import { describe, expect, it } from "vitest";

import { compararCenarios } from "./comparar";
import { interpretarCenario, interpretarDinheiro } from "./entrada";
import type { Cenario, Comparacao } from "./tipos";

// T011: Cenários E, E2 e E3 da spec e regra 7 de contracts/dominio.md (data-model.md
// Comparacao, Cenario.marketplace).

const VAZIO: Cenario = {
  marketplace: "",
  comissao: "",
  tarifaFixa: "",
  impostos: "",
  frete: "",
  embalagem: "",
  publicidade: "",
  outros: "",
};
const cenario = (c: Partial<Cenario>) => interpretarCenario({ ...VAZIO, ...c });
const comparar = (preco: string, custo: string, cenarios: Partial<Cenario>[]) =>
  compararCenarios(
    interpretarDinheiro(preco, { minimoExclusivo: 0 }),
    interpretarDinheiro(custo),
    cenarios.map(cenario),
  );
const lucros = (c: Comparacao) =>
  c.cenarios.map((r) => (r.tipo === "ok" ? r.resultado.lucro : r.tipo));

describe("Cenários de comparação da spec", () => {
  it("E: maior lucro no Cenário 1 (Mercado Livre)", () => {
    const c = comparar("100,00", "40,00", [
      { marketplace: "mercado-livre", comissao: "16", tarifaFixa: "4,00" },
      { marketplace: "shopee", comissao: "20", tarifaFixa: "2,00" },
    ]);
    expect(lucros(c)).toEqual([4000, 3800]);
    expect(c.cenarios[0]).toMatchObject({
      numero: 1,
      marketplace: "mercado-livre",
      tipo: "ok",
      totalTaxas: 2000,
    });
    expect(c.cenarios[1]).toMatchObject({
      numero: 2,
      marketplace: "shopee",
      totalTaxas: 2200,
    });
    const margens = c.cenarios.map((r) =>
      r.tipo === "ok" ? r.resultado.margemDecimos : null,
    );
    expect(margens).toEqual([400, 380]);
    expect(c.classificacao).toEqual({ tipo: "maior-lucro", numeros: [1] });
  });

  it("E2: empate entre Cenário 1 e Cenário 2", () => {
    const c = comparar("100,00", "40,00", [
      { marketplace: "mercado-livre", comissao: "16", tarifaFixa: "4,00" },
      { marketplace: "shopee", comissao: "20", tarifaFixa: "0,00" },
    ]);
    expect(lucros(c)).toEqual([4000, 4000]);
    expect(c.classificacao).toEqual({ tipo: "empate", numeros: [1, 2] });
  });

  it("E3: todos com prejuízo, menor prejuízo no Cenário 2", () => {
    const c = comparar("50,00", "40,00", [
      { comissao: "20", tarifaFixa: "5,00" },
      { comissao: "16", tarifaFixa: "6,00" },
    ]);
    expect(lucros(c)).toEqual([-500, -400]);
    expect(c.classificacao).toEqual({ tipo: "menor-prejuizo", numeros: [2] });
  });
});

describe("regra 7 (contracts/dominio.md)", () => {
  it("empate dos três", () => {
    const c = comparar("100", "40", [
      { comissao: "10" },
      { tarifaFixa: "10" },
      { frete: "10" },
    ]);
    expect(lucros(c)).toEqual([5000, 5000, 5000]);
    expect(c.classificacao).toEqual({ tipo: "empate", numeros: [1, 2, 3] });
  });

  it("empate no menor prejuízo, com um terceiro pior", () => {
    const c = comparar("50", "40", [
      { comissao: "30" },
      { comissao: "50" },
      { tarifaFixa: "15" },
    ]);
    expect(lucros(c)).toEqual([-500, -1500, -500]);
    expect(c.classificacao).toEqual({
      tipo: "empate-prejuizo",
      numeros: [1, 3],
    });
  });

  it("um cenário com lucro e outro com prejuízo: maior lucro, sem 'menor prejuízo'", () => {
    const c = comparar("50", "40", [{ comissao: "50" }, { comissao: "10" }]);
    expect(lucros(c)).toEqual([-1500, 500]);
    expect(c.classificacao).toEqual({ tipo: "maior-lucro", numeros: [2] });
  });

  it("lucro zero contra prejuízo: maior lucro (equilíbrio não é prejuízo)", () => {
    const c = comparar("50", "40", [{ comissao: "20" }, { comissao: "30" }]);
    expect(lucros(c)).toEqual([0, -500]);
    expect(c.classificacao).toEqual({ tipo: "maior-lucro", numeros: [1] });
  });

  it("cenário inválido → pendente com os números; os válidos mostram o resultado", () => {
    const c = comparar("100", "40", [
      { comissao: "16" },
      { comissao: "1.234" },
      { tarifaFixa: "-1" },
    ]);
    expect(lucros(c)).toEqual([4400, "invalido", "invalido"]);
    expect(c.classificacao).toEqual({ tipo: "pendente", numeros: [2, 3] });
  });

  it("cenário todo vazio é válido (opcionais valem zero)", () => {
    const c = comparar("100", "40", [{}, { comissao: "10" }]);
    expect(lucros(c)).toEqual([6000, 5000]);
    expect(c.classificacao).toEqual({ tipo: "maior-lucro", numeros: [1] });
  });

  it("preço ou custo vazio: todos incompletos", () => {
    for (const [preco, custo] of [
      ["", "40"],
      ["100", ""],
      ["", ""],
    ] as const) {
      const c = comparar(preco, custo, [{ comissao: "16" }, {}]);
      expect(lucros(c)).toEqual(["incompleto", "incompleto"]);
      expect(c.classificacao).toEqual({ tipo: "comuns", estado: "vazio" });
    }
  });

  it("preço ou custo inválido: todos inválidos", () => {
    for (const [preco, custo] of [
      ["0", "40"],
      ["100", "abc"],
      ["", "abc"],
    ] as const) {
      const c = comparar(preco, custo, [{ comissao: "16" }, {}]);
      expect(lucros(c)).toEqual(["invalido", "invalido"]);
      expect(c.classificacao).toEqual({ tipo: "comuns", estado: "invalido" });
    }
  });

  it("cenário com campo inválido continua inválido com comuns vazios", () => {
    const c = comparar("", "40", [{ comissao: "x" }, {}]);
    expect(lucros(c)).toEqual(["invalido", "incompleto"]);
    expect(c.classificacao).toEqual({ tipo: "comuns", estado: "vazio" });
  });

  it("marketplace repetido é permitido", () => {
    const c = comparar("100", "40", [
      { marketplace: "shopee", comissao: "20" },
      { marketplace: "shopee", comissao: "14" },
    ]);
    expect(c.cenarios.map((r) => r.marketplace)).toEqual(["shopee", "shopee"]);
    expect(c.classificacao).toEqual({ tipo: "maior-lucro", numeros: [2] });
  });
});
