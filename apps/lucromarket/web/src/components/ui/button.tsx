import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";

// Botão nativo no padrão shadcn/ui (plan.md). Altura mínima de 44 px (alvos de toque,
// research §16). Cada estado tem um sinal próprio (guia `natural-interactions`): hover
// muda o fundo, pressionar reduz a escala (sem movimento com `prefers-reduced-motion`),
// foco usa o anel global de `globals.css`. Transições de 160 ms (research §14).
export const buttonVariants = cva(
  "transicao inline-flex min-h-11 items-center justify-center gap-2 rounded-campo px-4 py-2 font-semibold transition-[color,background-color,border-color,scale] motion-safe:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variante: {
        /** Fundo na marca, texto `marca-texto` (5,20:1 claro; 8,15:1 escuro); hover sublinha (sem mudar as cores medidas). */
        primaria:
          "bg-marca text-marca-texto underline-offset-4 hover:underline",
        /** Contorno de campo (3:1 de componente) sobre o cartão; hover no realce. */
        secundaria: "border border-campo bg-cartao text-texto hover:bg-realce",
        /** Sem fundo; hover no realce. */
        fantasma: "text-texto hover:bg-realce",
      },
      tamanho: {
        padrao: "",
        /** Botão só com ícone: quadrado de 44 px; o nome vem de `aria-label`. */
        icone: "size-11 px-0",
      },
    },
    defaultVariants: { variante: "primaria", tamanho: "padrao" },
  },
);

/** `type` é "button" por padrão: nada é enviado (`csp-estatica --form-action none`). */
export function Button({
  className,
  variante,
  tamanho,
  type = "button",
  ...props
}: ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variante, tamanho }), className)}
      {...props}
    />
  );
}
