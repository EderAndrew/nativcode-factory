import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";

/** Rótulo nativo no padrão shadcn/ui; ligue-o ao campo com `htmlFor`. */
export function Label({ className, ...props }: ComponentProps<"label">) {
  return (
    <label
      className={cn("text-sm font-semibold text-texto", className)}
      {...props}
    />
  );
}
