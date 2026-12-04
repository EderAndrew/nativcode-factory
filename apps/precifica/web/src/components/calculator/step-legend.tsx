import type { ReactNode } from "react";

/** Grade dos campos: duas colunas quando cabem 15rem cada, sem breakpoints em px. */
export const GRADE_CAMPOS =
  "grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] items-start gap-x-4 gap-y-5";

/**
 * Legenda de um grupo de campos com o número da etapa ("01", "02"). O número é só visual
 * (`aria-hidden`): o nome acessível do grupo é o texto da legenda (contracts/ui.md).
 */
export function StepLegend({
  numero,
  children,
}: {
  numero: string;
  children: ReactNode;
}) {
  return (
    <legend className="mb-4 grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 text-lg font-semibold text-brand-700">
      <span
        aria-hidden="true"
        className="rounded-md bg-surface px-2 py-0.5 text-sm font-bold text-brand-900 tabular-nums"
      >
        {numero}
      </span>
      {children}
    </legend>
  );
}
