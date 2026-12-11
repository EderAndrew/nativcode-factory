import { porcentagem, reais } from "../../domain/formatar";
import { textoClassificacao } from "../../domain/resumo";
import type {
  Classificacao,
  Comparacao,
  ResultadoCenario,
} from "../../domain/tipos";
import { cn } from "../../lib/utils";

// Resultado do modo "Comparar marketplaces" (contracts/ui.md, "Resultado: Comparar
// marketplaces"; research §10): o pé de cada cenário e a área "Comparação" com a linha
// de classificação. Sem barras (Clarifications).

const CLASSIFICADA = new Set<Classificacao["tipo"]>([
  "maior-lucro",
  "empate",
  "menor-prejuizo",
  "empate-prejuizo",
]);

/** Texto do destaque no cartão do cenário (não só cor); `null` fora da classificação. */
export function destaqueDo(
  comparacao: Comparacao,
  numero: number,
): string | null {
  const c = comparacao.classificacao;
  if (!CLASSIFICADA.has(c.tipo) || !("numeros" in c)) return null;
  if (!c.numeros.includes(numero)) return null;
  switch (c.tipo) {
    case "maior-lucro":
      return "Maior lucro";
    case "menor-prejuizo":
      return "Menor prejuízo";
    default:
      return "Empate";
  }
}

/** Frase do anúncio do modo (research §8): a linha de classificação, com ponto final. */
export function fraseComparacao(comparacao: Comparacao): string {
  const texto = textoClassificacao(comparacao);
  return texto.endsWith(".") ? texto : `${texto}.`;
}

/** Pé do cartão de um cenário: lucro ou prejuízo, margem, taxas e despesas (FR-043). */
export function PeCenario({
  cenario,
  classificacao,
}: {
  cenario: ResultadoCenario;
  classificacao: Classificacao;
}) {
  if (cenario.tipo !== "ok") {
    const texto =
      cenario.tipo === "incompleto"
        ? "Informe o preço de venda e o custo do produto."
        : classificacao.tipo === "comuns"
          ? "Corrija o preço de venda ou o custo do produto."
          : "Corrija os campos indicados neste cenário.";
    return <p className="text-texto-suave">{texto}</p>;
  }
  const r = cenario.resultado;
  const linhas: [string, string, string?][] = [
    [
      r.estado === "prejuizo" ? "Prejuízo" : "Lucro líquido",
      reais(r.lucro),
      r.estado === "prejuizo" ? "text-prejuizo" : "text-marca",
    ],
    ["Margem", porcentagem(r.margemDecimos)],
    ["Total de taxas", reais(cenario.totalTaxas)],
    ["Total de despesas", reais(r.totalDespesas)],
  ];
  return (
    <dl className="grid gap-2">
      {linhas.map(([rotulo, valor, cor], i) => (
        <div
          key={rotulo}
          className={cn(
            "flex flex-wrap items-baseline justify-between gap-x-3",
            i === 0 ? "text-lg font-semibold" : "text-sm text-texto-suave",
          )}
        >
          <dt>{rotulo}</dt>
          <dd className={cn("numeros", i === 0 ? cor : "text-texto")}>
            {valor}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Linha de classificação, acima dos cenários (contracts/ui.md). O anúncio para leitor de
 * tela é o `role="status"` da área, com a mesma frase depois da pausa (research §8): a
 * linha visual não é uma segunda região viva, para não ler a frase duas vezes.
 */
export function LinhaClassificacao({ comparacao }: { comparacao: Comparacao }) {
  const classificada = CLASSIFICADA.has(comparacao.classificacao.tipo);
  return (
    <p
      id="classificacao"
      className={cn(
        "rounded-cartao p-5",
        classificada
          ? "border border-marca bg-realce font-semibold text-texto"
          : "border border-dashed border-campo bg-cartao text-texto-suave",
      )}
    >
      {textoClassificacao(comparacao)}
    </p>
  );
}
