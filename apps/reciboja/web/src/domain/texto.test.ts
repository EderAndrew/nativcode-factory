import { describe, expect, it } from "vitest";

import { interpretarTexto } from "./texto";

// research §8; E9, E11, E12, E16, E20; data-model.md EstadoFormulario.emitenteNome,
// EstadoFormulario.pagadorNome, EstadoFormulario.descricao, EstadoFormulario.cidade,
// EstadoFormulario.numero e EstadoFormulario.formaOutros.

describe("interpretarTexto", () => {
  it("remove espaços nas pontas; só espaços é vazio (FR-085)", () => {
    expect(interpretarTexto("  Ana  ", 120)).toEqual({
      situacao: "valido",
      valor: "Ana",
    });
    expect(interpretarTexto("   \u00a0 ", 120)).toEqual({ situacao: "vazio" });
    expect(interpretarTexto("", 120)).toEqual({ situacao: "vazio" });
  });

  it("aceita acentos, &, apóstrofos e hifens (E9)", () => {
    const nome = "Conceição & Filhos D'Ávila-Ltda.";
    expect(interpretarTexto(nome, 120)).toEqual({
      situacao: "valido",
      valor: nome,
    });
  });

  it("junta acentos decompostos (NFC)", () => {
    expect(interpretarTexto("José", 120)).toEqual({
      situacao: "valido",
      valor: "José",
    });
  });

  it("remove caracteres de controle; tab vira espaço (E11)", () => {
    expect(interpretarTexto("Ana\u0000\u0007 Maria\u007f\u0085", 120)).toEqual({
      situacao: "valido",
      valor: "Ana Maria",
    });
    expect(interpretarTexto("Ana\tMaria", 120)).toEqual({
      situacao: "valido",
      valor: "Ana Maria",
    });
  });

  it("marcação fica como texto literal (E11)", () => {
    const texto = "<script>alert(1)</script>";
    expect(interpretarTexto(texto, 120)).toEqual({
      situacao: "valido",
      valor: texto,
    });
  });

  it("quebra de linha vira espaço em campo de uma linha", () => {
    expect(interpretarTexto("Ana\nMaria\r\nSilva", 120)).toEqual({
      situacao: "valido",
      valor: "Ana Maria Silva",
    });
  });

  it("preserva quebras na descrição (E12) e limita as linhas", () => {
    const opcoes = { multilinha: true, maxLinhas: 6 };
    expect(
      interpretarTexto("Linha 1\r\nLinha 2\n\nLinha 4", 300, opcoes),
    ).toEqual({
      situacao: "valido",
      valor: "Linha 1\nLinha 2\n\nLinha 4",
    });
    expect(interpretarTexto("1\n2\n3\n4\n5\n6\n7", 300, opcoes)).toEqual({
      situacao: "invalido",
      erro: "linhas-demais",
      detalhe: "6",
    });
  });

  it("limite de caracteres em pontos de código, depois de limpar", () => {
    expect(interpretarTexto("a".repeat(120), 120).situacao).toBe("valido");
    expect(interpretarTexto(` ${"a".repeat(120)} `, 120).situacao).toBe(
      "valido",
    );
    expect(interpretarTexto("a".repeat(121), 120)).toEqual({
      situacao: "invalido",
      erro: "muito-longo",
      detalhe: "120",
    });
    expect(interpretarTexto("ç".repeat(20), 20).situacao).toBe("valido");
  });

  it("recusa caractere que a fonte do documento não tem (E20)", () => {
    expect(interpretarTexto("Café ☕", 120)).toEqual({
      situacao: "invalido",
      erro: "caractere-nao-suportado",
      detalhe: "☕",
    });
    expect(interpretarTexto("Preço €10", 120)).toEqual({
      situacao: "invalido",
      erro: "caractere-nao-suportado",
      detalhe: "€",
    });
    expect(interpretarTexto("😀", 120)).toMatchObject({ detalhe: "😀" });
  });

  it("preserva zeros à esquerda (E16)", () => {
    expect(interpretarTexto("001", 20)).toEqual({
      situacao: "valido",
      valor: "001",
    });
  });
});
