import { describe, expect, it } from "vitest";

import { deveEnviarSinal } from "./sinal";
import type { Resultado } from "./tipos";

// T014 — contracts/dominio.md, "Sinal"; data-model.md, "SinalCalculo".

function resultado(custo: Resultado["custo"]): Resultado {
  return {
    componentes: [],
    custo,
    venda: { tipo: "sem-preco", motivo: "margem-vazia" },
    tempoHoras: null,
  };
}

const OK = resultado({ tipo: "ok", centavos: 1625n });
const LIVRE = { exemplo: false, sinalEnviado: false };

describe("deveEnviarSinal", () => {
  it("verdadeiro com custo > 0, fora do exemplo e sem envio anterior", () => {
    expect(deveEnviarSinal(OK, LIVRE)).toBe(true);
  });

  it.each([
    ["custo zero", resultado({ tipo: "ok", centavos: 0n }), LIVRE],
    [
      "custo bloqueado",
      resultado({ tipo: "bloqueado", motivo: "campos-invalidos" }),
      LIVRE,
    ],
    ["exemplo ativo", OK, { exemplo: true, sinalEnviado: false }],
    ["já enviado", OK, { exemplo: false, sinalEnviado: true }],
  ])("falso com %s", (_nome, r, controle) => {
    expect(deveEnviarSinal(r, controle)).toBe(false);
  });
});
