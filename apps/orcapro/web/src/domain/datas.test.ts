import { describe, expect, it } from "vitest";

import {
  DATA_MINIMA,
  formatarData,
  hoje,
  lerData,
  lerValidade,
  vencimento,
} from "./datas";

// research §7; E15, E16. Datas como texto `AAAA-MM-DD`; nenhuma conta depende de fuso.

describe("hoje", () => {
  it("usa a data local do fuso, nunca a UTC (perto da meia-noite)", () => {
    // 02:30 UTC de 06/12 ainda é 05/12 em São Paulo (UTC−3).
    const instante = new Date("2026-12-06T02:30:00Z");
    expect(hoje(instante, "America/Sao_Paulo")).toBe("2026-12-05");
    expect(hoje(instante, "UTC")).toBe("2026-12-06");
    // 23:59 local em Tóquio (UTC+9) já é 07/12 lá.
    expect(hoje(new Date("2026-12-06T14:59:00Z"), "Asia/Tokyo")).toBe(
      "2026-12-06",
    );
    expect(hoje(new Date("2026-12-06T15:00:00Z"), "Asia/Tokyo")).toBe(
      "2026-12-07",
    );
  });

  it("sem fuso, usa os componentes locais do relógio", () => {
    const agora = new Date(2026, 0, 2, 0, 5); // 02/01/2026 00:05 local
    expect(hoje(agora)).toBe("2026-01-02");
  });
});

describe("lerData", () => {
  it.each(["2026-12-06", "2024-02-29", DATA_MINIMA, "2030-01-01"])(
    "aceita %s, passado ou futuro (E16)",
    (texto) => {
      expect(lerData(texto)).toEqual({ situacao: "valido", valor: texto });
    },
  );

  it("vazio", () => {
    expect(lerData("")).toEqual({ situacao: "vazio" });
  });

  it.each([
    "2025-02-29",
    "2026-13-01",
    "2026-12-32",
    "06/12/2026",
    "1899-12-31",
    "abc",
  ])("recusa %s", (texto) => {
    expect(lerData(texto)).toMatchObject({
      situacao: "invalido",
      erro: "formato",
    });
  });
});

describe("lerValidade", () => {
  it.each([
    ["1", 1],
    ["15", 15],
    ["365", 365],
    [" 30 ", 30],
  ])("aceita %j", (texto, dias) => {
    expect(lerValidade(texto)).toEqual({ situacao: "valido", valor: dias });
  });

  it("vazio", () => {
    expect(lerValidade(" ")).toEqual({ situacao: "vazio" });
  });

  it.each(["0", "366", "-1", "1,5", "15 dias", "abc", "1000"])(
    "recusa %j: fora de 1–365 (E15)",
    (texto) => {
      expect(lerValidade(texto)).toMatchObject({
        situacao: "invalido",
        erro: "faixa",
      });
    },
  );
});

describe("vencimento", () => {
  it.each([
    ["2026-12-06", 15, "2026-12-21"],
    ["2026-01-20", 15, "2026-02-04"], // virada de mês
    ["2026-12-20", 15, "2027-01-04"], // virada de ano
    ["2028-02-14", 15, "2028-02-29"], // bissexto
    ["2027-02-14", 15, "2027-03-01"], // não bissexto
    ["2028-02-29", 1, "2028-03-01"],
    ["2026-12-06", 365, "2027-12-06"],
    ["2027-03-01", 365, "2028-02-29"], // 365 dias atravessando 29/02
    ["2026-03-08", 1, "2026-03-09"], // sem horário de verão
  ])("%s + %i dias = %s", (emissao, dias, esperado) => {
    expect(vencimento(emissao, dias)).toBe(esperado);
  });

  it("recusa data inexistente", () => {
    expect(() => vencimento("2026-02-30", 1)).toThrow(RangeError);
  });
});

describe("formatarData", () => {
  it("dd/mm/aaaa, sem deslocamento de fuso", () => {
    expect(formatarData("2026-12-06")).toBe("06/12/2026");
    expect(formatarData("2027-01-01")).toBe("01/01/2027");
    expect(formatarData("2028-02-29")).toBe("29/02/2028");
  });
});
