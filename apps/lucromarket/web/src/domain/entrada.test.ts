import { describe, expect, it } from "vitest";

import {
  interpretarCenario,
  interpretarDinheiro,
  interpretarMargem,
  interpretarTaxa,
} from "./entrada";
import type { Cenario, Interpretado } from "./tipos";

// T009: research §5 e contracts/dominio.md, "Entrada". Os campos de data-model.md
// (EstadoPagina.precoVenda, .custoProduto, .margem e os sete campos de Cenario) usam três
// regras: dinheiro (o preço com "maior que zero"), taxa e margem.

const valido = (valor: number): Interpretado => ({ tipo: "valido", valor });
const erro = (e: string): Interpretado =>
  ({ tipo: "invalido", erro: e }) as Interpretado;
const preco = (t: string) => interpretarDinheiro(t, { minimoExclusivo: 0 });

describe("Cenários de entrada da spec (RN-010)", () => {
  it.each<[string, string, (t: string) => Interpretado, Interpretado]>([
    ["10,5", "valor", interpretarDinheiro, valido(1050)],
    ["10.5", "valor", interpretarDinheiro, valido(1050)],
    ["1234,56", "valor", interpretarDinheiro, valido(123456)],
    ["1.234,56", "valor", interpretarDinheiro, erro("milhar")],
    ["1.234", "valor", interpretarDinheiro, erro("milhar")],
    ["1,2,3", "valor", interpretarDinheiro, erro("separador")],
    ["10,555", "valor", interpretarDinheiro, erro("casas")],
    ["-5", "valor", interpretarDinheiro, erro("negativo")],
    ["R$ 10", "valor", interpretarDinheiro, erro("simbolo")],
    ["0", "preço de venda", preco, erro("zero")],
    ["0", "custo do produto", interpretarDinheiro, valido(0)],
    ["1000000,01", "valor", interpretarDinheiro, erro("limite")],
    ["16,5", "taxa", interpretarTaxa, valido(1650)],
    ["100", "taxa", interpretarTaxa, erro("limite")],
    ["25,05", "margem desejada", interpretarMargem, erro("casas")],
    ["", "margem desejada", interpretarMargem, { tipo: "vazio" }],
  ])("%s (%s)", (texto, _campo, interpretar, esperado) => {
    expect(interpretar(texto)).toEqual(esperado);
  });
});

describe("cada código de erro, na ordem do contrato", () => {
  it.each<[string, Interpretado]>([
    ["   ", { tipo: "vazio" }],
    ["10%", erro("simbolo")],
    ["$5", erro("simbolo")],
    ["-R$ 5", erro("simbolo")], // símbolo vem antes de negativo
    ["-1.234", erro("negativo")], // negativo vem antes de milhar
    ["12.345.678", erro("milhar")],
    ["1.234,5,6", erro("milhar")], // dois separadores diferentes
    ["1..5", erro("separador")],
    ["1,,", erro("separador")],
    ["abc", erro("formato")],
    ["1 000", erro("formato")],
    ["+5", erro("formato")],
    ["1e3", erro("formato")],
    ["1,", erro("incompleto")],
    [",5", erro("incompleto")],
    [".", erro("incompleto")],
    ["1,234", erro("casas")],
    ["99999999999999999999,999", erro("casas")], // casas antes de limite
    ["99999999999999999999", erro("limite")],
  ])("%j", (texto, esperado) => {
    expect(interpretarDinheiro(texto)).toEqual(esperado);
  });

  it("zero só é erro no preço de venda, depois das casas e antes do limite", () => {
    expect(preco("0,00")).toEqual(erro("zero"));
    expect(preco("0,001")).toEqual(erro("casas"));
    expect(preco("0,01")).toEqual(valido(1));
    expect(interpretarDinheiro("0,00")).toEqual(valido(0));
  });

  it("espaços nas pontas são ignorados", () => {
    expect(interpretarDinheiro("  12,30 ")).toEqual(valido(1230));
  });

  it("zeros à esquerda valem", () => {
    expect(interpretarDinheiro("007,5")).toEqual(valido(750));
  });
});

describe("limites em ±1 na última casa (research §5)", () => {
  it.each<[string, (t: string) => Interpretado, Interpretado]>([
    ["1000000,00", interpretarDinheiro, valido(100_000_000)],
    ["1000000", interpretarDinheiro, valido(100_000_000)],
    ["1000000,01", interpretarDinheiro, erro("limite")],
    ["999999,99", preco, valido(99_999_999)],
    ["1000000,01", preco, erro("limite")],
    ["99,99", interpretarTaxa, valido(9999)],
    ["100", interpretarTaxa, erro("limite")],
    ["100,00", interpretarTaxa, erro("limite")],
    ["0", interpretarTaxa, valido(0)],
    ["99,999", interpretarTaxa, erro("casas")],
    ["99,9", interpretarMargem, valido(999)],
    ["99,95", interpretarMargem, erro("casas")],
    ["100", interpretarMargem, erro("limite")],
    ["0", interpretarMargem, valido(0)],
    ["25", interpretarMargem, valido(250)],
    ["-1", interpretarMargem, erro("negativo")],
  ])("%s", (texto, interpretar, esperado) => {
    expect(interpretar(texto)).toEqual(esperado);
  });
});

describe("o texto digitado nunca é reescrito", () => {
  it("interpretar não altera o objeto do cenário", () => {
    const cenario: Cenario = {
      marketplace: "shopee",
      comissao: " 16,5 ",
      tarifaFixa: "1.234",
      impostos: "",
      frete: "8.5",
      embalagem: "2,",
      publicidade: "R$ 3",
      outros: "0",
    };
    const copia = structuredClone(cenario);
    const interpretado = interpretarCenario(cenario);
    expect(cenario).toEqual(copia);
    expect(interpretado).toEqual({
      marketplace: "shopee",
      comissao: valido(1650),
      tarifaFixa: erro("milhar"),
      impostos: { tipo: "vazio" },
      frete: valido(850),
      embalagem: erro("incompleto"),
      publicidade: erro("simbolo"),
      outros: valido(0),
    });
  });
});
