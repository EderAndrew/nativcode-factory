import { describe, expect, it } from "vitest";

import {
  aceitarCor,
  COR_PADRAO,
  CORES_SUGERIDAS,
  CONTRASTE_MINIMO,
  contraste,
  faixaDaCor,
} from "./cor";

// research §15; FR-029. A cor precisa de 4,5:1 com o branco e com a faixa do total
// (a própria cor a 8% sobre o branco), onde o total é escrito nela.

describe("cores sugeridas", () => {
  it("são as oito de research §15, com o laranja como padrão", () => {
    expect(COR_PADRAO).toBe("#C2410C");
    expect(CORES_SUGERIDAS).toEqual([
      { hex: "#C2410C", nome: "Laranja (padrão)" },
      { hex: "#B91C1C", nome: "Vermelho" },
      { hex: "#BE123C", nome: "Carmim" },
      { hex: "#A21CAF", nome: "Magenta" },
      { hex: "#6D28D9", nome: "Roxo" },
      { hex: "#1D4ED8", nome: "Azul" },
      { hex: "#0F766E", nome: "Verde-petróleo" },
      { hex: "#334155", nome: "Grafite" },
    ]);
  });

  it.each(CORES_SUGERIDAS.map((c) => c.hex))("%s é aceita", (hex) => {
    expect(aceitarCor(hex)).toEqual({ situacao: "valido", valor: hex });
  });

  it("contraste com o branco igual ao de research §15", () => {
    const esperado: Record<string, number> = {
      "#C2410C": 5.18,
      "#B91C1C": 6.47,
      "#BE123C": 6.29,
      "#A21CAF": 6.32,
      "#6D28D9": 7.1,
      "#1D4ED8": 6.7,
      "#0F766E": 5.47,
      "#334155": 10.35,
    };
    for (const [hex, razao] of Object.entries(esperado)) {
      expect(contraste(hex, "#FFFFFF")).toBeCloseTo(razao, 2);
    }
  });
});

describe("aceitarCor", () => {
  it.each(["#FDE68A", "#FB923C", "#FFFFFF", "#9CA3AF"])(
    "%s fica clara demais",
    (hex) => {
      expect(aceitarCor(hex)).toEqual({
        situacao: "invalido",
        erro: "contraste",
      });
    },
  );

  it("aceita minúsculas e devolve em maiúsculas", () => {
    expect(aceitarCor("#c2410c")).toEqual({
      situacao: "valido",
      valor: "#C2410C",
    });
  });

  it.each([
    "C2410C",
    "#C24",
    "#C2410C80",
    "#GGGGGG",
    "red",
    "rgb(0,0,0)",
    "#C2410C;background:url(x)",
    " #C2410C",
    "",
  ])("recusa o formato %j (só #RRGGBB)", (texto) => {
    expect(aceitarCor(texto)).toEqual({
      situacao: "invalido",
      erro: "formato",
    });
  });

  it("recusa cor com 4,5:1 no branco mas não na faixa do total", () => {
    // #767676 tem 4,54:1 com o branco; a faixa a 8% fica mais escura que o branco.
    expect(contraste("#767676", "#FFFFFF")).toBeGreaterThanOrEqual(
      CONTRASTE_MINIMO,
    );
    expect(contraste("#767676", faixaDaCor("#767676"))).toBeLessThan(
      CONTRASTE_MINIMO,
    );
    expect(aceitarCor("#767676")).toMatchObject({ erro: "contraste" });
  });

  it("toda cor aceita passa nos dois contrastes", () => {
    for (const { hex } of CORES_SUGERIDAS) {
      expect(contraste(hex, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
      expect(contraste(hex, faixaDaCor(hex))).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("faixaDaCor", () => {
  it("mistura 8% da cor com 92% de branco", () => {
    expect(faixaDaCor("#000000")).toBe("#EBEBEB");
    expect(faixaDaCor("#FFFFFF")).toBe("#FFFFFF");
    expect(faixaDaCor("#C2410C")).toBe("#FAF0EC");
  });
});
