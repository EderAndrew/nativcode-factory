import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";
import { IconeSetaBaixo } from "../icones";

/**
 * `<select>` nativo (contracts/ui.md: Marketplace). O controle e a lista continuam do
 * sistema, com teclado e leitor de tela nativos; só a caixa segue os tokens, com a seta
 * desenhada por cima (`pointer-events: none`). `appearance: base-select` (guia
 * `branded-select-styling`) não é usado: a lista do sistema basta para seis opções.
 */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        className={cn(
          "transicao min-h-11 w-full min-w-0 appearance-none rounded-campo border border-campo bg-cartao py-2 ps-3 pe-10 text-[max(1rem,1em)] text-texto transition-[border-color] disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
        {...props}
      />
      <IconeSetaBaixo className="pointer-events-none absolute inset-y-0 end-3 my-auto size-5 text-texto-suave" />
    </div>
  );
}
