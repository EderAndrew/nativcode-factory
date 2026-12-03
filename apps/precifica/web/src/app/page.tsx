import { Calculator } from "../components/calculator/calculator";

export default function Home() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-8 px-4 py-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold text-brand-900">Precifica</h1>
        <p className="text-lg text-muted">Venda pelo preço certo.</p>
      </header>

      <main className="flex-1">
        <Calculator />
      </main>

      <footer className="flex flex-col gap-2 border-t border-border pt-4 text-sm text-muted">
        <p>
          <strong className="text-ink">Precifica</strong>: calcule o preço de
          venda do seu produto.
        </p>
        <p>
          O preço sugerido cobre o custo de uma unidade, as taxas percentuais
          sobre a venda e a margem de lucro desejada, calculada sobre o preço de
          venda (e não como acréscimo sobre o custo).
        </p>
        <p>
          Os resultados são uma estimativa baseada nos valores informados, não o
          lucro líquido contábil.
        </p>
        <p>Uma ferramenta NativCode</p>
      </footer>
    </div>
  );
}
