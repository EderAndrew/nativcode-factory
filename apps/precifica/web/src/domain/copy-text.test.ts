import { describe, expect, it } from "vitest";

import { buildCopyText } from "./copy-text";
import { evaluate } from "./pricing";
import type { RawInputs } from "./types";

const VAZIO: RawInputs = {
  materiaPrima: "",
  embalagem: "",
  maoDeObra: "",
  outrosCustos: "",
  margem: "",
  taxas: "",
};

/** Texto copiado a partir do que a pessoa digitou, como na página. */
function copiar(campos: Partial<RawInputs>): string | null {
  const { fields, result } = evaluate({ ...VAZIO, ...campos });
  const margem = fields.margem;
  if (result.estado !== "ok" || margem.situacao !== "valido") return null;
  return buildCopyText(result, margem.valor);
}

describe("buildCopyText (contracts/copy-text.md)", () => {
  it.each([
    [
      "Cenário 1",
      { materiaPrima: "100", margem: "20", taxas: "0" },
      "Preço sugerido: R$ 125,00\nCusto total: R$ 100,00\nTaxas estimadas: R$ 0,00\nLucro estimado: R$ 25,00\nMargem desejada: 20,00%",
    ],
    [
      "Cenário 2",
      { materiaPrima: "100", margem: "30", taxas: "10" },
      "Preço sugerido: R$ 166,67\nCusto total: R$ 100,00\nTaxas estimadas: R$ 16,67\nLucro estimado: R$ 50,00\nMargem desejada: 30,00%",
    ],
    [
      "Cenário 4",
      { materiaPrima: "100", margem: "0", taxas: "20" },
      "Preço sugerido: R$ 125,00\nCusto total: R$ 100,00\nTaxas estimadas: R$ 25,00\nLucro estimado: R$ 0,00\nMargem desejada: 0,00%",
    ],
    [
      "Cenário 8",
      { materiaPrima: "10", margem: "30", taxas: "0" },
      "Preço sugerido: R$ 14,29\nCusto total: R$ 10,00\nTaxas estimadas: R$ 0,00\nLucro estimado: R$ 4,29\nMargem desejada: 30,00%",
    ],
    [
      "Cenário 10",
      { materiaPrima: "100", margem: "0", taxas: "0" },
      "Preço sugerido: R$ 100,00\nCusto total: R$ 100,00\nTaxas estimadas: R$ 0,00\nLucro estimado: R$ 0,00\nMargem desejada: 0,00%",
    ],
  ])("%s: texto inteiro", (_nome, campos, esperado) => {
    expect(copiar(campos)).toBe(esperado);
  });

  it("margem desejada com 2 casas, não a margem efetiva (Cenário 8: 30,00%, e não 30,02%)", () => {
    expect(copiar({ materiaPrima: "10", margem: "30" })).toContain(
      "Margem desejada: 30,00%",
    );
  });

  it("margem com centavos é copiada como digitada (12,5 → 12,50%)", () => {
    expect(copiar({ materiaPrima: "100", margem: "12,5" })).toMatch(
      /\nMargem desejada: 12,50%$/,
    );
  });

  it("cinco linhas, sem linha em branco, sem espaço no fim e R$ com espaço comum", () => {
    const texto = copiar({ materiaPrima: "100", margem: "30", taxas: "10" });
    expect(texto).not.toBeNull();
    const linhas = (texto ?? "").split("\n");
    expect(linhas).toHaveLength(5);
    for (const linha of linhas) {
      expect(linha).not.toBe("");
      expect(linha).toBe(linha.trimEnd());
    }
    expect(texto).not.toMatch(/ | /);
    expect(texto).toContain("R$ 166,67");
  });
});
