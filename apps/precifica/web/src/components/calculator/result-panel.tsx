import { formatMoney, formatPercent } from "../../domain/format";
import type { PricingResult } from "../../domain/types";

const TITULO_ID = "resultado-titulo";

/** Mensagem de cada estado sem preço (contracts/ui.md, "Área de resultado"). */
function mensagem(result: Exclude<PricingResult, { estado: "ok" }>): string {
  switch (result.estado) {
    case "aguardando-custo":
      return "Informe pelo menos um custo maior que zero para ver o preço sugerido.";
    case "aguardando-margem":
      return "Informe a margem de lucro desejada (pode ser 0%) para ver o preço sugerido.";
    case "corrigir-campos":
      return "Corrija os campos indicados para ver o preço sugerido.";
    case "percentuais-invalidos":
      return `A soma da margem e das taxas precisa ser menor que 100%. Hoje ela é de ${formatPercent(result.soma)}.`;
    case "acima-do-limite":
      return "O preço calculado passa de R$ 100.000.000,00. Revise os valores informados.";
  }
}

/**
 * Área de resultado. Fora do estado `ok` só há a orientação, sem valor monetário como
 * recomendação (FR-020, FR-026).
 */
export function ResultPanel({ result }: { result: PricingResult }) {
  return (
    <section
      aria-labelledby={TITULO_ID}
      className="flex flex-col gap-3 rounded-xl bg-surface p-4"
    >
      <h2 id={TITULO_ID} className="text-xl font-semibold text-brand-900">
        Resultado
      </h2>
      {result.estado === "ok" ? (
        <>
          <dl className="flex flex-col gap-1">
            <dt className="font-medium text-ink">Preço sugerido</dt>
            <dd
              data-testid="preco"
              className="text-[clamp(2rem,1.5rem+2vw,3rem)] leading-tight font-bold text-brand-900 tabular-nums"
            >
              {formatMoney(result.preco)}
            </dd>
          </dl>
          {result.semMargem ? (
            <p className="text-sm text-muted">
              Você optou por não incluir margem de lucro.
            </p>
          ) : null}
        </>
      ) : (
        <p className="text-ink">{mensagem(result)}</p>
      )}
    </section>
  );
}
