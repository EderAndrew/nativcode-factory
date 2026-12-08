import { describe, expect, it } from "vitest";

import {
  CAMPOS_CONFIGURACAO,
  lerConfiguracoes,
  serializarConfiguracoes,
  type Configuracoes,
} from "./configuracoes";

// T013 — data-model.md, "Configuracoes"; contracts/dominio.md, "Configurações".

const COMPLETAS: Configuracoes = {
  campos: {
    precoRolo: "100",
    pesoRolo: "1000",
    potencia: "150",
    tarifa: "0,812345",
    valorImpressora: "2500",
    vidaUtil: "5000",
  },
  desgaste: true,
};

const VAZIAS: Configuracoes["campos"] = {
  precoRolo: "",
  pesoRolo: "",
  potencia: "",
  tarifa: "",
  valorImpressora: "",
  vidaUtil: "",
};

describe("lerConfiguracoes", () => {
  it("ida e volta", () => {
    const bruto = serializarConfiguracoes(COMPLETAS, null);
    expect(JSON.parse(bruto)).toEqual({ versao: 1, ...COMPLETAS });
    expect(lerConfiguracoes(bruto)).toEqual(COMPLETAS);
  });

  it("campo ausente ou vazio fica vazio", () => {
    const bruto = JSON.stringify({
      versao: 1,
      campos: { precoRolo: "100", pesoRolo: "" },
      desgaste: false,
    });
    expect(lerConfiguracoes(bruto)).toEqual({
      campos: { ...VAZIAS, precoRolo: "100" },
      desgaste: false,
    });
  });

  it("ignora chaves extras e não deixa __proto__ ou constructor agirem", () => {
    const bruto =
      '{"versao":1,"desgaste":false,"extra":1,"campos":{"precoRolo":"5","__proto__":{"poluido":true},"constructor":"x","consumo":"80"}}';
    const lido = lerConfiguracoes(bruto);
    expect(lido).toEqual({
      campos: { ...VAZIAS, precoRolo: "5" },
      desgaste: false,
    });
    expect(Object.keys(lido?.campos ?? {}).sort()).toEqual(
      [...CAMPOS_CONFIGURACAO].sort(),
    );
    expect(({} as Record<string, unknown>).poluido).toBeUndefined();
  });

  it.each([
    ["nulo", null],
    ["JSON inválido", "{"],
    ["não objeto", "[1]"],
    ["texto", '"oi"'],
    ["null JSON", "null"],
    ["versão 2", JSON.stringify({ ...COMPLETAS, versao: 2 })],
    ["sem versão", JSON.stringify(COMPLETAS)],
    [
      "desgaste não booleano",
      JSON.stringify({ ...COMPLETAS, versao: 1, desgaste: "true" }),
    ],
    [
      "campos não objeto",
      JSON.stringify({ versao: 1, campos: [], desgaste: true }),
    ],
    [
      "texto inválido",
      JSON.stringify({
        versao: 1,
        campos: { ...COMPLETAS.campos, pesoRolo: "0" },
        desgaste: true,
      }),
    ],
    [
      "valor não texto",
      JSON.stringify({
        versao: 1,
        campos: { ...COMPLETAS.campos, potencia: 150 },
        desgaste: true,
      }),
    ],
    [
      "acima de 2 KB",
      JSON.stringify({
        versao: 1,
        campos: COMPLETAS.campos,
        desgaste: true,
        x: "a".repeat(2100),
      }),
    ],
  ])("descarta: %s", (_nome, bruto) => {
    expect(lerConfiguracoes(bruto)).toBeNull();
  });
});

describe("serializarConfiguracoes", () => {
  it("campo inválido mantém o último texto válido gravado; vazio é gravado vazio", () => {
    const gravado = COMPLETAS;
    const atual: Configuracoes = {
      campos: { ...COMPLETAS.campos, potencia: "abc", tarifa: "" },
      desgaste: false,
    };
    expect(JSON.parse(serializarConfiguracoes(atual, gravado))).toEqual({
      versao: 1,
      campos: { ...COMPLETAS.campos, tarifa: "" },
      desgaste: false,
    });
  });

  it("sem gravação anterior, campo inválido é gravado vazio", () => {
    const atual: Configuracoes = {
      campos: { ...VAZIAS, pesoRolo: "1.000" },
      desgaste: false,
    };
    expect(
      JSON.parse(serializarConfiguracoes(atual, null)).campos.pesoRolo,
    ).toBe("");
  });
});
