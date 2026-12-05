import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";
import { classesCampo } from "./campo-base";

/** Campo de texto nativo no padrão shadcn/ui. */
export function Input({
  className,
  type = "text",
  ...props
}: ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(classesCampo, "min-h-11", className)}
      {...props}
    />
  );
}
