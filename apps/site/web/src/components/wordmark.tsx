/**
 * Marca "nativcode factory." (research.md §9, "Marca"). Com `simbolo`, só no cabeçalho, o
 * "n." do favicon (`src/app/icon.svg`) vem antes do texto. O símbolo é decorativo (`aria-hidden`):
 * o texto já dá o nome. Em `em`, acompanha o tamanho do texto (zoom e texto a 200%).
 * Substituível pelo logotipo definitivo sem mudar o layout. Sem `cn()`: o cabeçalho
 * (componente client) usa esta marca, e `tailwind-merge` não deve ir para o JavaScript.
 */
export function Wordmark({
  className = "",
  simbolo = false,
}: {
  className?: string;
  simbolo?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-lg tracking-tight ${className}`}
    >
      {simbolo && (
        // Imagem de fundo, sem nó de texto: um "n." em texto entraria no texto visível do
        // link do cabeçalho e não bateria com o nome acessível dele (WCAG 2.5.3).
        <span
          aria-hidden="true"
          className="size-[1.25em] shrink-0 bg-[url(/icon.svg)] bg-contain bg-no-repeat"
        />
      )}
      <span>
        <span className="font-bold">nativcode</span>{" "}
        <span className="font-normal text-muted">factory.</span>
      </span>
    </span>
  );
}
