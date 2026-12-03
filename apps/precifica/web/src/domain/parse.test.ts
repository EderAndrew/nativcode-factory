import { describe, expect, it } from "vitest";

import { parseMoney, parsePercent } from "./parse";

const MSG = {
  muitoLongo: "Valor muito longo. Confira o número digitado.",
  negativo: "Informe um valor igual ou maior que zero.",
  separadores:
    "Use só um separador decimal (vírgula ou ponto), sem separador de milhar. Exemplo: 1234,56.",
  naoNumerico:
    "Digite apenas números, com vírgula ou ponto antes dos centavos. Exemplo: 10,50.",
  casas: "Use no máximo 2 casas decimais.",
  limiteCusto: "O valor máximo por custo é R$ 1.000.000,00.",
  limitePercentual: "Informe um percentual menor que 100%.",
} as const;

describe("cenários de entrada E1–E10 (RN-015)", () => {
  it.each([
    ["E1", "10.5", 1050n],
    ["E2", "10,5", 1050n],
    ["E3", "1234,56", 123456n],
  ])("%s: monetário %j é válido", (_id, texto, centavos) => {
    expect(parseMoney(texto)).toEqual({ situacao: "valido", valor: centavos });
  });

  it.each([
    ["E4", "1.234,56", "separadores", MSG.separadores],
    ["E5", "1.234", "casas", MSG.casas],
    ["E6", "10,555", "casas", MSG.casas],
    ["E7", "-10,00", "negativo", MSG.negativo],
    ["E8", "abc", "nao-numerico", MSG.naoNumerico],
  ])("%s: monetário %j é inválido (%s)", (_id, texto, situacao, mensagem) => {
    expect(parseMoney(texto)).toEqual({ situacao, mensagem });
  });

  it("E9: percentual 4.99 vale 4,99%", () => {
    expect(parsePercent("4.99")).toEqual({ situacao: "valido", valor: 499n });
  });

  it("E10: percentual 99,995 é inválido (mais de 2 casas)", () => {
    expect(parsePercent("99,995")).toEqual({
      situacao: "casas",
      mensagem: MSG.casas,
    });
  });
});

describe.each([
  ["parseMoney", parseMoney],
  ["parsePercent", parsePercent],
] as const)("%s: situações comuns", (_nome, parse) => {
  it.each(["", "   ", "\t"])("texto %j é vazio", (texto) => {
    expect(parse(texto)).toEqual({ situacao: "vazio" });
  });

  it("ignora espaços nas pontas", () => {
    expect(parse("  10,5  ")).toEqual(parse("10,5"));
    expect(parse(" 10,5 ")).toMatchObject({ situacao: "valido" });
  });

  it.each(["1,", ",5", ".", ",", "1.", ".5"])(
    "%j (incompleto) é não numérico",
    (texto) => {
      expect(parse(texto)).toEqual({
        situacao: "nao-numerico",
        mensagem: MSG.naoNumerico,
      });
    },
  );

  it.each(["abc", "1a", "1 0", "+5", "R$ 10", "10%", "1e2", "١٢", "0x10"])(
    "%j é não numérico",
    (texto) => {
      expect(parse(texto)).toMatchObject({ situacao: "nao-numerico" });
    },
  );

  it.each(["-", "-0", "-1", "-abc", "-1.2.3"])("%j é negativo", (texto) => {
    expect(parse(texto)).toEqual({
      situacao: "negativo",
      mensagem: MSG.negativo,
    });
  });

  it.each(["1.2.3", "1,2,3", "1,2.3", "1.234,56", "..", "a.b,c"])(
    "%j tem separadores demais",
    (texto) => {
      expect(parse(texto)).toEqual({
        situacao: "separadores",
        mensagem: MSG.separadores,
      });
    },
  );

  it.each(["1,555", "0.001", "1.234"])("%j tem casas demais", (texto) => {
    expect(parse(texto)).toEqual({ situacao: "casas", mensagem: MSG.casas });
  });

  it("aceita 20 caracteres e recusa 21 (após remover espaços)", () => {
    const vinte = "0".repeat(19) + "1";
    expect(vinte).toHaveLength(20);
    expect(parse(vinte)).toMatchObject({ situacao: "valido" });
    expect(parse(`  ${vinte}  `)).toMatchObject({ situacao: "valido" });

    const vinteEUm = "0".repeat(20) + "1";
    expect(parse(vinteEUm)).toEqual({
      situacao: "muito-longo",
      mensagem: MSG.muitoLongo,
    });
  });

  describe("ordem de verificação", () => {
    it("muito longo vem antes de negativo", () => {
      expect(parse("-" + "1".repeat(20))).toMatchObject({
        situacao: "muito-longo",
      });
    });
    it("negativo vem antes de separadores", () => {
      expect(parse("-1.2.3")).toMatchObject({ situacao: "negativo" });
    });
    it("separadores vêm antes de não numérico", () => {
      expect(parse("a.b,c")).toMatchObject({ situacao: "separadores" });
    });
    it("não numérico vem antes de casas", () => {
      expect(parse("a,555")).toMatchObject({ situacao: "nao-numerico" });
    });
    it("casas vêm antes de limite", () => {
      expect(parse("99999999,999")).toMatchObject({ situacao: "casas" });
    });
  });

  it("aceita zero e zeros à esquerda", () => {
    expect(parse("0")).toEqual({ situacao: "valido", valor: 0n });
    expect(parse("0,00")).toEqual({ situacao: "valido", valor: 0n });
    expect(parse("007")).toEqual({ situacao: "valido", valor: 700n });
  });

  it("nunca converte o inválido: o mesmo texto dá o mesmo resultado", () => {
    expect(parse("1,")).toEqual(parse("1,"));
  });
});

describe("parseMoney: valores e limites (PricingInput.custos)", () => {
  it.each([
    ["0,01", 1n],
    ["0.1", 10n],
    ["1", 100n],
    ["4,99", 499n],
    ["999999,99", 99999999n],
  ])("%j vale %s centavos", (texto, centavos) => {
    expect(parseMoney(texto)).toEqual({ situacao: "valido", valor: centavos });
  });

  it("R$ 1.000.000,00 é o maior custo válido", () => {
    expect(parseMoney("1000000")).toEqual({
      situacao: "valido",
      valor: 100000000n,
    });
    expect(parseMoney("1000000,00")).toEqual({
      situacao: "valido",
      valor: 100000000n,
    });
  });

  it.each(["1000000,01", "1000001", "12345678901234567890"])(
    "%j passa do limite",
    (texto) => {
      expect(parseMoney(texto)).toEqual({
        situacao: "limite",
        mensagem: MSG.limiteCusto,
      });
    },
  );
});

describe("parsePercent: valores e limites (PricingInput.margem e .taxas)", () => {
  it.each([
    ["0", 0n],
    ["4,9", 490n],
    ["30", 3000n],
    ["30,02", 3002n],
    ["99,99", 9999n],
  ])("%j vale %s centésimos de ponto percentual", (texto, valor) => {
    expect(parsePercent(texto)).toEqual({ situacao: "valido", valor });
  });

  it.each(["100", "100,00", "100.01", "250", "99999999999999999999"])(
    "%j não é menor que 100%%",
    (texto) => {
      expect(parsePercent(texto)).toEqual({
        situacao: "limite",
        mensagem: MSG.limitePercentual,
      });
    },
  );
});
