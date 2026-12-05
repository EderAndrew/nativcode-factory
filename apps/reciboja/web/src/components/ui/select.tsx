import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";
import { classesCampo } from "./campo-base";

/**
 * `<select>` nativo (guia `select-menu-interaction`, research §10): acessível e com o
 * seletor do sistema no celular. Sem Radix.
 */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn(classesCampo, "min-h-11", className)} {...props} />
  );
}
