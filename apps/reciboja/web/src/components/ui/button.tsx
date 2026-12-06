import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";

// Altura mínima de 48 px (guia `forms`; NFR-010 pede ao menos 44 px nas ações); primária só nas ações principais
// (plan.md, "Identidade visual").
export const buttonVariants = cva(
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primaria text-primaria-texto hover:bg-secundaria",
        secondary:
          "border border-controle bg-cartao text-texto hover:bg-destaque",
        ghost: "text-texto hover:bg-destaque",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

/** Botão nativo no padrão shadcn/ui. `type` é "button" por padrão: nada é enviado. */
export function Button({
  className,
  variant,
  type = "button",
  ...props
}: ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant }), className)}
      {...props}
    />
  );
}
