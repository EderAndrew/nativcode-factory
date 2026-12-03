/**
 * Marca em texto "nativcode factory." (research.md §9, "Marca"). Substituível pelo
 * logotipo definitivo sem mudar o layout. Sem `cn()`: o cabeçalho (componente client)
 * usa esta marca, e `tailwind-merge` não deve ir para o JavaScript da página.
 */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`text-lg tracking-tight ${className}`}>
      <span className="font-bold">nativcode</span>{" "}
      <span className="font-normal text-muted">factory.</span>
    </span>
  );
}
