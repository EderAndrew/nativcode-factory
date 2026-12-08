import type { ReactNode } from "react";

/**
 * Cartão de uma seção numerada do formulário (contracts/ui.md; research §14: seções
 * "01–04"). O número é decorativo; o nome da seção vem do `<h3>`.
 */
export function Secao({
  id,
  numero,
  titulo,
  children,
}: {
  id: string;
  numero: string;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="rounded-cartao border border-divisoria bg-cartao p-4 sm:p-6"
    >
      <h3
        id={id}
        className="flex items-baseline gap-2 text-lg font-semibold text-texto"
      >
        <span aria-hidden="true" className="numeros text-sm text-marca">
          {numero}
        </span>
        {titulo}
      </h3>
      <div className="mt-4 grid gap-5">{children}</div>
    </section>
  );
}
