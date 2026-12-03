import { describe, expect, it } from "vitest";

import { calculatePrice, evaluate, sumCosts } from "./pricing";
import type { PricingInput, PricingResult, RawInputs } from "./types";

const VAZIO: RawInputs = {
  materiaPrima: "",
  embalagem: "",
  maoDeObra: "",
  outrosCustos: "",
  margem: "",
  taxas: "",
};

function raw(campos: Partial<RawInputs>): RawInputs {
  return { ...VAZIO, ...campos };
}

function input(
  custoTotal: bigint,
  margem: bigint,
  taxas: bigint,
): PricingInput {
  return {
    custos: {
      materiaPrima: custoTotal,
      embalagem: 0n,
      maoDeObra: 0n,
      outrosCustos: 0n,
    },
    custoTotal,
    margem,
    taxas,
    margemInformadaZero: margem === 0n,
  };
}

function ok(r: PricingResult): Extract<PricingResult, { estado: "ok" }> {
  if (r.estado !== "ok") throw new Error(`esperado ok, veio ${r.estado}`);
  return r;
}

/** Invariantes do estado `ok` (data-model.md, PricingResult). */
function verificarInvariantes(
  r: Extract<PricingResult, { estado: "ok" }>,
  margem: bigint,
  taxas: bigint,
) {
  const d = 10000n - margem - taxas;
  expect(r.preco * d >= r.custoTotal * 10000n).toBe(true);
  expect((r.preco - 1n) * d < r.custoTotal * 10000n).toBe(true);
  expect(r.custoTotal + r.taxas + r.lucro).toBe(r.preco);
  expect(r.lucro >= 0n).toBe(true);
  expect(r.preco <= 10_000_000_000n).toBe(true);
}

describe("cenários de cálculo 1–12 (spec)", () => {
  it.each([
    // #, custo digitado, margem, taxas, C, P, taxas (R$), lucro, margem efetiva, semMargem
    [1, "100", "20", "0", 10000n, 12500n, 0n, 2500n, 2000n, false],
    [2, "100", "30", "10", 10000n, 16667n, 1667n, 5000n, 3000n, false],
    [3, "100", "0", "0", 10000n, 10000n, 0n, 0n, 0n, true],
    [4, "100", "0", "20", 10000n, 12500n, 2500n, 0n, 0n, true],
    [8, "10", "30", "0", 1000n, 1429n, 0n, 429n, 3002n, false],
    [10, "100,00", "0", "0", 10000n, 10000n, 0n, 0n, 0n, true],
    [12, "100", "20", "", 10000n, 12500n, 0n, 2500n, 2000n, false],
  ] as const)(
    "Cenário %i",
    (_n, custo, margem, taxas, c, p, taxasR, lucro, margemEfetiva, sem) => {
      const { result } = evaluate(raw({ materiaPrima: custo, margem, taxas }));
      expect(result).toEqual({
        estado: "ok",
        preco: p,
        custoTotal: c,
        taxas: taxasR,
        lucro,
        margemEfetiva,
        semMargem: sem,
      });
    },
  );

  it("Cenário 5: M + T = 100% não gera preço", () => {
    const { result } = evaluate(
      raw({ materiaPrima: "100", margem: "80", taxas: "20" }),
    );
    expect(result).toEqual({ estado: "percentuais-invalidos", soma: 10000n });
  });

  it("Cenário 6: custo negativo pede correção", () => {
    const { fields, result } = evaluate(
      raw({ materiaPrima: "-10,00", margem: "20" }),
    );
    expect(fields.materiaPrima.situacao).toBe("negativo");
    expect(result).toEqual({ estado: "corrigir-campos" });
  });

  it("Cenário 7: custo total zero orienta a informar um custo", () => {
    expect(evaluate(VAZIO).result).toEqual({ estado: "aguardando-custo" });
    expect(
      evaluate(raw({ materiaPrima: "0", embalagem: "0,00" })).result,
    ).toEqual({ estado: "aguardando-custo" });
  });

  it("Cenário 9: margem vazia orienta a informar a margem", () => {
    const { fields, result } = evaluate(
      raw({ materiaPrima: "100", taxas: "10" }),
    );
    expect(fields.margem).toEqual({ situacao: "vazio" });
    expect(result).toEqual({ estado: "aguardando-margem" });
  });

  it("Cenário 11: custos e taxas vazios com margem 20% caem no Cenário 7", () => {
    expect(evaluate(raw({ margem: "20" })).result).toEqual({
      estado: "aguardando-custo",
    });
  });

  it("Cenário 3 × 10: só a margem informada como 0 marca semMargem", () => {
    expect(
      ok(
        evaluate(raw({ materiaPrima: "100", margem: "0,00", taxas: "0" }))
          .result,
      ).semMargem,
    ).toBe(true);
    expect(
      ok(evaluate(raw({ materiaPrima: "100", margem: "0,01" })).result)
        .semMargem,
    ).toBe(false);
  });
});

describe("evaluate: soma dos custos e campos", () => {
  it("soma os quatro custos (FR-003)", () => {
    const r = ok(
      evaluate({
        materiaPrima: "40",
        embalagem: "10,50",
        maoDeObra: "30.25",
        outrosCustos: "19,25",
        margem: "20",
        taxas: "",
      }).result,
    );
    expect(r.custoTotal).toBe(10000n);
    expect(r.preco).toBe(12500n);
  });

  it("devolve a interpretação de cada campo", () => {
    const { fields } = evaluate(
      raw({ materiaPrima: "10,5", embalagem: "abc", margem: "4.99" }),
    );
    expect(fields.materiaPrima).toEqual({ situacao: "valido", valor: 1050n });
    expect(fields.embalagem.situacao).toBe("nao-numerico");
    expect(fields.maoDeObra).toEqual({ situacao: "vazio" });
    expect(fields.margem).toEqual({ situacao: "valido", valor: 499n });
    expect(fields.taxas).toEqual({ situacao: "vazio" });
  });

  it.each(["1,", ",5", "-", "abc", "1.234,56"])(
    "entrada incompleta ou inválida %j pede correção (FR-026)",
    (texto) => {
      expect(
        evaluate(raw({ materiaPrima: "100", margem: "20", taxas: texto }))
          .result,
      ).toEqual({ estado: "corrigir-campos" });
    },
  );
});

describe("sumCosts (custo total exibido, FR-003)", () => {
  it("soma os custos válidos, com vazios valendo zero", () => {
    const { fields } = evaluate(
      raw({
        materiaPrima: "60",
        embalagem: "5,00",
        maoDeObra: "30.00",
        outrosCustos: "5",
      }),
    );
    expect(sumCosts(fields)).toBe(10000n);
    expect(sumCosts(evaluate(raw({ materiaPrima: "12,50" })).fields)).toBe(
      1250n,
    );
    expect(sumCosts(evaluate(VAZIO).fields)).toBe(0n);
  });

  it("não soma quando algum custo é inválido", () => {
    expect(
      sumCosts(evaluate(raw({ materiaPrima: "10", embalagem: "1," })).fields),
    ).toBeNull();
  });

  it("ignora margem e taxas inválidas", () => {
    expect(
      sumCosts(
        evaluate(raw({ materiaPrima: "10", margem: "abc", taxas: "-1" }))
          .fields,
      ),
    ).toBe(1000n);
  });
});

describe("prioridade de estados", () => {
  it("corrigir-campos vence percentuais-invalidos", () => {
    expect(
      evaluate(raw({ materiaPrima: "abc", margem: "80", taxas: "20" })).result,
    ).toEqual({ estado: "corrigir-campos" });
  });

  it("corrigir-campos vence aguardando-custo e aguardando-margem", () => {
    expect(evaluate(raw({ taxas: "abc" })).result).toEqual({
      estado: "corrigir-campos",
    });
    expect(evaluate(raw({ materiaPrima: "100", taxas: "1," })).result).toEqual({
      estado: "corrigir-campos",
    });
  });

  it("percentuais-invalidos vence aguardando-custo", () => {
    expect(evaluate(raw({ margem: "80", taxas: "20" })).result).toEqual({
      estado: "percentuais-invalidos",
      soma: 10000n,
    });
  });

  it("aguardando-custo vence aguardando-margem", () => {
    expect(evaluate(raw({ taxas: "10" })).result).toEqual({
      estado: "aguardando-custo",
    });
  });

  it("percentuais-invalidos informa a soma acima de 100%", () => {
    expect(
      evaluate(raw({ materiaPrima: "1", margem: "99,99", taxas: "99,99" }))
        .result,
    ).toEqual({ estado: "percentuais-invalidos", soma: 19998n });
  });
});

describe("limites (FR-022)", () => {
  it("margem 99,99% com taxas 0 é válida", () => {
    const r = ok(
      evaluate(raw({ materiaPrima: "100", margem: "99,99" })).result,
    );
    expect(r.preco).toBe(100_000_000n);
    verificarInvariantes(r, 9999n, 0n);
  });

  it("M + T = 100,00% é inválido", () => {
    expect(
      evaluate(raw({ materiaPrima: "100", margem: "50,01", taxas: "49,99" }))
        .result,
    ).toEqual({ estado: "percentuais-invalidos", soma: 10000n });
  });

  it("preço de exatamente R$ 100.000.000,00 é válido", () => {
    expect(ok(calculatePrice(input(10_000_000_000n, 0n, 0n))).preco).toBe(
      10_000_000_000n,
    );
    const r = ok(
      evaluate({
        materiaPrima: "1000000",
        embalagem: "1000000",
        maoDeObra: "1000000",
        outrosCustos: "1000000",
        margem: "96",
        taxas: "",
      }).result,
    );
    expect(r.preco).toBe(10_000_000_000n);
  });

  it("um centavo acima de R$ 100.000.000,00 passa do limite", () => {
    expect(calculatePrice(input(10_000_000_001n, 0n, 0n))).toEqual({
      estado: "acima-do-limite",
    });
    expect(
      evaluate({
        materiaPrima: "1000000",
        embalagem: "1000000",
        maoDeObra: "1000000",
        outrosCustos: "1000000",
        margem: "96,01",
        taxas: "",
      }).result,
    ).toEqual({ estado: "acima-do-limite" });
  });

  it("acima-do-limite vem depois de aguardando-margem", () => {
    expect(
      evaluate({ ...VAZIO, materiaPrima: "1000000", taxas: "99,99" }).result,
    ).toEqual({ estado: "aguardando-margem" });
  });
});

describe("arredondamento (RN-009, FR-021)", () => {
  it("preço exato não ganha centavo a mais (Cenários 1 e 4)", () => {
    expect(ok(calculatePrice(input(10000n, 2000n, 0n))).preco).toBe(12500n);
    expect(ok(calculatePrice(input(10000n, 0n, 2000n))).preco).toBe(12500n);
  });

  it("preço com resto arredonda para cima (Cenário 8: 14,2857… → 14,29)", () => {
    expect(ok(calculatePrice(input(1000n, 3000n, 0n))).preco).toBe(1429n);
  });

  it("margem efetiva usa meio para cima com 2 casas (Cenário 2: 29,9994% → 30,00%)", () => {
    expect(ok(calculatePrice(input(10000n, 3000n, 1000n))).margemEfetiva).toBe(
      3000n,
    );
  });

  it("margem efetiva arredonda o meio exato para cima", () => {
    // C = 0,22; M = 20%; T = 10%: P = 0,32; taxas = 0,03; lucro = 0,07;
    // 7 × 10000 / 32 = 2187,5 → 2188 (21,88%)
    const r = ok(calculatePrice(input(22n, 2000n, 1000n)));
    expect(r).toMatchObject({ preco: 32n, taxas: 3n, lucro: 7n });
    expect(r.margemEfetiva).toBe(2188n);
  });

  it("taxas usam meio para cima (Cenário 2: 16,667 → 16,67)", () => {
    expect(ok(calculatePrice(input(10000n, 3000n, 1000n))).taxas).toBe(1667n);
  });

  it("taxas arredondam o meio exato para cima", () => {
    // C = 0,01; T = 25%: P = 0,02; taxas = 0,005 → 0,01; lucro = 0
    expect(ok(calculatePrice(input(1n, 0n, 2500n)))).toMatchObject({
      preco: 2n,
      taxas: 1n,
      lucro: 0n,
    });
  });
});

describe("invariantes do estado ok em combinações nos limites", () => {
  const custos = [
    1n,
    7n,
    99n,
    1000n,
    10000n,
    12345n,
    99_999_999n,
    400_000_000n,
  ];
  const percentuais = [
    0n,
    1n,
    50n,
    499n,
    1000n,
    3333n,
    5000n,
    9000n,
    9998n,
    9999n,
  ];

  it("valem para toda combinação com M + T < 100%", () => {
    let verificados = 0;
    for (const c of custos) {
      for (const m of percentuais) {
        for (const t of percentuais) {
          if (m + t >= 10000n) continue;
          const r = calculatePrice(input(c, m, t));
          if (r.estado === "acima-do-limite") continue;
          verificarInvariantes(ok(r), m, t);
          verificados++;
        }
      }
    }
    expect(verificados).toBeGreaterThan(300);
  });
});
