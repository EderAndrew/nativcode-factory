/**
 * "Como calculamos" (contracts/ui.md, "Área de resultado"; FR-019). `<details>` nativo:
 * abre pelo teclado sem JavaScript. Sem valores em reais, para não parecer recomendação.
 */
export function Methodology() {
  return (
    <details className="rounded-xl border border-border p-4">
      <summary className="min-h-12 cursor-pointer content-center font-semibold text-brand-900">
        Como calculamos
      </summary>
      <div className="mt-2 flex flex-col gap-2 text-ink">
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
