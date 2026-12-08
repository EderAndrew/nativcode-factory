import { cn } from "../lib/utils";

// Logotipo do OrçaPro (research §14): marca própria, desenhada no app, sem semelhança
// com marcas de terceiros. Quadrado arredondado na cor primária com uma folha de
// documento e um traço de "check" no realce (decorativo, nunca texto). As cores vêm dos
// tokens, então a marca acompanha o tema. Decorativa: o nome "OrçaPro" fica ao lado.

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
      <rect width="32" height="32" rx="8" fill="var(--primaria)" />
      <path
        d="M11 6.5h8.2a1 1 0 0 1 .7.3l3.8 3.8a1 1 0 0 1 .3.7V24.5a1 1 0 0 1-1 1H11a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1Z"
        fill="var(--primaria-texto)"
      />
      <path
        d="M13.5 12h5M13.5 15.5h7"
        stroke="var(--primaria)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="m13.5 20 2.2 2.2 4.8-4.8"
        fill="none"
        stroke="var(--realce)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
