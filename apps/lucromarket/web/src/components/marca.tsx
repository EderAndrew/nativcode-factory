import { cn } from "../lib/utils";

// Marca do LucroMarket (research §14): quadrado verde arredondado com uma linha de
// tendência subindo, como na referência visual, desenhada no app e sem semelhança com
// marcas de terceiros. As cores vêm dos tokens, então a marca acompanha o tema; favicon,
// `apple-icon` e imagem de compartilhamento derivam dela (T053). Decorativa: o nome
// "LucroMarket" fica ao lado.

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
      <polyline
        points="7 21.5 13 15.5 17 19.5 25 11.5"
        fill="none"
        stroke="var(--marca-texto)"
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points="19.5 11.5 25 11.5 25 17"
        fill="none"
        stroke="var(--marca-texto)"
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
