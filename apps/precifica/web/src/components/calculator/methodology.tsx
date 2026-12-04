/**
 * "Como calculamos" (contracts/ui.md, "Área de resultado"; FR-019). `<details>` nativo:
 * abre pelo teclado sem JavaScript. Sem valores em reais, para não parecer recomendação.
 */
export function Methodology() {
  return (
    <details className="group rounded-xl border border-line bg-white">
      <summary className="grid min-h-12 cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-xl px-4 py-3 font-semibold text-brand-900 [&::-webkit-details-marker]:hidden">
        Como calculamos
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="size-[1.25em] shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
        >
          <path
            fillRule="evenodd"
            d="M5.22 7.22a.75.75 0 0 1 1.06 0L10 10.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 8.28a.75.75 0 0 1 0-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </summary>
      <div className="flex flex-col gap-2 px-4 pb-4 text-ink">
        <p>
          <code className="font-sans font-semibold">
            Preço = Custo ÷ (1 − (Margem + Taxas) ÷ 100)
          </code>
        </p>
        <p>
          A margem é a parte do <strong>preço de venda</strong> que fica como
          lucro. Ela é diferente de um acréscimo sobre o custo: com custo de 100
          e margem de 20%, o preço é 125 (20% de 125 é 25); um acréscimo de 20%
          sobre o custo daria 120, e o lucro seria só 16,67% do preço.
        </p>
        <p>
          As taxas sobre a venda (cartão, comissões, tributos) também são
          percentuais do preço, por isso entram junto com a margem.
        </p>
        <p>
          O preço é arredondado para cima até o centavo, só quando a conta não
          dá um número exato de centavos. Taxas, lucro e margem efetiva são
          calculados sobre esse preço exibido.
        </p>
      </div>
    </details>
  );
}
