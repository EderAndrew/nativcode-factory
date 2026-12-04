import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";

export const buttonVariants = cva(
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 py-2 font-semibold transition-colors",
  {
    variants: {
      variant: {
        primary: "bg-brand-900 text-white hover:bg-brand-700",
        secondary:
          "border border-line bg-white text-brand-900 hover:bg-surface",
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
