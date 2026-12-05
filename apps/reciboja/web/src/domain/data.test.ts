/* eslint-disable turbo/no-undeclared-env-vars -- TZ só é trocado dentro do teste, para simular fusos (E15); não afeta o cache. */
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { dataPorExtenso, hojeLocal, interpretarData } from "./data";

// research §9; E14, E15; data-model.md EstadoFormulario.data.

describe("hojeLocal usa os componentes locais, nunca UTC (E15)", () => {
  let tzOriginal: string | undefined;
  beforeEach(() => {
    tzOriginal = process.env.TZ;
  });
  afterEach(() => {
    if (tzOriginal === undefined) delete process.env.TZ;
    else process.env.TZ = tzOriginal;
  });

  it("23h30 em São Paulo ainda é o mesmo dia, embora já seja amanhã em UTC", () => {
    process.env.TZ = "America/Sao_Paulo";
    const agora = new Date("2026-12-05T02:30:00Z");
    expect(agora.toISOString().slice(0, 10)).toBe("2026-12-05");
    expect(hojeLocal(agora)).toBe("2026-12-04");
  });

  it("logo depois da meia-noite em Tóquio já é o dia seguinte", () => {
    process.env.TZ = "Asia/Tokyo";
    const agora = new Date("2026-12-04T15:05:00Z");
    expect(hojeLocal(agora)).toBe("2026-12-05");
  });

  it("completa mês e dia com zero", () => {
    expect(hojeLocal(new Date(2026, 0, 5, 12))).toBe("2026-01-05");
  });
});

describe("interpretarData", () => {
  const hoje = "2026-12-05";

  it.each([
    "2026-12-05",
    "2026-12-04",
    "1900-01-01",
    "2024-02-29",
    "2000-02-29",
  ])("aceita %s", (data) => {
    expect(interpretarData(data, hoje)).toEqual({
      situacao: "valido",
      valor: data,
    });
  });

  it("vazio", () => {
    expect(interpretarData("", hoje)).toEqual({ situacao: "vazio" });
  });

  it.each([
    "2026-02-31",
    "2025-02-29",
    "1900-02-29",
    "2026-13-01",
    "2026-00-10",
    "05/12/2026",
    "2026-1-5",
    "abc",
  ])("inválida: %s", (data) => {
    expect(interpretarData(data, hoje)).toEqual({
      situacao: "invalido",
      erro: "data-invalida",
    });
  });

  it("futura (amanhã no fuso local)", () => {
    expect(interpretarData("2026-12-06", hoje)).toEqual({
      situacao: "invalido",
      erro: "data-futura",
    });
  });

  it("anterior a 1900", () => {
    expect(interpretarData("1899-12-31", hoje)).toEqual({
      situacao: "invalido",
      erro: "data-antiga",
    });
  });
});

describe("dataPorExtenso", () => {
  it.each([
    ["2026-12-04", "4 de dezembro de 2026"],
    ["2026-01-01", "1 de janeiro de 2026"],
    ["2024-02-29", "29 de fevereiro de 2024"],
    ["1900-03-15", "15 de março de 1900"],
  ])("%s → %s", (data, esperado) => {
    expect(dataPorExtenso(data)).toBe(esperado);
  });

  it("não desloca o dia em fuso negativo", () => {
    const tz = process.env.TZ;
    process.env.TZ = "America/Manaus";
    try {
      expect(dataPorExtenso("2026-12-01")).toBe("1 de dezembro de 2026");
    } finally {
      if (tz === undefined) delete process.env.TZ;
      else process.env.TZ = tz;
    }
  });
});
