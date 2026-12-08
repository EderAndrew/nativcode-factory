/**
 * Classes comuns a input e textarea: borda no token Controle (3:1 de componente,
 * NFR-009), `font-size: max(1rem, 1em)` contra o zoom automático do iOS, borda dupla de
 * erro com `aria-invalid` (o erro também é dito em texto, nunca só pela cor).
 */
export const classesCampo =
  "w-full min-w-0 rounded-lg border border-controle bg-cartao px-3 py-2 text-[max(1rem,1em)] text-texto placeholder:text-texto-suave disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-2 aria-invalid:border-erro";
