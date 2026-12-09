import { describe, expect, it } from "vitest";

import { calcular, interpretarEntradas, type Textos } from "./calcular";
import { CAMPOS } from "./entrada";
import { textoResumo } from "./resumo";

// T012 — contracts/ui.md, "Resumo copiável". O texto copiado usa espaço normal no lugar
// do espaço não separável (contracts/dominio.md, "Formatação").

const VAZIO = Object.fromEntries(CAMPOS.map((c) => [c, ""])) as Textos;
const C1: Textos = {
  ...VAZIO,
  precoRolo: "100",
  pesoRolo: "1000",
  consumo: "80",
  horas: "5",
  minutos: "0",
  potencia: "150",
  tarifa: "1,00",
  valorImpressora: "2500",
  vidaUtil: "5000",
  maoDeObra: "3",
  embalagem: "2",
  outros: "0",
  margem: "30",
  taxas: "10",
};

function resumo(textos: Textos, desgasteAtivo: boolean): string | null {
  const campos = interpretarEntradas(textos);
  return textoResumo(calcular({ campos, desgasteAtivo }), {
    campos,
    desgasteAtivo,
  });
}

describe("textoResumo", () => {
  it("C1 — igual ao exemplo do contrato", () => {
    expect(resumo(C1, true)).toBe(
      [
        "PrintCost — estimativa de custo e preço",
        "Tempo de impressão: 5 h",
        "Material consumido: 80 g",
        "Material: R$ 8,00",
        "Energia: R$ 0,75 (0,75 kWh)",
        "Desgaste da impressora: R$ 2,50",
        "Custos adicionais: R$ 5,00",
        "Custo total: R$ 16,25",
        "Preço de venda sugerido: R$ 27,09",
        "Taxas comerciais (10%): R$ 2,71",
        "Lucro estimado: R$ 8,13",
        "Margem efetiva: 30,01%",
        "Valores estimados com base nos dados informados.",
      ].join("\n"),
    );
  });

  it("não tem espaço não separável", () => {
    expect(resumo(C1, true)).not.toContain(" ");
  });

  it("C2 — sem preço: orientação no lugar das linhas de venda", () => {
    const t = resumo({ ...C1, margem: "" }, true) ?? "";
    expect(t).toContain("Custo total: R$ 16,25");
    expect(t).toContain("Preço de venda: informe a margem para calcular");
    expect(t).not.toContain("Lucro estimado");
    expect(t).not.toContain("Margem efetiva");
    expect(t).not.toContain("Taxas comerciais");
  });

  it("C3 — margem 0%", () => {
    const t = resumo({ ...C1, margem: "0", taxas: "0" }, true) ?? "";
    expect(t).toContain("Taxas comerciais (0%): R$ 0,00");
    expect(t).toContain("Margem efetiva: 0,00% (sem lucro incluído)");
  });

  it("C4 — energia e desgaste não considerados, sem tempo", () => {
    const t =
      resumo(
        {
          ...VAZIO,
          precoRolo: "100",
          pesoRolo: "1000",
          consumo: "80",
          margem: "30",
        },
        false,
      ) ?? "";
    expect(t).not.toContain("Tempo de impressão");
    expect(t).toContain("Energia: não considerada");
    expect(t).toContain("Desgaste da impressora: não considerado");
    expect(t).toContain("Custos adicionais: R$ 0,00");
  });

  it("C11 — energia incompleta diz o que falta", () => {
    const t =
      resumo(
        {
          ...VAZIO,
          precoRolo: "100",
          pesoRolo: "1000",
          consumo: "80",
          horas: "5",
          potencia: "150",
          margem: "30",
        },
        false,
      ) ?? "";
    expect(t).toContain("Energia: não considerada (falta a tarifa)");
  });

  it("desgaste habilitado e incompleto", () => {
    const t = resumo({ ...C1, vidaUtil: "" }, true) ?? "";
    expect(t).toContain(
      "Desgaste da impressora: não considerado (falta a vida útil estimada)",
    );
  });

  it("taxas com casas decimais", () => {
    const t = resumo({ ...C1, taxas: "4,99" }, true) ?? "";
    expect(t).toMatch(/Taxas comerciais \(4,99%\): R\$ /);
  });

  it("null sem custo total", () => {
    expect(resumo({ ...C1, consumo: "" }, true)).toBeNull();
    expect(resumo({ ...C1, consumo: "abc" }, true)).toBeNull();
  });
});
