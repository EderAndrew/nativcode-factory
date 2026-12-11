import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";

type PropsInput = Omit<ComponentProps<"input">, "type"> & {
  /** Unidade mostrada dentro do campo: "R$" no início, "%" no fim (contracts/ui.md). */
  unidade?: "R$" | "%";
  /** `id` do texto da unidade, para o `aria-describedby` de quem usa o campo. */
  idUnidade?: string;
};

/**
 * Campo de texto nativo no padrão shadcn/ui (research §5: `type="text"`,
 * `inputmode="decimal"`, sem máscara; o texto digitado nunca é reescrito). Borda no token
 * `campo` (3:1 de componente), `font-size: max(1rem, 1em)` contra o zoom automático do
 * iOS, borda dupla de erro com `aria-invalid` (o erro também é dito em texto, nunca só
 * pela cor). Altura de 44 px. A unidade fica dentro do campo, fora da área de digitação
 * (`pointer-events: none`), e é ligada ao campo por `aria-describedby`.
 */
export function Input({
  className,
  unidade,
  idUnidade,
  inputMode = "decimal",
  ...props
}: PropsInput) {
  const campo = (
    <input
      type="text"
      inputMode={inputMode}
      autoComplete="off"
      spellCheck={false}
      className={cn(
        "transicao min-h-11 w-full min-w-0 rounded-campo border border-campo bg-cartao px-3 py-2 text-[max(1rem,1em)] text-texto transition-[border-color] placeholder:text-texto-suave disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-2 aria-invalid:border-prejuizo",
        unidade === "R$" && "ps-10",
        unidade === "%" && "pe-8",
        className,
      )}
      {...props}
    />
  );
  if (!unidade) return campo;
  return (
    <div className="relative">
      {campo}
      <span
        id={idUnidade}
        className={cn(
          "pointer-events-none absolute inset-y-0 flex items-center text-sm font-medium text-texto-suave",
          unidade === "R$" ? "start-3" : "end-3",
        )}
      >
        {unidade === "R$" ? "R$" : "%"}
      </span>
    </div>
  );
}
