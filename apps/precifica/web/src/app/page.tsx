import { Calculator } from "../components/calculator/calculator";

/** Etiqueta de preço do Precifica, a mesma do favicon (`icon.svg`). Decorativa. */
function MarcaPrecifica() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      className="size-[2.25em] shrink-0"
    >
      <rect width="32" height="32" rx="7" fill="var(--color-brand-900)" />
      <path
        d="M9.5 7H15l10 10-8 8L7 15V9.5A2.5 2.5 0 0 1 9.5 7Z"
        fill="var(--color-surface)"
      />
      <circle cx="12" cy="12" r="2" fill="var(--color-brand-900)" />
    </svg>
  );
}

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header>
        <div className="border-b border-line bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4">
            <p className="flex items-center gap-3 font-bold text-brand-900">
              <MarcaPrecifica />
              Precifica
            </p>
            <p className="text-xs font-semibold tracking-[0.15em] text-brand-700 uppercase">
              Calculadora de preço
            </p>
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 pt-10 pb-8">
          <h1 className="text-[clamp(2.25rem,1.5rem+4vw,3.5rem)] leading-tight font-extrabold tracking-tight text-brand-900">
            Precifica
          </h1>
          <p className="text-xl text-muted">Venda pelo preço certo.</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4">
        <Calculator />
      </main>

      <footer className="mx-auto mt-12 w-full max-w-6xl px-4 pb-8">
        <div className="flex flex-wrap justify-between gap-x-12 gap-y-4 border-t border-line pt-6 text-sm text-muted">
          <div className="flex max-w-3xl flex-col gap-2">
            <p className="font-semibold text-ink">
              Precifica: calcule o preço de venda do seu produto.
            </p>
            <p>
              O preço sugerido cobre o custo de uma unidade, as taxas
              percentuais sobre a venda e a margem de lucro desejada, calculada
              sobre o preço de venda (e não como acréscimo sobre o custo).
            </p>
            <p>
              Os resultados são uma estimativa baseada nos valores informados,
              não o lucro líquido contábil.
            </p>
          </div>
          <p className="font-medium text-brand-700">Uma ferramenta NativCode</p>
        </div>
      </footer>
    </div>
  );
}
