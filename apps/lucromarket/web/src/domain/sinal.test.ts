import { describe, expect, it } from "vitest";

import { ESTADO_INICIAL, ESTADO_LIMPO } from "./exemplo";
import { deveEnviarSinal, temResultadoValido } from "./sinal";
import type { EstadoPagina } from "./tipos";

// T014: FR-057 e research §17 (data-model.md EstadoPagina.sinalEnviado).

describe("deveEnviarSinal", () => {
  it.each([
    [true, false, false, true],
    [true, true, false, false], // exemplo
    [true, false, true, false], // já enviado
    [false, false, false, false], // sem resultado
    [false, true, true, false],
  ])(
    "resultadoValido=%s exemplo=%s sinalEnviado=%s → %s",
    (resultadoValido, exemplo, sinalEnviado, esperado) => {
      expect(deveEnviarSinal({ resultadoValido, exemplo, sinalEnviado })).toBe(
        esperado,
      );
    },
  );
});

describe("temResultadoValido (por modo)", () => {
  const editado: EstadoPagina = { ...ESTADO_INICIAL, exemplo: false };

  it("lucro calculado", () => {
    expect(temResultadoValido(editado)).toBe(true);
    expect(temResultadoValido(ESTADO_LIMPO)).toBe(false);
  });

  it("preço sugerido exibido, e não com 'sem preço'", () => {
    expect(
      temResultadoValido({ ...editado, modo: "preco", margem: "20" }),
    ).toBe(true);
    expect(temResultadoValido({ ...editado, modo: "preco", margem: "" })).toBe(
      false,
    );
    expect(
      temResultadoValido({ ...editado, modo: "preco", margem: "99,9" }),
    ).toBe(false);
  });

  it("comparação: ao menos um cenário com resultado", () => {
    const comparar: EstadoPagina = { ...editado, modo: "comparar" };
    expect(temResultadoValido(comparar)).toBe(true);
    const comErro: EstadoPagina = {
      ...comparar,
      cenarios: [
        { ...comparar.cenarios[0], frete: "x" },
        comparar.cenarios[1],
        comparar.cenarios[2],
      ],
    };
    expect(temResultadoValido(comErro)).toBe(true); // o Cenário 2 (vazio) é válido
    expect(temResultadoValido({ ...comparar, precoVenda: "" })).toBe(false);
  });
});
