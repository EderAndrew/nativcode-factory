import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";

// Botão nativo no padrão shadcn/ui (plan.md, "Identidade visual"). Altura mínima de 48 px
// (guia `forms`; NFR-010 pede ao menos 44 px). Cada estado tem um sinal próprio (guia
// `natural-interactions`): hover muda o fundo, pressionar reduz a escala (sem movimento
// com `prefers-reduced-motion`), foco usa o anel global de `globals.css`.
// Primária só nas ações principais ("Baixar PDF").
export const buttonVariants = cva(
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold transition-colors motion-safe:transition-[color,background-color,border-color,scale] motion-safe:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variante: {
        /** Fundo primário (5,18:1 claro; 7,73:1 escuro); hover na secundária (7,31; 10,37). */
        primaria: "bg-primaria text-primaria-texto hover:bg-secundaria",
        /** Fundo de destaque com texto (14,29:1; 14,99:1); hover com borda de controle. */
        secundaria:
          "border border-transparent bg-destaque text-texto hover:border-controle",
        /** Contorno de controle (4,80:1; 3,16:1 sobre o cartão); hover no destaque. */
        contornada:
          "border border-controle bg-cartao text-texto hover:bg-destaque",
        /** Sem fundo; hover no destaque. */
        fantasma: "text-texto hover:bg-destaque",
      },
      tamanho: {
        padrao: "",
        /** Botão só com ícone: quadrado de 48 px; o nome vem de `aria-label`. */
        icone: "size-12 px-0",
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
