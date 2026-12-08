import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";
import { classesCampo } from "./campo-base";

/** Área de texto nativa no padrão shadcn/ui; as quebras digitadas vão para o documento. */
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(classesCampo, "min-h-24 resize-y", className)}
      {...props}
    />
  );
}
