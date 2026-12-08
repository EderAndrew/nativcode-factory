import type { ComponentProps, ReactNode } from "react";

import { cn } from "../../lib/utils";

// Checkbox e radio nativos (guias `checkbox` e `brand-consistent-forms`): cor pela
// `accent-color` da página (primária, ≥ 3:1 sobre o fundo nos dois temas), teclado,
// estados e foco do próprio navegador. O rótulo envolve o controle e dá a área de toque
// de 44 px; o controle visual fica em unidades relativas.

type PropsOpcao = Omit<ComponentProps<"input">, "type" | "children"> & {
  /** Texto do rótulo. */
  children: ReactNode;
  /** Classes do rótulo que envolve o controle. */
  classeRotulo?: string;
};

const classesRotulo =
  "inline-flex min-h-11 cursor-pointer items-center gap-3 text-texto has-disabled:cursor-not-allowed has-disabled:opacity-60";
const classesControle =
  "size-5 shrink-0 cursor-pointer disabled:cursor-not-allowed";

function Opcao({
  tipo,
  className,
  classeRotulo,
  children,
  ...props
}: PropsOpcao & { tipo: "checkbox" | "radio" }) {
  return (
    <label className={cn(classesRotulo, classeRotulo)}>
      <input
        type={tipo}
        className={cn(classesControle, className)}
        {...props}
      />
      <span>{children}</span>
    </label>
  );
}

export function Checkbox(props: PropsOpcao) {
  return <Opcao tipo="checkbox" {...props} />;
}

export function Radio(props: PropsOpcao) {
  return <Opcao tipo="radio" {...props} />;
}
