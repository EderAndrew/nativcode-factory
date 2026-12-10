import { describe, expect, it } from "vitest";

import { ESTADO_INICIAL, ESTADO_LIMPO } from "./exemplo";
import { compararCenarios } from "./comparar";
import { interpretarCenario, interpretarDinheiro } from "./entrada";
import { textoClassificacao, textoResumo } from "./resumo";
import type { Cenario, EstadoPagina, Modo } from "./tipos";

// T013: contracts/ui.md, "Resumo copiável" e "Resultado: Comparar marketplaces".

function estado(
  modo: Modo,
  campos: Partial<Omit<EstadoPagina, "cenarios">>,
  cenarios: Partial<Cenario>[] = [],
): EstadoPagina {
  const base = ESTADO_LIMPO;
  return {
    ...base,
    ...campos,
    modo,
    cenarios: [
      { ...base.cenarios[0], ...cenarios[0] },
      { ...base.cenarios[1], ...cenarios[1] },
      { ...base.cenarios[2], ...cenarios[2] },
    ],
    terceiroAtivo: cenarios.length === 3,
  };
}

const A: Partial<Cenario> = {
  comissao: "16",
  tarifaFixa: "4,00",
  impostos: "3",
  frete: "8,00",
  embalagem: "2,00",
  publicidade: "3,00",
};
const linhas = (...l: string[]) => l.join("\n");

describe("Quanto eu lucro", () => {
  it("REF (exemplo), como no contrato", () => {
    expect(textoResumo(ESTADO_INICIAL)).toBe(
      linhas(
        "LucroMarket — Quanto eu lucro",
        "Marketplace: Mercado Livre",
        "Preço de venda: R$ 129,90",
        "Custo do produto: R$ 48,00",
        "Comissão (16,00%): R$ 20,78",
        "Tarifa fixa: R$ 4,00",
        "Impostos (6,00%): R$ 7,79",
        "Frete pago por você: R$ 12,00",
        "Embalagem: R$ 3,50",
        "Publicidade: R$ 5,00",
        "Outros custos: R$ 0,00",
        "Total de despesas: R$ 101,07",
        "Lucro líquido estimado: R$ 28,83",
        "Margem: 22,2%",
        "Preço de equilíbrio: R$ 92,95",
        "Valores ilustrativos; taxas informadas por você.",
      ),
    );
  });

  it("A, sem marketplace: sem a linha Marketplace; opcionais vazios valem R$ 0,00", () => {
    expect(
      textoResumo(
        estado("lucro", { precoVenda: "100", custoProduto: "40" }, [A]),
      ),
    ).toBe(
      linhas(
        "LucroMarket — Quanto eu lucro",
        "Preço de venda: R$ 100,00",
        "Custo do produto: R$ 40,00",
        "Comissão (16,00%): R$ 16,00",
        "Tarifa fixa: R$ 4,00",
        "Impostos (3,00%): R$ 3,00",
        "Frete pago por você: R$ 8,00",
        "Embalagem: R$ 2,00",
        "Publicidade: R$ 3,00",
        "Outros custos: R$ 0,00",
        "Total de despesas: R$ 76,00",
        "Lucro líquido estimado: R$ 24,00",
        "Margem: 24,0%",
        "Preço de equilíbrio: R$ 70,37",
        "Valores estimados; taxas informadas por você.",
      ),
    );
  });

  it("B (prejuízo)", () => {
    const texto = textoResumo(
      estado("lucro", { precoVenda: "50", custoProduto: "40" }, [
        { comissao: "20", tarifaFixa: "5" },
      ]),
    );
    expect(texto).toContain("\nPrejuízo estimado: −R$ 5,00\nMargem: −10,0%\n");
    expect(texto).toContain("\nPreço de equilíbrio: R$ 56,25\n");
    expect(texto).not.toContain("Lucro líquido");
  });

  it("F (equilíbrio)", () => {
    const texto = textoResumo(
      estado("lucro", { precoVenda: "56,25", custoProduto: "40" }, [
        { comissao: "20", tarifaFixa: "5" },
      ]),
    );
    expect(texto).toContain(
      "\nResultado: sem lucro nem prejuízo\nMargem: 0,0%\n",
    );
  });

  it("H (custos fixos zerados): a frase no lugar do preço de equilíbrio", () => {
    const texto = textoResumo(
      estado("lucro", { precoVenda: "100", custoProduto: "0" }, [
        { comissao: "16" },
      ]),
    );
    expect(texto).toContain(
      "\nCom custos fixos zerados, qualquer preço acima de zero cobre os custos.\n",
    );
    expect(texto).not.toContain("Preço de equilíbrio");
  });

  it("G e G2: as frases de percentuais em 100% e de limite", () => {
    expect(
      textoResumo(
        estado("lucro", { precoVenda: "100", custoProduto: "10" }, [
          { comissao: "60", impostos: "40" },
        ]),
      ),
    ).toContain(
      "\nCom comissão e impostos somando 100% ou mais, nenhum preço cobre os custos.\n",
    );
    expect(
      textoResumo(
        estado("lucro", { precoVenda: "1000", custoProduto: "800000" }, [
          { comissao: "30" },
        ]),
      ),
    ).toContain("\nO preço de equilíbrio passa de R$ 1.000.000,00.\n");
  });

  it("sem resultado válido: null", () => {
    expect(textoResumo(estado("lucro", { custoProduto: "40" }))).toBeNull();
    expect(
      textoResumo(estado("lucro", { precoVenda: "0", custoProduto: "40" })),
    ).toBeNull();
    expect(
      textoResumo(
        estado("lucro", { precoVenda: "100", custoProduto: "40" }, [
          { frete: "1.234" },
        ]),
      ),
    ).toBeNull();
  });

  it("campo inválido de outro modo não bloqueia (margem)", () => {
    expect(
      textoResumo(
        estado("lucro", {
          precoVenda: "100",
          custoProduto: "40",
          margem: "abc",
        }),
      ),
    ).not.toBeNull();
  });
});

describe("Que preço cobrar", () => {
  it("C", () => {
    expect(
      textoResumo(estado("preco", { custoProduto: "40", margem: "25" }, [A])),
    ).toBe(
      linhas(
        "LucroMarket — Que preço cobrar",
        "Custo do produto: R$ 40,00",
        "Margem desejada: 25,0%",
        "Comissão (16,00%): R$ 16,28",
        "Tarifa fixa: R$ 4,00",
        "Impostos (3,00%): R$ 3,05",
        "Frete pago por você: R$ 8,00",
        "Embalagem: R$ 2,00",
        "Publicidade: R$ 3,00",
        "Outros custos: R$ 0,00",
        "Preço de venda sugerido: R$ 101,78",
        "Total de despesas: R$ 76,33",
        "Lucro líquido estimado: R$ 25,45",
        "Margem efetiva: 25,0%",
        "Preço de equilíbrio: R$ 70,37",
        "Valores estimados; taxas informadas por você.",
      ),
    );
  });

  it("o preço de venda digitado não entra", () => {
    const texto = textoResumo(
      estado("preco", { precoVenda: "999", custoProduto: "40", margem: "25" }, [
        A,
      ]),
    );
    expect(texto).not.toContain("R$ 999,00");
  });

  it("sem preço sugerido (D, I, J) ou margem vazia: null", () => {
    expect(
      textoResumo(
        estado("preco", { custoProduto: "40", margem: "50" }, [
          { comissao: "30", impostos: "20" },
        ]),
      ),
    ).toBeNull();
    expect(
      textoResumo(
        estado("preco", { custoProduto: "0", margem: "20" }, [
          { comissao: "16" },
        ]),
      ),
    ).toBeNull();
    expect(
      textoResumo(
        estado("preco", { custoProduto: "1000000", margem: "49,9" }, [
          { comissao: "50" },
        ]),
      ),
    ).toBeNull();
    expect(
      textoResumo(estado("preco", { custoProduto: "40" }, [A])),
    ).toBeNull();
  });
});

describe("Comparar marketplaces", () => {
  const E = estado(
    "comparar",
    { precoVenda: "100,00", custoProduto: "40,00" },
    [
      { marketplace: "mercado-livre", comissao: "16", tarifaFixa: "4,00" },
      { marketplace: "shopee", comissao: "20", tarifaFixa: "2,00" },
    ],
  );

  it("E", () => {
    expect(textoResumo(E)).toBe(
      linhas(
        "LucroMarket — Comparar marketplaces",
        "Preço de venda: R$ 100,00",
        "Custo do produto: R$ 40,00",
        "",
        "Cenário 1 (Mercado Livre)",
        "Comissão (16,00%): R$ 16,00",
        "Tarifa fixa: R$ 4,00",
        "Impostos (0,00%): R$ 0,00",
        "Frete pago por você: R$ 0,00",
        "Embalagem: R$ 0,00",
        "Publicidade: R$ 0,00",
        "Outros custos: R$ 0,00",
        "Total de taxas: R$ 20,00",
        "Total de despesas: R$ 60,00",
        "Lucro líquido estimado: R$ 40,00",
        "Margem: 40,0%",
        "",
        "Cenário 2 (Shopee)",
        "Comissão (20,00%): R$ 20,00",
        "Tarifa fixa: R$ 2,00",
        "Impostos (0,00%): R$ 0,00",
        "Frete pago por você: R$ 0,00",
        "Embalagem: R$ 0,00",
        "Publicidade: R$ 0,00",
        "Outros custos: R$ 0,00",
        "Total de taxas: R$ 22,00",
        "Total de despesas: R$ 62,00",
        "Lucro líquido estimado: R$ 38,00",
        "Margem: 38,0%",
        "",
        "Maior lucro: Cenário 1 (Mercado Livre)",
        "Valores estimados; taxas informadas por você.",
      ),
    );
  });

  it("E3 (todos com prejuízo), sem marketplace", () => {
    const texto = textoResumo(
      estado("comparar", { precoVenda: "50", custoProduto: "40" }, [
        { comissao: "20", tarifaFixa: "5" },
        { comissao: "16", tarifaFixa: "6" },
      ]),
    );
    expect(texto).toContain("\nCenário 1\n");
    expect(texto).toContain("\nPrejuízo estimado: −R$ 4,00\n");
    expect(texto).toContain(
      "\nTodos os cenários dão prejuízo. Menor prejuízo: Cenário 2\n",
    );
  });

  it("o 3º cenário só entra quando está ativo", () => {
    expect(textoResumo(E)).not.toContain("Cenário 3");
  });

  it("pendente ou comuns faltando: null", () => {
    expect(
      textoResumo({
        ...E,
        cenarios: [
          E.cenarios[0],
          { ...E.cenarios[1], frete: "x" },
          E.cenarios[2],
        ],
      }),
    ).toBeNull();
    expect(textoResumo({ ...E, precoVenda: "" })).toBeNull();
  });
});

describe("textoClassificacao (linha acima dos cenários)", () => {
  const VAZIO = ESTADO_LIMPO.cenarios[0];
  const comparar = (
    preco: string,
    custo: string,
    cenarios: Partial<Cenario>[],
  ) =>
    textoClassificacao(
      compararCenarios(
        interpretarDinheiro(preco, { minimoExclusivo: 0 }),
        interpretarDinheiro(custo),
        cenarios.map((c) => interpretarCenario({ ...VAZIO, ...c })),
      ),
    );

  it("todos os textos do contrato", () => {
    expect(
      comparar("100", "40", [
        { marketplace: "mercado-livre", comissao: "16", tarifaFixa: "4" },
        { marketplace: "shopee", comissao: "20", tarifaFixa: "2" },
      ]),
    ).toBe("Maior lucro: Cenário 1 (Mercado Livre)");
    expect(
      comparar("100", "40", [
        { marketplace: "mercado-livre", comissao: "16", tarifaFixa: "4" },
        { comissao: "20" },
      ]),
    ).toBe("Empate no maior lucro: Cenário 1 (Mercado Livre) e Cenário 2");
    expect(
      comparar("50", "40", [
        { comissao: "20", tarifaFixa: "5" },
        { comissao: "16", tarifaFixa: "6" },
      ]),
    ).toBe("Todos os cenários dão prejuízo. Menor prejuízo: Cenário 2");
    expect(
      comparar("50", "40", [
        { comissao: "30" },
        { comissao: "50" },
        { tarifaFixa: "15" },
      ]),
    ).toBe(
      "Todos os cenários dão prejuízo. Empate no menor prejuízo: Cenário 1 e Cenário 3",
    );
    expect(
      comparar("100", "40", [
        { comissao: "1" },
        { comissao: "2" },
        { frete: "x" },
      ]),
    ).toBe("Corrija ou complete o Cenário 3 para comparar.");
    expect(comparar("100", "40", [{ comissao: "x" }, {}, { frete: "x" }])).toBe(
      "Corrija ou complete os Cenários 1 e 3 para comparar.",
    );
    expect(comparar("", "40", [{}, {}])).toBe(
      "Informe o preço de venda e o custo do produto para comparar.",
    );
    expect(comparar("0", "40", [{}, {}])).toBe(
      "Corrija os campos indicados para comparar.",
    );
    expect(comparar("100", "10", [{}, {}, {}])).toBe(
      "Empate no maior lucro: Cenário 1, Cenário 2 e Cenário 3",
    );
  });
});
