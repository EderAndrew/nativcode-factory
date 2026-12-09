import { describe, expect, it } from "vitest";

import { calcular, interpretarEntradas } from "../../domain/calcular";
import { CAMPOS, interpretar, REGRAS } from "../../domain/entrada";
import type { CampoId } from "../../domain/tipos";
import {
  camposParaCorrigir,
  mensagemCampo,
  orientacaoCorrigir,
} from "./mensagens";

const msg = (campo: CampoId, texto: string) =>
  mensagemCampo(campo, interpretar(texto, REGRAS[campo]));

describe("mensagemCampo (contracts/ui.md, Mensagens de campo)", () => {
  it("valor válido não tem mensagem", () => {
    expect(msg("precoRolo", "100")).toBeNull();
  });

  it("vazio: só os obrigatórios do material pedem preenchimento", () => {
    expect(msg("precoRolo", "")).toBe("Informe o preço do rolo.");
    expect(msg("pesoRolo", "")).toBe("Informe o peso líquido.");
    expect(msg("consumo", " ")).toBe("Informe o material consumido.");
    expect(msg("potencia", "")).toBeNull();
    expect(msg("horas", "")).toBeNull();
  });

  it.each([
    ["precoRolo", "-1", "Use um valor positivo."],
    [
      "precoRolo",
      "1.000,50",
      "Digite sem ponto de milhar: por exemplo, 1000 ou 1000,50.",
    ],
    ["consumo", "8,0,0", "Use só um separador decimal, vírgula ou ponto."],
    [
      "consumo",
      "8g",
      "Use apenas números, com vírgula ou ponto para os decimais.",
    ],
    ["consumo", "8,", "Complete o número: por exemplo, 1,5."],
    ["consumo", "8,123", "Use no máximo 2 casas decimais."],
    ["tarifa", "0,1234567", "Use no máximo 6 casas decimais."],
    ["horas", "1,5", "Use horas inteiras; os minutos vão no campo ao lado."],
    ["minutos", "1,5", "Use minutos inteiros."],
    ["pesoRolo", "0", "Informe um valor maior que zero."],
    ["potencia", "0", "Informe um valor maior que zero."],
    ["minutos", "60", "Use de 0 a 59 minutos."],
    ["precoRolo", "100000,01", "O máximo é 100.000."],
    ["horas", "10000", "O máximo é 9.999."],
    ["margem", "99,991", "Use no máximo 2 casas decimais."],
    ["margem", "100", "O máximo é 99,99."],
  ] as const)("%s %j → %s", (campo, texto, esperado) => {
    expect(msg(campo, texto)).toBe(esperado);
  });
});

describe("camposParaCorrigir e orientacaoCorrigir (painel com campo inválido)", () => {
  const MATERIAL = { precoRolo: "100", pesoRolo: "1000", consumo: "80" };

  function corrigir(
    textos: Partial<Record<CampoId, string>>,
    alvo: "custo" | "preco",
    desgasteAtivo = false,
  ) {
    const todos = Object.fromEntries(
      CAMPOS.map((c) => [c, textos[c] ?? ""]),
    ) as Record<CampoId, string>;
    const entradas = { campos: interpretarEntradas(todos), desgasteAtivo };
    return camposParaCorrigir(calcular(entradas), entradas, alvo);
  }

  it("um campo do material", () => {
    expect(corrigir({ ...MATERIAL, consumo: "8,0,0" }, "custo")).toEqual([
      "Material consumido",
    ]);
  });

  it("vários campos, na ordem do formulário", () => {
    expect(
      corrigir(
        {
          ...MATERIAL,
          precoRolo: "-1",
          tarifa: "x",
          potencia: "150",
          embalagem: "-2",
        },
        "custo",
      ),
    ).toEqual(["Preço do rolo", "Tarifa de energia", "Embalagem"]);
  });

  it("tempo zero com energia em uso vira o nome do grupo, uma vez", () => {
    expect(
      corrigir(
        { ...MATERIAL, horas: "0", minutos: "0", potencia: "150", tarifa: "1" },
        "custo",
        true,
      ),
    ).toEqual(["Tempo de impressão"]);
  });

  it("campos do desgaste desligado não entram", () => {
    expect(
      corrigir({ ...MATERIAL, vidaUtil: "0", maoDeObra: "-1" }, "custo"),
    ).toEqual(["Mão de obra e acabamento"]);
  });

  it("preço: margem e taxas", () => {
    expect(
      corrigir({ ...MATERIAL, margem: "30,5,1", taxas: "-1" }, "preco"),
    ).toEqual(["Margem de lucro desejada", "Taxas comerciais"]);
  });

  it("frase com um, dois ou três nomes, e a genérica sem nomes", () => {
    expect(orientacaoCorrigir(["Embalagem"])).toBe(
      "Corrija o campo “Embalagem”.",
    );
    expect(orientacaoCorrigir(["Horas", "Embalagem"])).toBe(
      "Corrija os campos “Horas” e “Embalagem”.",
    );
    expect(orientacaoCorrigir(["A", "B", "C"])).toBe(
      "Corrija os campos “A”, “B” e “C”.",
    );
    expect(orientacaoCorrigir([])).toBe("Corrija os campos indicados.");
  });
});
