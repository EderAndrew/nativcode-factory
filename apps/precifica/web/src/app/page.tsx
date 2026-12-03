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

      <footer className="border-t border-border pt-4 text-sm text-muted">
        <p>Precifica: calcule o preço de venda do seu produto.</p>
        <p>Uma ferramenta NativCode</p>
      </footer>
    </div>
  );
}
