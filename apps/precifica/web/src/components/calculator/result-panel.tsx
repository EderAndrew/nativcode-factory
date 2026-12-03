import { formatMoney, formatPercent } from "../../domain/format";
import type { PricingResult } from "../../domain/types";
import { Methodology } from "./methodology";
import { ResultAnnouncer } from "./result-announcer";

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

/** Texto anunciado pelo `role="status"` do resultado. */
function textoDoAnuncio(result: PricingResult): string {
  return result.estado === "ok"
    ? `Preço sugerido: ${formatMoney(result.preco)}`
    : mensagem(result);
}

/** Linha da composição: rótulo e valor alinhados, números tabulares. */
function Linha({
  rotulo,
  valor,
  id,
}: {
  rotulo: string;
  valor: string;
  id: string;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
      <dt className="text-ink">{rotulo}</dt>
      <dd data-testid={id} className="font-semibold text-ink tabular-nums">
        {valor}
      </dd>
    </div>
  );
}

/**
 * Área de resultado (contracts/ui.md). Fora do estado `ok` só há a orientação, sem valor
 * monetário como recomendação (FR-020, FR-026). O anúncio e o "Como calculamos" ficam logo
 * depois da seção, fora dela, para que ela contenha só o resultado.
 */
export function ResultPanel({ result }: { result: PricingResult }) {
  return (
    <div className="flex flex-col gap-4">
      <section
        aria-labelledby={TITULO_ID}
        className="@container flex flex-col gap-3 rounded-xl bg-surface p-4"
      >
        <h2 id={TITULO_ID} className="text-xl font-semibold text-brand-900">
          Resultado
        </h2>
        {result.estado === "ok" ? (
          <>
            <dl className="flex flex-col gap-2">
              <div className="flex flex-col gap-1">
                <dt className="font-medium text-ink">Preço sugerido</dt>
                {/* Escala com a largura da área (cqi), máx. 2× o mín. (WCAG 1.4.4); com
                    texto a 200% em 320 px o valor quebra em vez de estourar (WCAG 1.4.10). */}
                <dd
                  data-testid="preco"
                  className="text-[clamp(1.5rem,1rem+5cqi,3rem)] leading-tight font-bold wrap-anywhere text-brand-900 tabular-nums"
                >
                  {formatMoney(result.preco)}
                </dd>
              </div>
              <Linha
                id="custo-total"
                rotulo="Custo total"
                valor={formatMoney(result.custoTotal)}
              />
              <Linha
                id="taxas-estimadas"
                rotulo="Taxas estimadas"
                valor={formatMoney(result.taxas)}
              />
              <Linha
                id="lucro-estimado"
                rotulo="Lucro estimado"
                valor={formatMoney(result.lucro)}
              />
              <Linha
                id="margem-efetiva"
                rotulo="Margem efetiva"
                valor={formatPercent(result.margemEfetiva)}
              />
            </dl>
            {result.semMargem ? (
              <p className="text-sm text-muted">
                Você optou por não incluir margem de lucro.
              </p>
            ) : null}
            <p className="text-sm text-muted">
              Estimativa baseada nos valores informados. Não é lucro líquido
              contábil.
            </p>
          </>
        ) : (
          <p className="text-ink">{mensagem(result)}</p>
        )}
      </section>
      <ResultAnnouncer texto={textoDoAnuncio(result)} />
      <Methodology />
    </div>
  );
}
