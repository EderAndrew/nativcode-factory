import { describe, expect, it } from "vitest";

import { calcularLucro, calcularPreco, equilibrio } from "./calcular";
import type { Despesas, ResultadoLucro } from "./tipos";

// T010: Cenários de cálculo da spec e "Garantias testadas" 1–6 de contracts/dominio.md.
// Campos de data-model.md: ResultadoLucro (linhaComissao, linhaImpostos,
// custosOperacionais, taxasPlataforma, impostos, totalDespesas, lucro, estado,
// margemDecimos, equilibrio) e ResultadoPreco.

const ZERO: Despesas = {
  produto: 0,
  tarifaFixa: 0,
  frete: 0,
  embalagem: 0,
  publicidade: 0,
  outros: 0,
  comissao: 0,
  impostos: 0,
};
const despesas = (d: Partial<Despesas>): Despesas => ({ ...ZERO, ...d });

const REF = despesas({
  produto: 4800,
  tarifaFixa: 400,
  frete: 1200,
  embalagem: 350,
  publicidade: 500,
  comissao: 1600,
  impostos: 600,
});
const A = despesas({
  produto: 4000,
  comissao: 1600,
  tarifaFixa: 400,
  impostos: 300,
  publicidade: 300,
  frete: 800,
  embalagem: 200,
});
const B = despesas({ produto: 4000, comissao: 2000, tarifaFixa: 500 });

describe("Cenários de cálculo da spec, modo lucro", () => {
  it("REF (exemplo da imagem)", () => {
    expect(calcularLucro(12990, REF)).toEqual({
      preco: 12990,
      linhaComissao: 2078,
      linhaImpostos: 779,
      custosOperacionais: 6850,
      taxasPlataforma: 2478,
      impostos: 779,
      totalDespesas: 10107,
      lucro: 2883,
      estado: "lucro",
      margemDecimos: 222,
      equilibrio: { tipo: "preco", centavos: 9295 },
      itens: REF,
    } satisfies ResultadoLucro);
  });

  it("A (reescrito)", () => {
    const r = calcularLucro(10000, A);
    expect(r.custosOperacionais + r.taxasPlataforma - r.linhaComissao).toBe(
      5700,
    ); // custos fixos
    expect(r.totalDespesas).toBe(7600);
    expect(r.lucro).toBe(2400);
    expect(r.estado).toBe("lucro");
    expect(r.margemDecimos).toBe(240);
    expect(r.equilibrio).toEqual({ tipo: "preco", centavos: 7037 });
  });

  it("B (prejuízo)", () => {
    const r = calcularLucro(5000, B);
    expect(r.totalDespesas).toBe(5500);
    expect(r.lucro).toBe(-500);
    expect(r.estado).toBe("prejuizo");
    expect(r.margemDecimos).toBe(-100);
    expect(r.equilibrio).toEqual({ tipo: "preco", centavos: 5625 });
  });

  it("F (equilíbrio): B com preço 56,25", () => {
    const r = calcularLucro(5625, B);
    expect(r.totalDespesas).toBe(5625);
    expect(r.lucro).toBe(0);
    expect(r.estado).toBe("equilibrio");
    expect(r.margemDecimos).toBe(0);
  });

  it("G (percentuais em 100%): sem preço de equilíbrio, lucro e margem exibidos", () => {
    const r = calcularLucro(
      10000,
      despesas({ produto: 1000, comissao: 6000, impostos: 4000 }),
    );
    expect(r.totalDespesas).toBe(11000);
    expect(r.lucro).toBe(-1000);
    expect(r.margemDecimos).toBe(-100);
    expect(r.equilibrio).toEqual({ tipo: "impossivel" });
  });

  it("G2 (equilíbrio acima do limite)", () => {
    const r = calcularLucro(
      100000,
      despesas({ produto: 80_000_000, comissao: 3000 }),
    );
    expect(r.totalDespesas).toBe(80_030_000);
    expect(r.lucro).toBe(-79_930_000);
    expect(r.margemDecimos).toBe(-799_300);
    expect(r.equilibrio).toEqual({ tipo: "acima-do-limite" });
  });

  it("H (custos fixos zerados)", () => {
    const r = calcularLucro(10000, despesas({ comissao: 1600 }));
    expect(r.totalDespesas).toBe(1600);
    expect(r.lucro).toBe(8400);
    expect(r.margemDecimos).toBe(840);
    expect(r.equilibrio).toEqual({ tipo: "custos-zerados" });
  });
});

describe("Cenários de cálculo da spec, modo preço", () => {
  it("C (reescrito): margem 25%", () => {
    const r = calcularPreco(A, 250);
    expect(r.tipo).toBe("ok");
    if (r.tipo !== "ok") return;
    expect(r.preco).toBe(10178);
    expect(r.resultado.taxasPlataforma).toBe(2028);
    expect(r.resultado.impostos).toBe(305);
    expect(r.resultado.totalDespesas).toBe(7633);
    expect(r.resultado.lucro).toBe(2545);
    expect(r.resultado.margemDecimos).toBe(250);
    expect(r.resultado.equilibrio).toEqual({ tipo: "preco", centavos: 7037 });
  });

  it("C0: margem 0% dá o preço de equilíbrio", () => {
    const r = calcularPreco(A, 0);
    expect(r).toMatchObject({ tipo: "ok", preco: 7037 });
    if (r.tipo === "ok") expect(r.resultado.lucro).toBe(0);
  });

  it("D (reescrito): comissão + impostos + margem = 100%", () => {
    expect(
      calcularPreco(
        despesas({ produto: 4000, comissao: 3000, impostos: 2000 }),
        500,
      ),
    ).toEqual({ tipo: "sem-preco", motivo: "percentuais-100" });
  });

  it("I: custos fixos zerados", () => {
    expect(calcularPreco(despesas({ comissao: 1600 }), 200)).toEqual({
      tipo: "sem-preco",
      motivo: "custos-zerados",
    });
  });

  it("J: o resultado passa do limite", () => {
    expect(
      calcularPreco(despesas({ produto: 100_000_000, comissao: 5000 }), 499),
    ).toEqual({ tipo: "sem-preco", motivo: "acima-do-limite" });
  });
});

// --- Força bruta independente (garantia 3) -------------------------------------------

/** Linha de percentual com quociente e resto, escrita aqui de novo de propósito. */
function linhaBruta(p: number, bp: number): number {
  const a = p * bp;
  const resto = a % 10000;
  return (a - resto) / 10000 + (2 * resto >= 10000 ? 1 : 0);
}

function custosFixos(d: Despesas): number {
  return (
    d.produto + d.tarifaFixa + d.frete + d.embalagem + d.publicidade + d.outros
  );
}

/**
 * "Menor P a partir do qual" a condição vale, procurado na janela `[centro − 30.000,
 * centro + 30.000]`: desce do topo da janela até o primeiro P em que a condição falha; o
 * resultado é esse P mais um. A condição é `1000 × lucro(P) ≥ margem × P` (margem 0 é o
 * equilíbrio), com as linhas calculadas aqui por quociente e resto, sem chamar o domínio.
 */
function menorAPartirDoQual(
  centro: number,
  d: Despesas,
  margem: number,
): { resultado: number; falhaAcimaDoCentro: boolean } {
  const fixos = custosFixos(d);
  const { comissao, impostos } = d;
  const base = Math.max(1, centro - 30_000);
  let p = centro + 30_000;
  // Quociente e resto de p × taxa ÷ 10.000, atualizados a cada centavo: descer 1 centavo
  // tira exatamente `taxa` do resto (taxa < 10.000, então basta um empréstimo).
  let ra = (p * comissao) % 10000;
  let qa = (p * comissao - ra) / 10000;
  let rb = (p * impostos) % 10000;
  let qb = (p * impostos - rb) / 10000;
  for (; p >= base; p -= 1) {
    const linhas =
      qa + (2 * ra >= 10000 ? 1 : 0) + qb + (2 * rb >= 10000 ? 1 : 0);
    if (1000 * (p - fixos - linhas) < margem * p) break;
    ra -= comissao;
    if (ra < 0) {
      ra += 10000;
      qa -= 1;
    }
    rb -= impostos;
    if (rb < 0) {
      rb += 10000;
      qb -= 1;
    }
  }
  return { resultado: p + 1, falhaAcimaDoCentro: p >= centro };
}

/** Gerador com semente fixa (mulberry32): mesmas entradas em toda execução. */
function gerador(semente: number): () => number {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function despesasAleatorias(aleatorio: () => number): Despesas {
  const inteiro = (max: number) => Math.floor(aleatorio() * (max + 1));
  const talvez = (max: number) => (aleatorio() < 0.3 ? 0 : inteiro(max));
  // Percentuais: metade espalhados em 0–99,99%, metade perto de 100% somados.
  const perto = aleatorio() < 0.5;
  const comissao = perto ? 4000 + inteiro(5999) : inteiro(9999);
  const impostos = perto
    ? Math.min(9999, Math.max(0, 9990 - comissao - inteiro(30)))
    : talvez(3000);
  return {
    produto: talvez(500_000),
    tarifaFixa: talvez(2_000),
    frete: talvez(5_000),
    embalagem: talvez(1_000),
    publicidade: talvez(3_000),
    outros: talvez(2_000),
    comissao,
    impostos,
  };
}

describe("garantias testadas (contracts/dominio.md)", () => {
  it("2. a composição fecha ao centavo", () => {
    const aleatorio = gerador(2);
    for (let i = 0; i < 10_000; i++) {
      const d = despesasAleatorias(aleatorio);
      const preco = 1 + Math.floor(aleatorio() * 100_000_000);
      const r = calcularLucro(preco, d);
      expect(r.custosOperacionais + r.taxasPlataforma + r.impostos).toBe(
        r.totalDespesas,
      );
      expect(r.preco - r.totalDespesas).toBe(r.lucro);
      expect(r.totalDespesas).toBe(
        custosFixos(d) +
          linhaBruta(preco, d.comissao) +
          linhaBruta(preco, d.impostos),
      );
    }
  });

  it("3. equilíbrio igual à força bruta em ±30.000 centavos (10.000 entradas)", () => {
    const aleatorio = gerador(3);
    let conferidos = 0;
    for (let i = 0; i < 10_000; i++) {
      const d = despesasAleatorias(aleatorio);
      const F = custosFixos(d);
      const e = equilibrio(d);
      if (d.comissao + d.impostos >= 10000) {
        expect(e).toEqual({ tipo: "impossivel" });
      } else if (F === 0) {
        expect(e).toEqual({ tipo: "custos-zerados" });
      } else if (e.tipo === "acima-do-limite") {
        // A cota inferior de research §4 já passa do limite.
        expect(
          ((F - 1) * 10000) / (10000 - d.comissao - d.impostos),
        ).toBeGreaterThan(99_000_000);
      } else {
        expect(e.tipo).toBe("preco");
        if (e.tipo !== "preco") continue;
        const bruta = menorAPartirDoQual(e.centavos, d, 0);
        expect(bruta.falhaAcimaDoCentro).toBe(false);
        expect(bruta.resultado).toBe(e.centavos);
        conferidos++;
      }
    }
    expect(conferidos).toBeGreaterThan(5_000);
  });

  it("3. preço sugerido igual à força bruta em ±30.000 centavos (10.000 entradas); 4. margem exibida ≥ desejada", () => {
    const aleatorio = gerador(4);
    let conferidos = 0;
    for (let i = 0; i < 10_000; i++) {
      const d = despesasAleatorias(aleatorio);
      const r = d.comissao + d.impostos;
      const folga = Math.max(0, Math.floor((9999 - r) / 10));
      const margem = Math.floor(aleatorio() * (Math.min(999, folga) + 1));
      const F = custosFixos(d);
      const resultado = calcularPreco(d, margem);
      if (10000 - r - 10 * margem <= 0) {
        expect(resultado).toEqual({
          tipo: "sem-preco",
          motivo: "percentuais-100",
        });
      } else if (F === 0) {
        expect(resultado).toEqual({
          tipo: "sem-preco",
          motivo: "custos-zerados",
        });
      } else if (resultado.tipo === "sem-preco") {
        expect(resultado.motivo).toBe("acima-do-limite");
      } else {
        const bruta = menorAPartirDoQual(resultado.preco, d, margem);
        expect(bruta.falhaAcimaDoCentro).toBe(false);
        expect(bruta.resultado).toBe(resultado.preco);
        expect(resultado.preco).toBeLessThanOrEqual(100_000_000);
        expect(resultado.resultado.margemDecimos).toBeGreaterThanOrEqual(
          margem,
        );
        conferidos++;
      }
    }
    expect(conferidos).toBeGreaterThan(5_000);
  });

  it("5. margem 0% → preço sugerido igual ao equilíbrio", () => {
    const aleatorio = gerador(5);
    for (let i = 0; i < 2_000; i++) {
      const d = despesasAleatorias(aleatorio);
      const preco = calcularPreco(d, 0);
      const e = equilibrio(d);
      if (preco.tipo === "ok") {
        expect(e).toEqual({ tipo: "preco", centavos: preco.preco });
      } else if (preco.motivo === "percentuais-100") {
        expect(e).toEqual({ tipo: "impossivel" });
      } else {
        expect(e.tipo).toBe(preco.motivo);
      }
    }
  });

  it("6. nenhum NaN, Infinity ou inteiro inseguro nos limites de cada campo", () => {
    const pontos = (max: number) => [0, 1, max - 1, max];
    const dinheiro = pontos(100_000_000);
    const taxa = pontos(9999);
    const numeros = (r: ResultadoLucro) => [
      r.preco,
      r.linhaComissao,
      r.linhaImpostos,
      r.custosOperacionais,
      r.taxasPlataforma,
      r.impostos,
      r.totalDespesas,
      r.lucro,
      r.margemDecimos,
      r.equilibrio.tipo === "preco" ? r.equilibrio.centavos : 0,
    ];
    let combinacoes = 0;
    for (const produto of dinheiro)
      for (const tarifaFixa of dinheiro)
        for (const resto of dinheiro)
          for (const comissao of taxa)
            for (const impostos of taxa) {
              const d: Despesas = {
                produto,
                tarifaFixa,
                frete: resto,
                embalagem: resto,
                publicidade: resto,
                outros: resto,
                comissao,
                impostos,
              };
              for (const preco of [1, 2, 99_999_999, 100_000_000]) {
                for (const n of numeros(calcularLucro(preco, d)))
                  expect(Number.isSafeInteger(n)).toBe(true);
              }
              for (const margem of [0, 1, 998, 999]) {
                const r = calcularPreco(d, margem);
                if (r.tipo === "ok") {
                  expect(r.preco).toBeLessThanOrEqual(100_000_000);
                  for (const n of numeros(r.resultado))
                    expect(Number.isSafeInteger(n)).toBe(true);
                }
              }
              combinacoes++;
            }
    expect(combinacoes).toBe(4 ** 5);
  });

  it("todos os campos no máximo", () => {
    const d: Despesas = {
      produto: 100_000_000,
      tarifaFixa: 100_000_000,
      frete: 100_000_000,
      embalagem: 100_000_000,
      publicidade: 100_000_000,
      outros: 100_000_000,
      comissao: 9999,
      impostos: 9999,
    };
    const r = calcularLucro(100_000_000, d);
    expect(r.linhaComissao).toBe(99_990_000);
    expect(r.totalDespesas).toBe(600_000_000 + 2 * 99_990_000);
    expect(r.lucro).toBe(100_000_000 - r.totalDespesas);
    expect(r.equilibrio).toEqual({ tipo: "impossivel" });
    expect(calcularPreco(d, 999)).toEqual({
      tipo: "sem-preco",
      motivo: "percentuais-100",
    });
    expect(calcularPreco({ ...d, comissao: 0, impostos: 0 }, 0)).toEqual({
      tipo: "sem-preco",
      motivo: "acima-do-limite",
    });
  });
});
