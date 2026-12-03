import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";

/**
 * Aparência de botão no padrão shadcn/ui, escrito à mão (ADR 0005; Constitution VI).
 * Também estiliza links: `<a className={buttonVariants({ variant: "primary" })}>`.
 * Altura mínima de 44 px (NFR-007); o foco visível vem de `globals.css`.
 */
export const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-2 font-semibold transition-colors motion-reduce:transition-none",
  {
    variants: {
      variant: {
        primary: "bg-btn text-btn-ink hover:opacity-90",
        secondary: "border border-line bg-surface text-ink hover:bg-subtle",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

/** Botão nativo. `type` é "button" por padrão: a página não tem formulário. */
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
