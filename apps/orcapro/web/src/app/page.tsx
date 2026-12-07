// Página mínima da fase de Setup (T009): só a apresentação de FR-004. O gerador entra
// com as histórias de usuário (contracts/ui.md, "Estrutura e marcos").
export default function Inicio() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <p className="text-sm font-semibold">Simples do início ao PDF</p>
      <h1 className="mt-2 text-3xl font-bold text-balance">
        Orçamentos profissionais, sem complicação.
      </h1>
      <p className="mt-3 max-w-prose text-pretty">
        Crie, personalize e compartilhe seus orçamentos gratuitamente, sem
        cadastro.
      </p>
    </main>
  );
}
