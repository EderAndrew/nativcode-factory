import { Marca } from "./marca";
import { ThemeToggle } from "./theme-toggle";

/**
 * Cabeçalho de todas as páginas (contracts/ui.md, "Estrutura e marcos"): marca com link
 * para a inicial, "Uma criação NativCode" e o alternador de tema (US11). O alternador
 * fica sempre na primeira linha; a frase quebra para baixo em 320 px.
 */
export function Cabecalho() {
  return (
    <header className="border-b border-borda bg-cartao">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <a
            href="/"
            className="flex min-h-11 items-center gap-2 rounded-lg text-lg font-bold text-texto"
          >
            <Marca />
            OrçaPro
          </a>
          <span className="text-sm text-texto-suave">
            Uma criação NativCode
          </span>
        </div>
        <div className="ms-auto">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
