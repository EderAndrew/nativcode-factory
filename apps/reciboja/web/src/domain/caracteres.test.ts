import { describe, expect, it } from "vitest";

import { caractereSuportado, FAIXAS_SUPORTADAS } from "./caracteres";

const ponto = (c: string): number => c.codePointAt(0) ?? -1;

describe("caracteres suportados pela fonte do documento (E20)", () => {
  it("aceita letras, acentos e sinais usados num recibo", () => {
    for (const c of "AZaz09 R$,.ãçéêíóôõúàÃÇÉÔºª·–—“”‘’…•ñü") {
      expect(caractereSuportado(ponto(c)), c).toBe(true);
    }
  });

  it("recusa controles, emoji e escritas fora do subconjunto", () => {
    for (const c of [
      "\u0000",
      "\u0009",
      "\u000a",
      "\u007f",
      "­",
      "😀",
      "€",
      "ж",
      "中",
    ]) {
      expect(caractereSuportado(ponto(c)), JSON.stringify(c)).toBe(false);
    }
  });

  it("tem faixas em ordem e sem sobreposição", () => {
    for (let i = 1; i < FAIXAS_SUPORTADAS.length; i++) {
      const anterior = FAIXAS_SUPORTADAS[i - 1];
      const atual = FAIXAS_SUPORTADAS[i];
      expect(anterior && atual && anterior[1] < atual[0]).toBe(true);
    }
  });
});
