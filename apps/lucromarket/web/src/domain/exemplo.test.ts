import { describe, expect, it } from "vitest";

import { simularLucro } from "./calcular";
import { ESTADO_INICIAL, ESTADO_LIMPO } from "./exemplo";

// T014: o estado inicial é o Cenário REF da spec (data-model.md EstadoPagina.exemplo).

describe("estado inicial (exemplo)", () => {
  it("tem os textos da referência e exemplo = true", () => {
    expect(ESTADO_INICIAL).toMatchObject({
      modo: "lucro",
      exemplo: true,
      precoVenda: "129,90",
      custoProduto: "48,00",
      margem: "",
      terceiroAtivo: false,
      sinalEnviado: false,
    });
    expect(ESTADO_INICIAL.cenarios[0]).toEqual({
      marketplace: "mercado-livre",
      comissao: "16,00",
      tarifaFixa: "4,00",
      impostos: "6,00",
      frete: "12,00",
      embalagem: "3,50",
      publicidade: "5,00",
      outros: "0,00",
    });
    expect(ESTADO_INICIAL.cenarios[1]).toEqual(ESTADO_LIMPO.cenarios[0]);
    expect(ESTADO_INICIAL.cenarios[2]).toEqual(ESTADO_LIMPO.cenarios[0]);
    expect(ESTADO_INICIAL.tocados.size).toBe(0);
  });

  it("reproduz o Cenário REF: lucro R$ 28,83, margem 22,2%, PE R$ 92,95", () => {
    const s = simularLucro(ESTADO_INICIAL);
    expect(s.tipo).toBe("ok");
    if (s.tipo !== "ok") return;
    expect(s.resultado).toMatchObject({
      custosOperacionais: 6850,
      taxasPlataforma: 2478,
      impostos: 779,
      totalDespesas: 10107,
      lucro: 2883,
      margemDecimos: 222,
      equilibrio: { tipo: "preco", centavos: 9295 },
    });
  });
});

describe("estado limpo", () => {
  it("tudo vazio, marketplace não informado, 2 cenários, sem exemplo", () => {
    expect(ESTADO_LIMPO).toMatchObject({
      exemplo: false,
      precoVenda: "",
      custoProduto: "",
      margem: "",
      terceiroAtivo: false,
    });
    for (const c of ESTADO_LIMPO.cenarios)
      expect(Object.values(c).every((v) => v === "")).toBe(true);
    expect(simularLucro(ESTADO_LIMPO)).toEqual({ tipo: "faltam" });
  });
});
