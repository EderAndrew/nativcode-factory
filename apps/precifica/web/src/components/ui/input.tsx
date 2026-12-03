import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";

/**
 * Campo de texto nativo no padrão shadcn/ui. `font-size: max(1rem, 1em)` evita o zoom
 * automático do iOS; altura mínima de 48 px (research.md §3, §9).
 */
export function Input({
  className,
  type = "text",
  ...props
}: ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "min-h-12 w-full min-w-0 rounded-lg border border-border bg-white px-3 py-2 text-[max(1rem,1em)] text-ink tabular-nums",
        "aria-invalid:border-2 aria-invalid:border-danger",
        className,
      )}
      {...props}
    />
  );
}
