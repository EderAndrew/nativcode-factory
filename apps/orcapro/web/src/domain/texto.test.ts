import { describe, expect, it } from "vitest";

import { LIMITES_TEXTO, lerTexto } from "./texto";

// research §21 (limites), §23 (controles); E8, E19, E20.

describe("LIMITES_TEXTO", () => {
  it("segue research §21", () => {
    expect(LIMITES_TEXTO).toEqual({
      nome: { caracteres: 120 },
      nomeFantasia: { caracteres: 80 },
      endereco: { caracteres: 200, linhas: 3 },
      numero: { caracteres: 20 },
      titulo: { caracteres: 120 },
      descricao: { caracteres: 300, linhas: 6 },
      unidade: { caracteres: 12 },
      despesasDescricao: { caracteres: 60 },
      condicao: { caracteres: 1000, linhas: 15 },
      observacoes: { caracteres: 2000, linhas: 30 },
    });
  });
});

describe("lerTexto", () => {
  const { nome, descricao, endereco, unidade, observacoes } = LIMITES_TEXTO;

  it("remove espaços nas pontas, inclusive não separáveis", () => {
    expect(lerTexto("  Sofia Costa \u00a0", nome)).toEqual({
      situacao: "valido",
      valor: "Sofia Costa",
    });
  });

  it("vazio ou só espaços é vazio", () => {
    expect(lerTexto("", nome)).toEqual({ situacao: "vazio" });
    expect(lerTexto(" \n\t ", descricao)).toEqual({ situacao: "vazio" });
  });

  it("remove caracteres de controle e troca tabulação por espaço", () => {
    expect(lerTexto("Ab\u0000c\u0007d\u007f\u009fe\tf", nome)).toEqual({
      situacao: "valido",
      valor: "Abcde f",
    });
  });

  it("campo de uma linha junta as quebras com espaço", () => {
    expect(lerTexto("Linha 1\r\nLinha 2\nLinha 3", nome)).toEqual({
      situacao: "valido",
      valor: "Linha 1 Linha 2 Linha 3",
    });
  });

  it("campo de várias linhas preserva quebras digitadas (E19) e normaliza CRLF", () => {
    expect(lerTexto("Rua A, 1\r\nSão Paulo, SP", endereco)).toEqual({
      situacao: "valido",
      valor: "Rua A, 1\nSão Paulo, SP",
    });
  });

  it("normaliza para NFC antes de contar", () => {
    const decomposto = "Ação"; // "Ação" decomposto
    expect(lerTexto(decomposto, nome)).toEqual({
      situacao: "valido",
      valor: "Ação",
    });
  });

  it("limite de caracteres, contado em pontos de código (E8)", () => {
    expect(lerTexto("m".repeat(12), unidade).situacao).toBe("valido");
    expect(lerTexto("m".repeat(13), unidade)).toEqual({
      situacao: "invalido",
      erro: "limite",
      detalhe: "12",
    });
    expect(lerTexto("ç".repeat(300), descricao).situacao).toBe("valido");
    expect(lerTexto("ç".repeat(301), descricao)).toMatchObject({
      erro: "limite",
    });
  });

  it("limite de linhas nos campos de várias linhas", () => {
    expect(lerTexto("a\nb\nc", endereco).situacao).toBe("valido");
    expect(lerTexto("a\nb\nc\nd", endereco)).toEqual({
      situacao: "invalido",
      erro: "limite",
      detalhe: "3 linhas",
    });
    expect(lerTexto(Array(30).fill("x").join("\n"), observacoes).situacao).toBe(
      "valido",
    );
    expect(lerTexto(Array(31).fill("x").join("\n"), observacoes)).toMatchObject(
      { erro: "limite" },
    );
  });

  it("recusa caractere que a fonte do PDF não desenha, dizendo qual (E20)", () => {
    expect(lerTexto("Bolo 🎂", nome)).toEqual({
      situacao: "invalido",
      erro: "caractere",
      detalhe: "🎂",
    });
    expect(lerTexto("Preço ≈ 10", nome)).toMatchObject({
      erro: "caractere",
      detalhe: "≈",
    });
    expect(lerTexto("Ação “aspas” — ½ m² … ‘ok’ • €", nome)).toMatchObject({
      erro: "caractere",
      detalhe: "€",
    });
    expect(lerTexto("Ação “aspas” — ½ m² … ‘ok’ •", nome).situacao).toBe(
      "valido",
    );
  });
});
