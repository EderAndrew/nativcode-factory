import { describe, expect, it } from "vitest";

import { interpretar, REGRAS } from "../../domain/entrada";
import type { CampoId } from "../../domain/tipos";
import { mensagemCampo } from "./mensagens";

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
