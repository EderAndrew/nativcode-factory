import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";

/**
 * Campo de texto nativo no padrão shadcn/ui (research §4: `type="text"`, sem máscara; o
 * `inputmode` vem de quem usa). Borda no token `campo` (3:1 de componente),
 * `font-size: max(1rem, 1em)` contra o zoom automático do iOS, borda dupla de erro com
 * `aria-invalid` (o erro também é dito em texto, nunca só pela cor). Altura de 44 px.
 */
export function Input({
  className,
  type = "text",
  ...props
}: ComponentProps<"input">) {
  return (
    <input
      type={type}
      autoComplete="off"
      className={cn(
        "min-h-11 w-full min-w-0 rounded-lg border border-campo bg-cartao px-3 py-2 text-[max(1rem,1em)] text-texto placeholder:text-texto-suave disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-2 aria-invalid:border-erro",
        className,
      )}
      {...props}
    />
  );
}
