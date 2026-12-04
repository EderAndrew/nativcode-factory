import { describe, expect, test } from "vitest";
import { LIMITES, validarMensagem } from "./validacao.ts";

const valida = {
  email: "visitante@exemplo.test",
  titulo: "Uma ideia",
  mensagem: "Gostaria de sugerir um produto.",
};

function campos(entrada: Record<string, string | undefined>) {
  const resultado = validarMensagem(entrada);
  return resultado.ok ? [] : resultado.campos;
}

describe("validarMensagem", () => {
  test("limites conforme data-model.md", () => {
    expect(LIMITES).toEqual({
      email: { max: 254 },
      titulo: { min: 3, max: 120 },
      mensagem: { min: 10, max: 5000 },
    });
  });

  test("aceita e devolve os campos sem espaços nas pontas", () => {
    const resultado = validarMensagem({
      email: "  visitante@exemplo.test ",
      titulo: "  Uma ideia  ",
      mensagem: "\n Gostaria de sugerir um produto. \n",
    });
    expect(resultado).toEqual({ ok: true, dados: valida });
  });

  test("ignora campos extras", () => {
    expect(validarMensagem({ ...valida, outro: "x" }).ok).toBe(true);
  });

  test("campos ausentes ou só com espaços são inválidos", () => {
    expect(campos({})).toEqual(["email", "titulo", "mensagem"]);
    expect(campos({ email: "  ", titulo: " \t ", mensagem: "   " })).toEqual([
      "email",
      "titulo",
      "mensagem",
    ]);
  });

  test("bordas do título: 3 a 120", () => {
    expect(campos({ ...valida, titulo: "ab" })).toEqual(["titulo"]);
    expect(campos({ ...valida, titulo: "abc" })).toEqual([]);
    expect(campos({ ...valida, titulo: "a".repeat(120) })).toEqual([]);
    expect(campos({ ...valida, titulo: "a".repeat(121) })).toEqual(["titulo"]);
  });

  test("bordas da mensagem: 10 a 5000", () => {
    expect(campos({ ...valida, mensagem: "a".repeat(9) })).toEqual([
      "mensagem",
    ]);
    expect(campos({ ...valida, mensagem: "a".repeat(10) })).toEqual([]);
    expect(campos({ ...valida, mensagem: "a".repeat(5000) })).toEqual([]);
    expect(campos({ ...valida, mensagem: "a".repeat(5001) })).toEqual([
      "mensagem",
    ]);
  });

  test("bordas do e-mail: até 254", () => {
    const local = "a".repeat(64);
    const dominio = (n: number) =>
      `${"b".repeat(n - local.length - 1 - ".test".length)}.test`;
    const de254 = `${local}@${dominio(254)}`;
    expect(de254).toHaveLength(254);
    expect(campos({ ...valida, email: de254 })).toEqual([]);
    expect(campos({ ...valida, email: `${local}@${dominio(255)}` })).toEqual([
      "email",
    ]);
  });

  test("e-mail em formato inválido", () => {
    for (const email of [
      "sem-arroba",
      "a@b",
      "a b@exemplo.test",
      "@exemplo.test",
    ]) {
      expect(campos({ ...valida, email })).toEqual(["email"]);
    }
  });

  test("conta caracteres por code point (emoji conta 1)", () => {
    expect(campos({ ...valida, titulo: "😀😀😀" })).toEqual([]);
    expect(campos({ ...valida, titulo: "😀".repeat(120) })).toEqual([]);
    expect(campos({ ...valida, titulo: "😀".repeat(121) })).toEqual(["titulo"]);
  });

  test("título e e-mail recusam caracteres de controle (CR, LF, TAB e outros)", () => {
    for (const c of ["\r", "\n", "\t", "\u0000", "\u001b", "\u007f"]) {
      expect(campos({ ...valida, titulo: `Uma${c}ideia` })).toEqual(["titulo"]);
      expect(
        campos({ ...valida, email: `visi${c}tante@exemplo.test` }),
      ).toEqual(["email"]);
    }
  });

  test("mensagem aceita quebras de linha (LF e CRLF, normalizadas) e recusa outros controles", () => {
    const resultado = validarMensagem({
      ...valida,
      mensagem: "Linha um\r\nLinha dois\nfim",
    });
    expect(resultado).toEqual({
      ok: true,
      dados: { ...valida, mensagem: "Linha um\nLinha dois\nfim" },
    });
    expect(campos({ ...valida, mensagem: "Linha\tcom tab no meio" })).toEqual([
      "mensagem",
    ]);
    expect(campos({ ...valida, mensagem: "Linha com \u0000 nulo" })).toEqual([
      "mensagem",
    ]);
  });

  test("CRLF conta como uma quebra no limite da mensagem", () => {
    const texto = `${"a".repeat(2499)}\r\n${"a".repeat(2500)}`;
    expect(campos({ ...valida, mensagem: texto })).toEqual([]);
  });
});
