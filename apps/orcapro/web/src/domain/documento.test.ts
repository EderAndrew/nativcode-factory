import { describe, expect, it } from "vitest";

import { formatarDocumento, lerDocumento } from "./documento";

// research §8 (regras do ReciboJá, reescritas); E17. Os números são fictícios, gerados
// só para passar no dígito verificador.

describe("lerDocumento", () => {
  it.each([
    ["529.982.247-25", "52998224725"],
    ["52998224725", "52998224725"],
    [" 529 982 247 25 ", "52998224725"],
  ])("CPF válido %j", (texto, numero) => {
    expect(lerDocumento(texto)).toEqual({
      situacao: "valido",
      valor: { tipo: "cpf", numero },
    });
  });

  it.each([
    ["12.345.678/0001-95", "12345678000195"],
    ["11222333000181", "11222333000181"],
  ])("CNPJ numérico válido %j", (texto, numero) => {
    expect(lerDocumento(texto)).toEqual({
      situacao: "valido",
      valor: { tipo: "cnpj", numero },
    });
  });

  it("CNPJ alfanumérico válido, com letras minúsculas normalizadas", () => {
    // Exemplo da Receita Federal (CNPJ alfanumérico): 12.ABC.345/01DE-35.
    expect(lerDocumento("12.ABC.345/01DE-35")).toEqual({
      situacao: "valido",
      valor: { tipo: "cnpj", numero: "12ABC34501DE35" },
    });
    expect(lerDocumento("12.abc.345/01de-35")).toMatchObject({
      situacao: "valido",
    });
  });

  it("vazio é aceito (opcional)", () => {
    expect(lerDocumento("")).toEqual({ situacao: "vazio" });
    expect(lerDocumento(" ./- ")).toEqual({ situacao: "vazio" });
  });

  it.each([
    "529.982.247-24", // DV
    "111.111.111-11", // sequência
    "12.345.678/0001-96", // DV
    "00.000.000/0000-00",
    "12.ABC.345/01DE-36",
    "1234567890", // tamanho
    "123456789012345",
    "12.ABC.345/01DE-3A", // DV com letra
    "5299822472X",
  ])("inválido %j", (texto) => {
    expect(lerDocumento(texto)).toMatchObject({
      situacao: "invalido",
      erro: "documento",
    });
  });
});

describe("formatarDocumento", () => {
  it("CPF e CNPJ com a pontuação usual", () => {
    expect(formatarDocumento({ tipo: "cpf", numero: "52998224725" })).toBe(
      "529.982.247-25",
    );
    expect(formatarDocumento({ tipo: "cnpj", numero: "12345678000195" })).toBe(
      "12.345.678/0001-95",
    );
    expect(formatarDocumento({ tipo: "cnpj", numero: "12ABC34501DE35" })).toBe(
      "12.ABC.345/01DE-35",
    );
  });
});
