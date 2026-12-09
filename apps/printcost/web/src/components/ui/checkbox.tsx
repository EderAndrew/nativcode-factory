import type { ComponentProps, ReactNode } from "react";

import { cn } from "../../lib/utils";

/**
 * Caixa de seleção nativa com o rótulo em volta (research §7: checkbox, não `switch`, que
 * tem suporte limitado). A cor vem do `accent-color` da raiz (guia
 * `brand-consistent-forms`); o rótulo inteiro é o alvo de toque, com 44 px de altura.
 */
export function Checkbox({
  className,
  children,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { children: ReactNode }) {
  return (
    <label
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center gap-3 text-texto has-disabled:cursor-not-allowed has-disabled:opacity-60",
        className,
      )}
    >
      <input type="checkbox" className="size-5 shrink-0" {...props} />
      <span>{children}</span>
    </label>
  );
}
