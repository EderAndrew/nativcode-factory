import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";

/**
 * Resultado calculado (total do item, resumo) num `<output>` nativo: os leitores de tela
 * o tratam como resultado, ligado aos campos de origem por `htmlFor`. Algarismos
 * tabulares para os valores não "dançarem" enquanto se digita.
 */
export function Output({ className, ...props }: ComponentProps<"output">) {
  return (
    <output
      className={cn("font-semibold text-texto tabular-nums", className)}
      {...props}
    />
  );
}
