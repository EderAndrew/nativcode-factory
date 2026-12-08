import { describe, expect, it } from "vitest";

import { resumir, totalItem } from "./contas";
import { TOTAL_MAXIMO } from "./numeros";

// research §6; E3, E5, E6, E10, E11, E13. Tudo em `bigint`: centavos, milésimos e
// centésimos de ponto.

const item = (quantidade: bigint, valorUnitario: bigint) => ({
  quantidade,
  valorUnitario,
});
const SEM_DESCONTO = { tipo: "nenhum" } as const;

describe("totalItem", () => {
  it.each([
    // quantidade (milésimos), unitário (centavos), total (centavos)
    [1000n, 350000n, 350000n],
    [6000n, 20000n, 120000n],
    [2500n, 1000n, 2500n],
    [1500n, 1n, 2n], // 1,5 centavo → meio para cima
    [500n, 1n, 1n], // 0,5 centavo → 1
    [499n, 1n, 0n], // 0,499 centavo → 0
    [333n, 100n, 33n], // 33,3 centavos
    [125n, 333n, 42n], // 41,625 → 42
    [1n, 1n, 0n],
    [1000n, 0n, 0n], // cortesia (E3)
    [999999999n, 9999999999n, 9999999989000000n], // limites, exato em bigint
  ])("%s × %s = %s", (q, v, total) => {
    expect(totalItem(q, v)).toBe(total);
  });
});

describe("resumir", () => {
  it("exemplo da US3: R$ 4.700,00 com 5% de desconto dá R$ 4.465,00", () => {
    const r = resumir([item(1000n, 350000n), item(6000n, 20000n)], {
      desconto: { tipo: "percentual", percentual: 500n },
      despesas: 0n,
    });
    expect(r).toEqual({
      resumo: {
        subtotal: 470000n,
        desconto: 23500n,
        descontoPercentual: 500n,
        despesas: 0n,
        total: 446500n,
      },
    });
  });

  it("subtotal é a soma dos totais já arredondados (E5)", () => {
    // 3 × 0,5 centavo: cada total vira 1 centavo; somar antes daria 2.
    const r = resumir([item(500n, 1n), item(500n, 1n), item(500n, 1n)], {
      desconto: SEM_DESCONTO,
      despesas: 0n,
    });
    expect(r.resumo.subtotal).toBe(3n);
  });

  it("desconto percentual arredondado para centavos, meio para cima", () => {
    // 10% de R$ 0,15 = 1,5 centavo → 2.
    const r = resumir([item(1000n, 15n)], {
      desconto: { tipo: "percentual", percentual: 1000n },
      despesas: 0n,
    });
    expect(r.resumo.desconto).toBe(2n);
    expect(r.resumo.total).toBe(13n);
    // 7,25% de R$ 33,33 = 241,6425 centavos → 242.
    const r2 = resumir([item(1000n, 3333n)], {
      desconto: { tipo: "percentual", percentual: 725n },
      despesas: 0n,
    });
    expect(r2.resumo.desconto).toBe(242n);
  });

  it("0% equivale a sem desconto e 100% deixa só as despesas (E10)", () => {
    const itens = [item(1000n, 10000n)];
    const zero = resumir(itens, {
      desconto: { tipo: "percentual", percentual: 0n },
      despesas: 0n,
    });
    expect(zero.resumo.desconto).toBe(0n);
    expect(zero.resumo.total).toBe(10000n);
    const cem = resumir(itens, {
      desconto: { tipo: "percentual", percentual: 10000n },
      despesas: 2500n,
    });
    expect(cem.resumo.desconto).toBe(10000n);
    expect(cem.resumo.total).toBe(2500n);
    expect(cem.erro).toBeUndefined();
  });

  it("desconto fixo igual ao subtotal é aceito; maior é erro (E11, E13)", () => {
    const itens = [item(1000n, 10000n)];
    const igual = resumir(itens, {
      desconto: { tipo: "fixo", valor: 10000n },
      despesas: 0n,
    });
    expect(igual.erro).toBeUndefined();
    expect(igual.resumo.total).toBe(0n);

    const maior = resumir(itens, {
      desconto: { tipo: "fixo", valor: 10001n },
      despesas: 0n,
    });
    expect(maior.erro).toBe("descontoMaiorQueSubtotal");
    // O desconto não é alterado sozinho e o total nunca fica negativo.
    expect(maior.resumo.desconto).toBe(10001n);
    expect(maior.resumo.total).toBe(0n);
    expect(maior.resumo.subtotal).toBe(10000n);
  });

  it("desconto fixo vira inválido quando itens somem (E13)", () => {
    const desconto = { tipo: "fixo", valor: 5000n } as const;
    expect(
      resumir([item(1000n, 4000n), item(1000n, 4000n)], {
        desconto,
        despesas: 0n,
      }).erro,
    ).toBeUndefined();
    expect(resumir([item(1000n, 4000n)], { desconto, despesas: 0n }).erro).toBe(
      "descontoMaiorQueSubtotal",
    );
  });

  it("despesas somam ao total, sem afetar a base do desconto", () => {
    const r = resumir([item(1000n, 10000n)], {
      desconto: { tipo: "percentual", percentual: 1000n },
      despesas: 1500n,
    });
    expect(r.resumo).toEqual({
      subtotal: 10000n,
      desconto: 1000n,
      descontoPercentual: 1000n,
      despesas: 1500n,
      total: 10500n,
    });
  });

  it("total até R$ 999.999.999,99; acima é erro (E6)", () => {
    expect(TOTAL_MAXIMO).toBe(99999999999n);
    const noLimite = resumir([item(10000n, 9999999999n)], {
      desconto: SEM_DESCONTO,
      despesas: 9n,
    });
    expect(noLimite.resumo.total).toBe(99999999999n);
    expect(noLimite.erro).toBeUndefined();

    const acima = resumir([item(10000n, 9999999999n)], {
      desconto: SEM_DESCONTO,
      despesas: 10n,
    });
    expect(acima.erro).toBe("totalAcimaDoLimite");
  });

  it("subtotal acima do limite trazido para dentro pelo desconto é aceito", () => {
    const r = resumir([item(20000n, 9999999999n)], {
      desconto: { tipo: "percentual", percentual: 5000n },
      despesas: 0n,
    });
    expect(r.erro).toBeUndefined();
    expect(r.resumo.total).toBe(99999999990n);
  });

  it("sem itens, tudo zero e sem desconto percentual exibido", () => {
    const r = resumir([], { desconto: SEM_DESCONTO, despesas: 0n });
    expect(r.resumo).toEqual({
      subtotal: 0n,
      desconto: 0n,
      descontoPercentual: null,
      despesas: 0n,
      total: 0n,
    });
  });

  it("o total nunca é negativo", () => {
    for (const valor of [0n, 1n, 10000n, 99999999999n]) {
      const r = resumir([item(1000n, 100n)], {
        desconto: { tipo: "fixo", valor },
        despesas: 0n,
      });
      expect(r.resumo.total >= 0n).toBe(true);
    }
  });
});
