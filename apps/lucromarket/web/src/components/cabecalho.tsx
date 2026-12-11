import { IconeCirculoConfirmado } from "./icones";
import { Marca } from "./marca";
import { ThemeToggle } from "./theme-toggle";

/**
 * Cabeçalho de todas as páginas (contracts/ui.md, "Páginas"): marca com link para `/`,
 * slogan, o selo "Grátis · sem cadastro" e a troca de tema (research §13).
 */
export function Cabecalho() {
  return (
    <header className="border-b border-divisoria bg-cartao">
      <div className="mx-auto flex w-full max-w-[75rem] flex-wrap items-center justify-between gap-3 px-4 py-4">
        <a
          href="/"
          className="flex min-h-11 items-center gap-3 rounded-campo text-texto no-underline"
        >
          <Marca className="size-10" />
          <span className="grid">
            <span className="text-lg leading-tight font-bold">LucroMarket</span>
            <span className="text-sm leading-tight text-texto-suave">
              Venda mais. Lucre de verdade.
            </span>
          </span>
        </a>
        <div className="flex items-center gap-3">
          <p className="flex items-center gap-1.5 rounded-full bg-selo-fundo px-3 py-1 text-sm font-semibold text-selo-texto">
            <IconeCirculoConfirmado className="size-4 shrink-0" />
            Grátis · sem cadastro
          </p>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
