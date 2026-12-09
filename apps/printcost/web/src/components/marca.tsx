import { cn } from "../lib/utils";

// Marca do PrintCost (research §14): camadas empilhadas de uma peça impressa sobre um
// quadrado arredondado na cor da marca, desenhada no app, sem semelhança com marcas de
// terceiros. As cores vêm dos tokens, então a marca acompanha o tema. Decorativa: o nome
// "PrintCost" fica ao lado.

export function Marca({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width="32"
      height="32"
      aria-hidden="true"
      focusable="false"
      className={cn("size-8 shrink-0", className)}
    >
      <rect width="32" height="32" rx="8" fill="var(--marca)" />
      <rect
        x="7"
        y="20"
        width="18"
        height="4"
        rx="1.5"
        fill="var(--marca-texto)"
      />
      <rect
        x="9"
        y="14.5"
        width="14"
        height="4"
        rx="1.5"
        fill="var(--marca-texto)"
        opacity="0.8"
      />
      <rect
        x="11"
        y="9"
        width="10"
        height="4"
        rx="1.5"
        fill="var(--marca-texto)"
        opacity="0.6"
      />
    </svg>
  );
}
