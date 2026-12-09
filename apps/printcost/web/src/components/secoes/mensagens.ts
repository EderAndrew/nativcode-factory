import { REGRAS } from "../../domain/entrada";
import type {
  CampoId,
  Componente,
  EntradasInterpretadas,
  Interpretado,
  Resultado,
} from "../../domain/tipos";
import { DEFINICOES } from "./campos";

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

// Orientação do painel quando há campo inválido (contracts/ui.md, "Resultado", estados):
// diz quais campos corrigir, na ordem do formulário. "Horas" e "Minutos" aparecem como
// "Tempo de impressão", o nome do grupo.

const TEMPO = "Tempo de impressão";

const CAMPOS_DO_COMPONENTE: Readonly<
  Record<Componente["id"], readonly CampoId[]>
> = {
  material: ["precoRolo", "pesoRolo", "consumo"],
  energia: ["horas", "minutos", "potencia", "tarifa"],
  desgaste: ["horas", "minutos", "valorImpressora", "vidaUtil"],
  adicionais: ["maoDeObra", "embalagem", "outros"],
};

/** Mesma regra de `lerTempo` (domain/calcular.ts): 0 h 0 min com texto é inválido. */
function tempoInvalido(h: Interpretado, m: Interpretado): boolean {
  if (h.estado === "vazio" && m.estado === "vazio") return false;
  if (h.estado === "invalido" || m.estado === "invalido") return true;
  const zero = (i: Interpretado) =>
    i.estado === "vazio" || (i.estado === "valido" && i.valor.n === 0n);
  return zero(h) && zero(m);
}

/** Nomes dos campos que bloqueiam o custo ou o preço, sem repetição. */
export function camposParaCorrigir(
  resultado: Resultado,
  entradas: EntradasInterpretadas,
  alvo: "custo" | "preco",
): string[] {
  const { campos } = entradas;
  const ids: CampoId[] =
    alvo === "preco"
      ? (["margem", "taxas"] as const).filter(
          (id) => campos[id].estado === "invalido",
        )
      : resultado.componentes
          .filter((c) => c.estado === "invalido")
          .flatMap((c) => CAMPOS_DO_COMPONENTE[c.id])
          .filter((id) =>
            id === "horas" || id === "minutos"
              ? tempoInvalido(campos.horas, campos.minutos)
              : campos[id].estado === "invalido",
          );
  const nomes = ids.map((id) =>
    id === "horas" || id === "minutos" ? TEMPO : DEFINICOES[id].rotulo,
  );
  return [...new Set(nomes)];
}

/** "Corrija o campo “Tarifa de energia”." ou a lista; genérica se não houver nomes. */
export function orientacaoCorrigir(nomes: readonly string[]): string {
  const lista = nomes.map((n) => `“${n}”`);
  if (lista.length === 0) return "Corrija os campos indicados.";
  if (lista.length === 1) return `Corrija o campo ${lista[0]}.`;
  return `Corrija os campos ${lista.slice(0, -1).join(", ")} e ${lista.at(-1)}.`;
}
