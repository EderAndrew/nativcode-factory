import { describe, expect, it } from "vitest";

import { interpretarDocumento } from "./documento";

// research §7; E7, E8, E8a; data-model.md EstadoFormulario.emitenteDocumento,
// EstadoFormulario.pagadorDocumento e DocumentoPessoa. Números de teste calculados à
// parte (validation.md, T011); 12ABC34501DE35 é o exemplo publicado pela Receita.

function valido(texto: string) {
  const campo = interpretarDocumento(texto);
  if (campo.situacao !== "valido")
    throw new Error(`${texto}: ${JSON.stringify(campo)}`);
  return campo.valor;
}

function invalido(texto: string) {
  const campo = interpretarDocumento(texto);
  if (campo.situacao !== "invalido")
    throw new Error(`${texto}: ${JSON.stringify(campo)}`);
  return campo;
}

describe("CPF", () => {
  it.each([
    "529.982.247-25",
    "52998224725",
    " 529 982 247 25 ",
    "529.982.247/25",
  ])("válido: %j", (texto) => {
    expect(valido(texto)).toEqual({
      tipo: "cpf",
      normalizado: "52998224725",
      formatado: "529.982.247-25",
    });
  });

  it("outro válido", () => {
    expect(valido("12345678909").formatado).toBe("123.456.789-09");
  });

  it.each(["529.982.247-24", "52998224715", "12345678900"])(
    "dígitos errados: %s",
    (texto) => {
      expect(invalido(texto)).toEqual({
        situacao: "invalido",
        erro: "documento-digitos",
        detalhe: "cpf",
      });
    },
  );

  it.each(["000.000.000-00", "11111111111", "99999999999"])(
    "sequência igual: %s",
    (texto) => {
      expect(invalido(texto).erro).toBe("documento-digitos");
    },
  );
});

describe("CNPJ numérico e alfanumérico", () => {
  it.each([
    ["11.222.333/0001-81", "11222333000181", "11.222.333/0001-81"],
    ["11222333000181", "11222333000181", "11.222.333/0001-81"],
    ["12.ABC.345/01DE-35", "12ABC34501DE35", "12.ABC.345/01DE-35"],
    ["12abc34501de35", "12ABC34501DE35", "12.ABC.345/01DE-35"],
    [" 12.abc.345/01de-35 ", "12ABC34501DE35", "12.ABC.345/01DE-35"],
    ["A1B2C3D4E5F668", "A1B2C3D4E5F668", "A1.B2C.3D4/E5F6-68"],
  ])("válido: %j", (texto, normalizado, formatado) => {
    expect(valido(texto)).toEqual({ tipo: "cnpj", normalizado, formatado });
  });

  it.each(["11.222.333/0001-82", "12.ABC.345/01DE-36", "A1B2C3D4E5F667"])(
    "dígitos errados: %s",
    (texto) => {
      expect(invalido(texto)).toEqual({
        situacao: "invalido",
        erro: "documento-digitos",
        detalhe: "cnpj",
      });
    },
  );

  it.each(["00000000000000", "11111111111111"])("todos iguais: %s", (texto) => {
    expect(invalido(texto).erro).toBe("documento-digitos");
  });

  it("dígitos verificadores precisam ser números", () => {
    expect(invalido("12ABC34501DEAB").erro).toBe("documento-tamanho");
  });
});

describe("tamanho e caracteres", () => {
  it.each([
    "123",
    "5299822472",
    "529982247251",
    "1122233300018",
    "112223330001811",
    "529.982.247-2#",
    "ABCDEFGHIJK",
  ])("recusado: %j", (texto) => {
    expect(invalido(texto).erro).toBe("documento-tamanho");
  });

  it.each(["", "   ", ".-/"])("vazio: %j", (texto) => {
    expect(interpretarDocumento(texto)).toEqual({ situacao: "vazio" });
  });
});
