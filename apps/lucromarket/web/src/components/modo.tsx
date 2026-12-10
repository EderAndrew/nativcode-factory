"use client";

import type { Modo } from "../domain/tipos";

// Troca de modo (research §7; contracts/ui.md, "Calculadora: ordem do documento"): rádios
// nativos num `<fieldset>`, com aparência de controle segmentado. As setas mudam a
// seleção (comportamento nativo) e o foco fica no rádio. O modo marcado tem fundo e uma
// borda inferior de 3 px (sombra interna, sem mudar dimensões), além da cor. Se os
// segmentos não couberem, o grupo rola na horizontal dentro de si (guia `tabs`,
// estratégia 1), nunca quebra em duas linhas.
//
// "Comparar marketplaces" entra com a User Story 4 (T041–T042): até lá, o grupo tem só os
// dois modos com tela.

const MODOS: readonly { valor: Modo; rotulo: string }[] = [
  { valor: "lucro", rotulo: "Quanto eu lucro" },
  { valor: "preco", rotulo: "Que preço cobrar" },
];

export function TrocaModo({
  modo,
  onTrocar,
}: {
  modo: Modo;
  onTrocar: (modo: Modo) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Modo de cálculo</legend>
      <div className="flex w-fit max-w-full gap-0.5 overflow-x-auto sm:gap-1 rounded-cartao border border-divisoria bg-cartao p-1 [scroll-padding-inline:0.25rem]">
        {MODOS.map(({ valor, rotulo }) => {
          const id = `modo-${valor}`;
          return (
            <div key={valor} className="relative flex-none">
              {/* O rádio cobre o segmento inteiro (recebe clique e foco); o rótulo, por
                  baixo, mostra o estado pelo `peer-checked`. */}
              <input
                type="radio"
                id={id}
                name="modo"
                value={valor}
                checked={modo === valor}
                onChange={() => onTrocar(valor)}
                className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-campo"
              />
              <label
                htmlFor={id}
                className="transicao pointer-events-none flex min-h-11 items-center rounded-campo px-3 text-sm sm:px-4 font-semibold whitespace-nowrap text-texto-suave transition-[background-color,color,box-shadow] peer-checked:bg-realce peer-checked:text-marca peer-checked:shadow-[inset_0_-3px_0_var(--marca)] peer-hover:text-texto peer-checked:peer-hover:text-marca"
              >
                {rotulo}
              </label>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
