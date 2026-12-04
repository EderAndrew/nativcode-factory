/** Etiqueta de preço do Precifica, a mesma do favicon (`icon.svg`). Decorativa. */
export function MarcaPrecifica() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      className="size-[2.25em] shrink-0"
    >
      <rect width="32" height="32" rx="7" fill="var(--color-brand-900)" />
      <path
        d="M9.5 7H15l10 10-8 8L7 15V9.5A2.5 2.5 0 0 1 9.5 7Z"
        fill="var(--color-surface)"
      />
      <circle cx="12" cy="12" r="2" fill="var(--color-brand-900)" />
    </svg>
  );
}
