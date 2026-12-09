import { describe, expect, it } from "vitest";

import { calcular, interpretarEntradas } from "./calcular";
import { EXEMPLO_C1 } from "./exemplo";
import { moeda as moedaNbsp, percentual } from "./formatar";

/** A moeda usa espaço sem quebra; aqui, espaço normal. */
const moeda = (centavos: bigint) => moedaNbsp(centavos).replace(/\u00a0/g, " ");

describe("exemplo (Cenário C1)", () => {
  it("os textos do exemplo dão os números do C1", () => {
    const campos = interpretarEntradas(EXEMPLO_C1.textos);
    for (const c of Object.values(campos))
      expect(c.estado).not.toBe("invalido");
    const r = calcular({ campos, desgasteAtivo: EXEMPLO_C1.desgasteAtivo });
    expect(r.custo.tipo).toBe("ok");
    if (r.custo.tipo !== "ok" || r.venda.tipo !== "ok") throw new Error("C1");
    expect(moeda(r.custo.centavos)).toBe("R$ 16,25");
    expect(moeda(r.venda.preco)).toBe("R$ 27,09");
    expect(moeda(r.venda.taxas)).toBe("R$ 2,71");
    expect(moeda(r.venda.lucro)).toBe("R$ 8,13");
    expect(percentual(r.venda.margemEfetiva)).toBe("30,01%");
  });

  it("o desgaste vem habilitado", () => {
    expect(EXEMPLO_C1.desgasteAtivo).toBe(true);
  });
});
