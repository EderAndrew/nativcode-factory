// Página mínima da T007: só o título. Calculadora, cabeçalho e rodapé entram na US1
// (T028–T031).
export default function Inicio() {
  return (
    <main className="mx-auto grid w-full max-w-[70rem] grow gap-6 px-4 py-8">
      <h1 className="text-3xl font-bold text-balance sm:text-4xl">
        Descubra quanto realmente sobra de cada venda.
      </h1>
    </main>
  );
}
