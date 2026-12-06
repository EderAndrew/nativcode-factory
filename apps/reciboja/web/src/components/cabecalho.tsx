import { IconeCadeado, IconeRecibo } from "./icones";
import { ThemeToggle } from "./theme-toggle";

/** Cabeçalho de todas as páginas (contracts/ui.md, "Estrutura e textos"). */
export function Cabecalho() {
  return (
    <header className="border-b border-borda bg-cartao">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a
          href="/"
          className="flex min-h-12 items-center gap-2 text-lg font-semibold text-texto"
        >
          <span className="grid size-9 place-items-center rounded-lg bg-primaria text-primaria-texto">
            <IconeRecibo className="size-5" />
          </span>
          ReciboJá
        </a>
        <div className="flex items-center gap-3">
          <p className="flex items-center gap-2 text-sm text-texto-suave">
            <IconeCadeado className="size-4" />
            Gratuito e sem cadastro
          </p>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
