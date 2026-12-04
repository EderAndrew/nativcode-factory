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

/** Selo de estado (só visual): repete o que a orientação ou o preço já dizem. */
function selo(result: PricingResult): string {
  switch (result.estado) {
    case "ok":
      return "Preço calculado";
    case "aguardando-custo":
    case "aguardando-margem":
      return "Aguardando dados";
    default:
      return "Revise os valores";
  }
}

const ROTULO_PRECO =
  "text-xs font-semibold tracking-[0.12em] text-on-dark-muted uppercase";

/** Preço em destaque: escala com a largura do card (cqi), máx. 2× o mín. (WCAG 1.4.4); com
 *  texto a 200% em 320 px o valor quebra em vez de estourar (WCAG 1.4.10). */
const PRECO =
  "text-[clamp(1.75rem,1rem+6cqi,3.5rem)] leading-tight font-extrabold wrap-anywhere text-white tabular-nums";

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
      <dt className="text-on-dark-muted">{rotulo}</dt>
      <dd
        data-testid={id}
        className="font-semibold wrap-anywhere text-white tabular-nums"
      >
        {valor}
      </dd>
    </div>
  );
}

/**
 * Área de resultado (contracts/ui.md). Fora do estado `ok` só há a orientação, sem valor
 * monetário como recomendação (FR-020, FR-026): o rótulo "Preço sugerido", o traço e o
 * selo são decorativos (`aria-hidden`) e não mostram "R$". O anúncio e o "Como calculamos"
 * ficam logo depois da seção, fora dela, para que ela contenha só o resultado.
 */
export function ResultPanel({ result }: { result: PricingResult }) {
  return (
    <div className="flex flex-col gap-3">
      <section
        aria-labelledby={TITULO_ID}
        className="@container flex flex-col gap-5 rounded-2xl bg-brand-900 p-[clamp(1.25rem,3vw,1.75rem)] text-white"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id={TITULO_ID} className="min-w-0 text-2xl font-bold">
            Resultado
          </h2>
          <span
            aria-hidden="true"
            className="min-w-0 rounded-md bg-accent px-2.5 py-1 text-xs font-bold tracking-[0.08em] text-brand-900 uppercase"
          >
            {selo(result)}
          </span>
        </div>
        {result.estado === "ok" ? (
          <>
            <dl className="flex flex-col gap-2">
              <div className="flex flex-col gap-1 border-b border-white/20 pb-4">
                <dt className={ROTULO_PRECO}>Preço sugerido</dt>
                <dd data-testid="preco" className={PRECO}>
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
              <p className="text-sm text-on-dark-muted">
                Você optou por não incluir margem de lucro.
              </p>
            ) : null}
            <p className="text-sm text-on-dark-muted">
              Estimativa baseada nos valores informados. Não é lucro líquido
              contábil.
            </p>
          </>
        ) : (
          <>
            <div
              aria-hidden="true"
              className="flex flex-col gap-1 border-b border-white/20 pb-4"
            >
              <p className={ROTULO_PRECO}>Preço sugerido</p>
              <p className={PRECO}>—</p>
            </div>
            <p className="text-on-dark-muted">{mensagem(result)}</p>
          </>
        )}
      </section>
      <ResultAnnouncer texto={textoDoAnuncio(result)} />
      <Methodology />
    </div>
  );
}
