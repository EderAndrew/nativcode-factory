import { EtiquetaPrecoIcon } from "./icons";

/**
 * Vitrine ilustrativa do hero (FR-002a; research.md §4). Cálculo real pela regra do
 * Precifica (RN-005/RN-009): custo R$ 1.200,00, margem 30%, taxas 0% →
 * 1.200 / 0,70 = 1.714,2857… → R$ 1.714,29. Valores fixos: a landing não importa código
 * do Precifica (Constitution II). Decorativa: oculta de leitores de tela, sem foco e sem
 * link enquanto o Precifica não está disponível.
 */
const PRECIFICA_COR = "#1e3b30";

export function Showcase() {
  return (
    <div
      data-vitrine
      aria-hidden="true"
      className="rounded-2xl bg-accent-soft p-3 sm:p-6"
    >
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <span
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-white"
              style={{ backgroundColor: PRECIFICA_COR }}
            >
              <EtiquetaPrecoIcon width={20} height={20} />
            </span>
            <span className="min-w-0 text-lg font-semibold">Precifica</span>
          </div>
          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent-ink">
            Exemplo
          </span>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-line p-3">
            <dt className="text-sm text-muted">Custo total</dt>
            <dd className="mt-1 font-semibold tabular-nums">R$ 1.200,00</dd>
          </div>
          <div className="rounded-lg border border-line p-3">
            <dt className="text-sm text-muted">Margem de lucro</dt>
            <dd className="mt-1 font-semibold tabular-nums">30%</dd>
          </div>
          <div
            className="rounded-lg p-4 text-white sm:col-span-2"
            style={{ backgroundColor: PRECIFICA_COR }}
          >
            <dt className="text-sm text-white/85">Preço sugerido</dt>
            <dd className="mt-1 text-3xl font-bold tracking-tight tabular-nums">
              R$ 1.714,29
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
