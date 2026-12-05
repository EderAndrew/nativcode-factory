/**
 * Classes comuns a input, select e textarea: borda de controle com 3:1 (NFR-009),
 * `font-size: max(1rem, 1em)` contra o zoom automático do iOS, altura mínima de 48 px (guia `forms`)
 * e borda de erro com `aria-invalid`.
 */
export const classesCampo =
  "w-full min-w-0 rounded-lg border border-controle bg-cartao px-3 py-2 text-[max(1rem,1em)] text-texto placeholder:text-texto-suave aria-invalid:border-2 aria-invalid:border-erro";
