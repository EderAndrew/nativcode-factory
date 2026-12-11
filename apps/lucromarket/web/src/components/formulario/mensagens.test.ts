import { describe, expect, it } from "vitest";

import { mensagemCampo } from "./mensagens";

// Mensagens de campo de contracts/ui.md ("Mensagens de campo").

describe("mensagemCampo", () => {
  it("válido e vazio opcional não têm mensagem", () => {
    expect(mensagemCampo("comissao-0", "16,5")).toBeNull();
    expect(mensagemCampo("frete-0", "")).toBeNull();
    expect(mensagemCampo("custoProduto", "0")).toBeNull();
  });

  it("obrigatórios vazios", () => {
    expect(mensagemCampo("precoVenda", "")).toBe("Informe o preço de venda.");
    expect(mensagemCampo("custoProduto", " ")).toBe(
      "Informe o custo do produto.",
    );
    expect(mensagemCampo("margem", "")).toBe("Informe a margem desejada.");
  });

  it.each([
    ["frete-0", "R$ 5", "Digite só o número, sem R$ ou %."],
    ["frete-0", "-5", "Use um valor positivo."],
    ["frete-0", "1.234,56", "Não use ponto de milhar. Exemplo: 1234,56."],
    ["frete-0", "1,2,3", "Use só uma vírgula ou um ponto para os centavos."],
    ["frete-0", "abc", "Digite só números, com vírgula ou ponto."],
    ["frete-0", "10,", "Complete o número. Exemplo: 10,50."],
    ["frete-0", "1,234", "Use no máximo 2 casas decimais."],
    ["margem", "25,55", "Use no máximo 1 casa decimal."],
    ["precoVenda", "0", "Informe um preço maior que zero."],
    ["precoVenda", "1000000,01", "O valor máximo é R$ 1.000.000,00."],
    ["comissao-1", "100", "O máximo é 99,99%."],
    ["impostos-2", "99,999", "Use no máximo 2 casas decimais."],
    ["margem", "99,95", "Use no máximo 1 casa decimal."],
    ["margem", "100", "O máximo é 99,9%."],
  ] as const)("%s com %j: %s", (campo, texto, mensagem) => {
    expect(mensagemCampo(campo, texto)).toBe(mensagem);
  });
});
