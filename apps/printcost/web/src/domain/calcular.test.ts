import { describe, expect, it } from "vitest";

import { calcular, interpretarEntradas, type Textos } from "./calcular";
import { CAMPOS } from "./entrada";
import type { Componente, Resultado } from "./tipos";

// T010 — cenários C1–C13 da spec, garantias 1–11 de contracts/dominio.md ("Cálculo") e
// teste combinatório.

const VAZIO: Textos = Object.fromEntries(CAMPOS.map((c) => [c, ""])) as Textos;
const BASE: Partial<Textos> = { precoRolo: "100", pesoRolo: "1000" };

function rodar(textos: Partial<Textos>, desgasteAtivo = false): Resultado {
  return calcular({
    campos: interpretarEntradas({ ...VAZIO, ...BASE, ...textos }),
    desgasteAtivo,
  });
}

const C1: Partial<Textos> = {
  consumo: "80",
  horas: "5",
  minutos: "0",
  potencia: "150",
  tarifa: "1,00",
  valorImpressora: "2500",
  vidaUtil: "5000",
  maoDeObra: "3",
  embalagem: "2",
  outros: "0",
  margem: "30",
  taxas: "10",
};

function comp(r: Resultado, id: Componente["id"]): Componente {
  const c = r.componentes.find((x) => x.id === id);
  if (!c) throw new Error(id);
  return c;
}

type Venda = [preco: bigint, taxas: bigint, lucro: bigint, margem: bigint];

function confere(r: Resultado, custo: bigint, venda: Venda | string): void {
  expect(r.custo).toEqual({ tipo: "ok", centavos: custo });
  if (typeof venda === "string") {
    expect(r.venda).toEqual({ tipo: "sem-preco", motivo: venda });
    return;
  }
  const [preco, taxas, lucro, margemEfetiva] = venda;
  expect(r.venda).toMatchObject({
    tipo: "ok",
    preco,
    taxas,
    lucro,
    margemEfetiva,
  });
}

describe("cenários de cálculo C1–C13", () => {
  it("C1 — referência", () => {
    const r = rodar(C1, true);
    expect(comp(r, "material")).toMatchObject({
      estado: "considerado",
      centavos: 800n,
    });
    expect(comp(r, "energia")).toMatchObject({
      estado: "considerado",
      centavos: 75n,
      kwhCentesimos: 75n,
    });
    expect(comp(r, "desgaste")).toMatchObject({
      estado: "considerado",
      centavos: 250n,
    });
    expect(comp(r, "adicionais")).toMatchObject({
      estado: "considerado",
      centavos: 500n,
    });
    confere(r, 1625n, [2709n, 271n, 813n, 3001n]);
    expect(r.venda).toMatchObject({ semLucro: false });
  });

  it("C2 — margem vazia", () => {
    const r = rodar({ ...C1, margem: "" }, true);
    confere(r, 1625n, "margem-vazia");
  });

  it("C3 — margem 0% e taxas 0%", () => {
    const r = rodar({ ...C1, margem: "0", taxas: "0" }, true);
    confere(r, 1625n, [1625n, 0n, 0n, 0n]);
    expect(r.venda).toMatchObject({ semLucro: true });
  });

  it("C4 — energia não considerada", () => {
    const r = rodar({ consumo: "80", margem: "30" });
    expect(comp(r, "energia")).toMatchObject({
      estado: "nao-considerado",
      motivo: "vazio",
    });
    expect(comp(r, "desgaste")).toMatchObject({
      estado: "nao-considerado",
      motivo: "desabilitado",
    });
    confere(r, 800n, [1143n, 0n, 343n, 3001n]);
  });

  it("C5 — 5,5 h, total exato 8,825 arredondado uma vez", () => {
    const r = rodar({
      consumo: "80",
      horas: "5",
      minutos: "30",
      potencia: "150",
      tarifa: "1,00",
      margem: "30",
      taxas: "10",
    });
    expect(comp(r, "energia")).toMatchObject({
      centavos: 83n,
      kwhCentesimos: 83n,
    });
    confere(r, 883n, [1472n, 147n, 442n, 3003n]);
  });

  it("C6 — menos de 1 h", () => {
    const r = rodar(
      {
        consumo: "12",
        horas: "0",
        minutos: "45",
        potencia: "150",
        tarifa: "1,00",
        valorImpressora: "2500",
        vidaUtil: "5000",
        margem: "50",
      },
      true,
    );
    expect(comp(r, "material")).toMatchObject({ centavos: 120n });
    expect(comp(r, "energia")).toMatchObject({
      centavos: 11n,
      kwhCentesimos: 11n,
    });
    expect(comp(r, "desgaste")).toMatchObject({ centavos: 38n });
    confere(r, 169n, [338n, 0n, 169n, 5000n]);
  });

  it("C7 — mais de 24 h", () => {
    const r = rodar({
      consumo: "450",
      horas: "30",
      minutos: "15",
      potencia: "120",
      tarifa: "0,95",
      margem: "25",
      taxas: "12",
    });
    expect(comp(r, "material")).toMatchObject({ centavos: 4500n });
    expect(comp(r, "energia")).toMatchObject({
      centavos: 345n,
      kwhCentesimos: 363n,
    });
    confere(r, 4845n, [7691n, 923n, 1923n, 2500n]);
  });

  it("C8 — consumo maior que um rolo", () => {
    const r = rodar({
      precoRolo: "120",
      consumo: "1250",
      margem: "0",
      taxas: "0",
    });
    confere(r, 15000n, [15000n, 0n, 0n, 0n]);
  });

  it("C9 — M + T = 100%", () => {
    const r = rodar({ ...C1, margem: "70", taxas: "30" }, true);
    confere(r, 1625n, "soma-100");
  });

  it("C10 — rolo R$ 0,00", () => {
    const r = rodar({ precoRolo: "0", consumo: "50", margem: "30" });
    confere(r, 0n, "custo-zero");
    expect(r.componentes.every((c) => c.participacao === undefined)).toBe(true);
  });

  it("C11 — energia parcial", () => {
    const r = rodar({
      consumo: "80",
      horas: "5",
      potencia: "150",
      margem: "30",
    });
    expect(comp(r, "energia")).toMatchObject({
      estado: "nao-considerado",
      motivo: "incompleto",
      faltam: ["tarifa"],
    });
    confere(r, 800n, [1143n, 0n, 343n, 3001n]);
  });

  it("C12 — desgaste desabilitado com valores mantidos", () => {
    const r = rodar(C1, false);
    expect(comp(r, "desgaste")).toMatchObject({
      estado: "nao-considerado",
      motivo: "desabilitado",
    });
    confere(r, 1375n, [2292n, 229n, 688n, 3002n]);
  });

  it("C13 — valor muito pequeno tratado como custo zero", () => {
    const r = rodar({ precoRolo: "25", consumo: "0,1", margem: "30" });
    expect(comp(r, "material")).toMatchObject({
      estado: "considerado",
      centavos: 0n,
    });
    confere(r, 0n, "custo-zero");
  });
});

describe("garantias de contracts/dominio.md", () => {
  it("1 e 11 — participações inteiras sobre os exatos, só com C > 0", () => {
    const r = rodar(C1, true);
    expect(r.componentes.map((c) => c.participacao)).toEqual([49, 5, 15, 31]);
  });

  it("4 — custo zero nunca vira preço", () => {
    const r = rodar({ precoRolo: "0", consumo: "50", margem: "0" });
    expect(r.venda).toEqual({ tipo: "sem-preco", motivo: "custo-zero" });
  });

  it("5 — preço acima do limite", () => {
    const r = rodar({
      precoRolo: "100000",
      pesoRolo: "0,01",
      consumo: "100000",
      margem: "99,99",
    });
    expect(r.venda).toEqual({
      tipo: "sem-preco",
      motivo: "preco-acima-limite",
    });
  });

  it("6 — percentuais inválidos", () => {
    expect(rodar({ ...C1, taxas: "abc" }).venda).toEqual({
      tipo: "sem-preco",
      motivo: "percentuais-invalidos",
    });
    expect(rodar({ ...C1, margem: "-1" }).venda).toEqual({
      tipo: "sem-preco",
      motivo: "percentuais-invalidos",
    });
  });

  it("6 — taxas vazias valem 0%", () => {
    const r = rodar({ consumo: "80", margem: "30" });
    expect(r.venda).toMatchObject({ tipo: "ok", taxas: 0n });
  });

  it("7 — desgaste desabilitado não lê nem valida os campos", () => {
    const r = rodar({ consumo: "80", valorImpressora: "abc", vidaUtil: "0" });
    expect(r.custo).toEqual({ tipo: "ok", centavos: 800n });
  });

  it("7 — desgaste habilitado: vida útil 0 é inválida e bloqueia o total", () => {
    const r = rodar({ ...C1, vidaUtil: "0" }, true);
    expect(comp(r, "desgaste").estado).toBe("invalido");
    expect(r.custo).toEqual({ tipo: "bloqueado", motivo: "campos-invalidos" });
    expect(r.venda).toEqual({
      tipo: "sem-preco",
      motivo: "custo-indisponivel",
    });
  });

  it("7 — desgaste habilitado e incompleto fica não considerado", () => {
    const r = rodar({ ...C1, valorImpressora: "" }, true);
    expect(comp(r, "desgaste")).toMatchObject({
      estado: "nao-considerado",
      motivo: "incompleto",
      faltam: ["valorImpressora"],
    });
    expect(r.custo).toEqual({ tipo: "ok", centavos: 1375n });
  });

  it("7 — tarifa e valor da impressora 0 entram como R$ 0,00 considerados", () => {
    const r = rodar({ ...C1, tarifa: "0", valorImpressora: "0" }, true);
    expect(comp(r, "energia")).toMatchObject({
      estado: "considerado",
      centavos: 0n,
    });
    expect(comp(r, "desgaste")).toMatchObject({
      estado: "considerado",
      centavos: 0n,
    });
  });

  it("8 — tempo não é exigido sem energia nem desgaste", () => {
    const r = rodar({ consumo: "80", horas: "1,5" });
    expect(r.custo).toEqual({ tipo: "ok", centavos: 800n });
  });

  it("8 — tempo 0 h 0 min com energia em uso é inválido", () => {
    const r = rodar({ ...C1, horas: "0", minutos: "0" });
    expect(comp(r, "energia").estado).toBe("invalido");
    expect(r.custo).toEqual({ tipo: "bloqueado", motivo: "campos-invalidos" });
    expect(r.tempoHoras).toBeNull();
  });

  it("8 — tempo vazio com energia em uso deixa a energia incompleta", () => {
    const r = rodar({ ...C1, horas: "", minutos: "" });
    expect(comp(r, "energia")).toMatchObject({
      estado: "nao-considerado",
      motivo: "incompleto",
      faltam: ["tempo"],
    });
  });

  it("9 — um campo de tempo vazio vale 0", () => {
    expect(rodar({ ...C1, minutos: "" }).tempoHoras).toEqual({
      n: 5n,
      d: 1n,
    });
    expect(rodar({ ...C1, horas: "", minutos: "40" }).tempoHoras).toEqual({
      n: 2n,
      d: 3n,
    });
  });

  it("prioridade FR-018: faltam dados do material antes de campos inválidos", () => {
    const r = rodar({ consumo: "", potencia: "abc" });
    expect(r.custo).toEqual({
      tipo: "bloqueado",
      motivo: "faltam-dados-material",
    });
    expect(comp(r, "material")).toMatchObject({
      faltam: ["consumo"],
    });
  });

  it("material inválido bloqueia o total", () => {
    const r = rodar({ consumo: "80", pesoRolo: "0" });
    expect(comp(r, "material").estado).toBe("invalido");
    expect(r.custo).toEqual({ tipo: "bloqueado", motivo: "campos-invalidos" });
  });

  it("adicionais inválidos bloqueiam o total", () => {
    const r = rodar({ consumo: "80", embalagem: "1.000" });
    expect(comp(r, "adicionais").estado).toBe("invalido");
    expect(r.custo).toMatchObject({ tipo: "bloqueado" });
  });
});

describe("teste combinatório (garantias 3 e 10)", () => {
  const OPCOES: Record<keyof Textos, string[]> = {
    precoRolo: ["", "100", "0", "0,01", "abc", "100000"],
    pesoRolo: ["", "1000", "0", "0,01", "-1", "100000"],
    consumo: ["", "80", "0", "0,01", "1.000", "100000"],
    horas: ["", "5", "0", "9999", "1,5"],
    minutos: ["", "0", "30", "59", "60"],
    potencia: ["", "150", "0", "10000", "x"],
    tarifa: ["", "1", "0", "0,000001", "100", "1,"],
    valorImpressora: ["", "2500", "0", "1000000", "-5"],
    vidaUtil: ["", "5000", "0", "0,01", "1000000"],
    maoDeObra: ["", "3", "0", "1000000", "a"],
    embalagem: ["", "2", "1000000"],
    outros: ["", "0", "1000000", "1,234"],
    margem: ["", "0", "30", "99,99", "100", "x"],
    taxas: ["", "0", "10", "99,99", "abc"],
  };

  // Gerador determinístico (mulberry32) para a amostra ser sempre a mesma.
  function gerador(semente: number): () => number {
    let a = semente;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  it("20.000 combinações sem valor negativo e com o preço mínimo e exato", () => {
    const aleatorio = gerador(20261208);
    for (let i = 0; i < 20000; i++) {
      const textos = Object.fromEntries(
        CAMPOS.map((c) => {
          const op = OPCOES[c];
          return [c, op[Math.floor(aleatorio() * op.length)] ?? ""];
        }),
      ) as Textos;
      const desgaste = aleatorio() < 0.5;
      const r = calcular({
        campos: interpretarEntradas(textos),
        desgasteAtivo: desgaste,
      });
      for (const c of r.componentes) {
        if (c.centavos !== undefined) expect(c.centavos >= 0n).toBe(true);
        if (c.participacao !== undefined) {
          expect(Number.isInteger(c.participacao)).toBe(true);
          expect(c.participacao).toBeGreaterThanOrEqual(0);
          expect(c.participacao).toBeLessThanOrEqual(100);
        }
      }
      if (r.custo.tipo === "ok") expect(r.custo.centavos >= 0n).toBe(true);
      if (r.venda.tipo === "ok") {
        if (r.custo.tipo !== "ok") throw new Error("venda sem custo");
        const C = r.custo.centavos;
        const { preco: P, taxas, lucro, margemEfetiva } = r.venda;
        expect(C > 0n).toBe(true);
        expect(C + taxas + lucro).toBe(P);
        expect(lucro >= 0n && taxas >= 0n).toBe(true);
        expect(margemEfetiva >= 0n && margemEfetiva <= 10000n).toBe(true);
        expect(P <= 10_000_000_000n).toBe(true);
        const mt = BigInt(
          Math.round(
            (Number(textos.margem.replace(",", ".")) +
              Number(textos.taxas.replace(",", ".") || "0")) *
              100,
          ),
        );
        expect(P * (10000n - mt) >= C * 10000n).toBe(true);
        expect((P - 1n) * (10000n - mt) < C * 10000n).toBe(true);
      }
    }
  });
});
