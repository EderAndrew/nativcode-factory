"use client";

const TITULO_ID = "dados-do-produto";

/**
 * Formulário da calculadora (contracts/ui.md, "Estrutura e nomes acessíveis"). Não há
 * envio: o resultado é atualizado a cada mudança (RN-011). Os grupos de campos, o
 * resultado e as ações entram nas histórias de usuário (tasks.md, Fases 3 a 8).
 */
export function Calculator() {
  return (
    <form
      aria-labelledby={TITULO_ID}
      noValidate
      onSubmit={(evento) => evento.preventDefault()}
      className="flex flex-col gap-6"
    >
      <h2 id={TITULO_ID} className="text-xl font-semibold text-brand-900">
        Dados do produto
      </h2>
    </form>
  );
}
