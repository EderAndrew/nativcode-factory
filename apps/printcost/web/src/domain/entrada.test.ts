import { describe, expect, it } from "vitest";

import { interpretar, REGRAS, type CampoId } from "./entrada";
import { fracao } from "./fracao";

// T009 — cenários E1–E15 da spec, códigos de erro na ordem de contracts/dominio.md e os
// limites de research §4 em ±1 unidade da última casa.

describe("cenários de entrada E1–E15", () => {
  it.each<[string, CampoId, string, unknown]>([
    ["E1", "precoRolo", "10.5", { estado: "valido", valor: fracao(21n, 2n) }],
    ["E2", "precoRolo", "10,5", { estado: "valido", valor: fracao(21n, 2n) }],
    ["E3", "precoRolo", "2500", { estado: "valido", valor: fracao(2500n, 1n) }],
    ["E4", "pesoRolo", "1.000", { estado: "invalido", erro: "milhar" }],
    ["E5", "precoRolo", "2.500,00", { estado: "invalido", erro: "milhar" }],
    ["E6", "precoRolo", "10,555", { estado: "invalido", erro: "casas" }],
    ["E7", "consumo", "-5", { estado: "invalido", erro: "negativo" }],
    ["E8", "consumo", "abc", { estado: "invalido", erro: "nao-numerico" }],
    [
      "E9",
      "tarifa",
      "0,812345",
      { estado: "valido", valor: fracao(812345n, 1000000n) },
    ],
    ["E10", "tarifa", "0,8123456", { estado: "invalido", erro: "casas" }],
    ["E11", "horas", "1,5", { estado: "invalido", erro: "casas" }],
    ["E12", "minutos", "60", { estado: "invalido", erro: "maximo" }],
    ["E13", "margem", "4.99", { estado: "valido", valor: fracao(499n, 100n) }],
    ["E14", "consumo", "80,5", { estado: "valido", valor: fracao(161n, 2n) }],
    ["E15", "potencia", "0", { estado: "invalido", erro: "minimo" }],
  ])("%s: %s = %j", (_id, campo, texto, esperado) => {
    expect(interpretar(texto, REGRAS[campo])).toEqual(esperado);
  });
});

describe("códigos de erro, na ordem de verificação", () => {
  const r = REGRAS.precoRolo;
  it.each([
    ["", "vazio"],
    ["   ", "vazio"],
    ["-1", "negativo"],
    ["-1.000", "negativo"],
    ["1.000", "milhar"],
    ["12.345.678", "milhar"],
    ["1.000,5", "milhar"],
    ["1.2.3", "separadores"],
    ["1,2,3", "separadores"],
    ["1,2.3", "separadores"],
    ["abc", "nao-numerico"],
    ["1e5", "nao-numerico"],
    ["+5", "nao-numerico"],
    ["1 000", "nao-numerico"],
    ["R$ 5", "nao-numerico"],
    ["1,", "incompleto"],
    [",5", "incompleto"],
    [".", "incompleto"],
    ["1,234", "casas"],
  ])("%j → %s", (texto, erro) => {
    const r2 = interpretar(texto, r);
    if (erro === "vazio") expect(r2).toEqual({ estado: "vazio" });
    else expect(r2).toEqual({ estado: "invalido", erro });
  });

  it("remove espaços nas pontas e aceita zeros à esquerda", () => {
    expect(interpretar("  007,50 ", r)).toEqual({
      estado: "valido",
      valor: fracao(15n, 2n),
    });
  });

  it("na tarifa (6 casas), 1.000 é decimal e vale 1", () => {
    expect(interpretar("1.000", REGRAS.tarifa)).toEqual({
      estado: "valido",
      valor: fracao(1n, 1n),
    });
    expect(interpretar("1.000,5", REGRAS.tarifa)).toEqual({
      estado: "invalido",
      erro: "milhar",
    });
  });

  it("horas e minutos são inteiros", () => {
    expect(interpretar("5,", REGRAS.horas)).toEqual({
      estado: "invalido",
      erro: "incompleto",
    });
    expect(interpretar("5,0", REGRAS.minutos)).toEqual({
      estado: "invalido",
      erro: "casas",
    });
    expect(interpretar("1.000", REGRAS.horas)).toEqual({
      estado: "invalido",
      erro: "milhar",
    });
  });
});

describe("limites por campo (research §4) em ±1 na última casa", () => {
  // [campo, abaixo do mínimo ou null, mínimo aceito, máximo aceito, acima do máximo]
  const casos: [CampoId, string | null, string, string, string][] = [
    ["precoRolo", null, "0", "100000", "100000,01"],
    ["pesoRolo", "0", "0,01", "100000", "100000,01"],
    ["consumo", "0", "0,01", "100000", "100000,01"],
    ["horas", null, "0", "9999", "10000"],
    ["minutos", null, "0", "59", "60"],
    ["potencia", "0", "0,01", "10000", "10000,01"],
    ["tarifa", null, "0", "100", "100,000001"],
    ["valorImpressora", null, "0", "1000000", "1000000,01"],
    ["vidaUtil", "0", "0,01", "1000000", "1000000,01"],
    ["maoDeObra", null, "0", "1000000", "1000000,01"],
    ["embalagem", null, "0", "1000000", "1000000,01"],
    ["outros", null, "0", "1000000", "1000000,01"],
    ["margem", null, "0", "99,99", "100"],
    ["taxas", null, "0", "99,99", "100"],
  ];

  it.each(casos)("%s", (campo, abaixo, minimo, maximo, acima) => {
    const regra = REGRAS[campo];
    if (abaixo !== null)
      expect(interpretar(abaixo, regra)).toEqual({
        estado: "invalido",
        erro: "minimo",
      });
    expect(interpretar(minimo, regra).estado).toBe("valido");
    expect(interpretar(maximo, regra).estado).toBe("valido");
    expect(interpretar(acima, regra)).toEqual({
      estado: "invalido",
      erro: "maximo",
    });
  });

  it("zero onde se exige > 0 também vale com casas (0,00)", () => {
    expect(interpretar("0,00", REGRAS.pesoRolo)).toEqual({
      estado: "invalido",
      erro: "minimo",
    });
  });
});

describe("o texto nunca é reescrito", () => {
  it("interpretar não altera a entrada nem devolve texto novo", () => {
    const texto = " 10,50 ";
    const r = interpretar(texto, REGRAS.precoRolo);
    expect(texto).toBe(" 10,50 ");
    expect(Object.keys(r).sort()).toEqual(["estado", "valor"]);
  });
});
