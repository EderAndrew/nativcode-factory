import { describe, expect, it } from "vitest";

import { formatarTelefone, lerEmail, lerTelefone } from "./contato";

// research §8; E18. Números e endereços fictícios.

describe("lerTelefone", () => {
  it.each([
    ["(11) 99999-1234", "11999991234"],
    ["11999991234", "11999991234"],
    ["(11) 3333-4444", "1133334444"],
    ["+55 11 99999-1234", "11999991234"],
    ["55 (21) 3333.4444", "2133334444"],
    ["+5511999991234", "11999991234"],
    ["(99) 98888-7777", "99988887777"],
  ])("aceita %j", (texto, digitos) => {
    expect(lerTelefone(texto)).toEqual({ situacao: "valido", valor: digitos });
  });

  it("vazio é aceito (opcional)", () => {
    expect(lerTelefone("  ")).toEqual({ situacao: "vazio" });
  });

  it.each([
    "99999-1234", // sem DDD
    "(10) 99999-1234", // DDD < 11
    "(01) 3333-4444",
    "(11) 89999-1234", // 11 dígitos sem o 9
    "119999912345", // 12 dígitos sem 55
    "+1 415 555 0100",
    "(11) 9999a-1234",
    "11 99999 1234 ramal 2",
  ])("recusa %j", (texto) => {
    expect(lerTelefone(texto)).toMatchObject({ situacao: "invalido" });
  });

  it("recusa acima de 20 caracteres", () => {
    expect(lerTelefone("+55 (11) 9 9999 - 1234 ")).toMatchObject({
      situacao: "invalido",
      erro: "limite",
    });
  });
});

describe("formatarTelefone", () => {
  it("celular e fixo", () => {
    expect(formatarTelefone("11999991234")).toBe("(11) 99999-1234");
    expect(formatarTelefone("1133334444")).toBe("(11) 3333-4444");
  });
});

describe("lerEmail", () => {
  it.each([
    ["oi@exemplo.test", "oi@exemplo.test"],
    [
      "  Nome.Sobrenome+orc@sub.exemplo.test ",
      "Nome.Sobrenome+orc@sub.exemplo.test",
    ],
  ])("aceita %j", (texto, email) => {
    expect(lerEmail(texto)).toEqual({ situacao: "valido", valor: email });
  });

  it("vazio é aceito (opcional)", () => {
    expect(lerEmail("")).toEqual({ situacao: "vazio" });
  });

  it.each([
    "oi",
    "oi@",
    "@exemplo.test",
    "oi@exemplo",
    "o i@exemplo.test",
    "oi@@exemplo.test",
    "oi@exemplo.test.",
  ])("recusa %j", (texto) => {
    expect(lerEmail(texto)).toMatchObject({
      situacao: "invalido",
      erro: "formato",
    });
  });

  it("recusa acima de 100 caracteres e caractere que a fonte não desenha", () => {
    const longo = `${"a".repeat(90)}@exemplo.test`;
    expect(lerEmail(longo)).toMatchObject({ erro: "limite" });
    expect(lerEmail("ação@exemplo.test")).toMatchObject({ situacao: "valido" });
    expect(lerEmail("oi😀@exemplo.test")).toMatchObject({ erro: "caractere" });
  });
});
