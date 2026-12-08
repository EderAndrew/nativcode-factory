import { REGRAS } from "../../domain/entrada";
import type { CampoId, Interpretado } from "../../domain/tipos";

// Mensagens de campo de contracts/ui.md ("Mensagens de campo"): dizem o que está errado e
// como corrigir (FR-017). Campos opcionais vazios não têm mensagem.

const OBRIGATORIOS: Partial<Record<CampoId, string>> = {
  precoRolo: "Informe o preço do rolo.",
  pesoRolo: "Informe o peso líquido.",
  consumo: "Informe o material consumido.",
};

export const MENSAGEM_TEMPO_ZERO =
  "Informe um tempo maior que zero para calcular energia e desgaste.";

const AGRUPAR = new Intl.NumberFormat("pt-BR", { useGrouping: true });

/** Limite máximo como o campo aceita: `100.000`, `99,99`. */
function limite(campo: CampoId): string {
  const { n, d } = REGRAS[campo].maximo;
  const centesimos = (n * 100n) / d;
  const resto = centesimos % 100n;
  const inteiro = AGRUPAR.format(centesimos / 100n);
  return resto === 0n
    ? inteiro
    : `${inteiro},${resto.toString().padStart(2, "0")}`;
}

export function mensagemCampo(
  campo: CampoId,
  interpretado: Interpretado,
): string | null {
  if (interpretado.estado === "valido") return null;
  if (interpretado.estado === "vazio") return OBRIGATORIOS[campo] ?? null;
  switch (interpretado.erro) {
    case "negativo":
      return "Use um valor positivo.";
    case "milhar":
      return "Digite sem ponto de milhar: por exemplo, 1000 ou 1000,50.";
    case "separadores":
      return "Use só um separador decimal, vírgula ou ponto.";
    case "nao-numerico":
      return "Use apenas números, com vírgula ou ponto para os decimais.";
    case "incompleto":
      return "Complete o número: por exemplo, 1,5.";
    case "casas":
      if (campo === "horas")
        return "Use horas inteiras; os minutos vão no campo ao lado.";
      if (campo === "minutos") return "Use minutos inteiros.";
      return `Use no máximo ${REGRAS[campo].casas} casas decimais.`;
    case "minimo":
      return "Informe um valor maior que zero.";
    case "maximo":
      return campo === "minutos"
        ? "Use de 0 a 59 minutos."
        : `O máximo é ${limite(campo)}.`;
  }
}
