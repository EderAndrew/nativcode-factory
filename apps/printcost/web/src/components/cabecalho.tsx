import { IconeCirculoConfirmado } from "./icones";
import { Marca } from "./marca";
import { ThemeToggle } from "./theme-toggle";

/**
 * Cabeçalho (contracts/ui.md, "Estrutura e ordem de foco"): marca, slogan, selo e o botão
 * de tema (research §13).
 */
export function Cabecalho() {
  return (
    <header className="border-b border-divisoria bg-cartao">
      <div className="mx-auto flex w-full max-w-[70rem] flex-wrap items-center justify-between gap-3 px-4 py-4">
        <div className="flex items-center gap-3">
          <Marca className="size-10" />
          <div>
            <p className="text-lg leading-tight font-bold text-texto">
              PrintCost
            </p>
            <p className="text-sm leading-tight text-texto-suave">
              Imprima com precisão. Venda com lucro.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="flex items-center gap-1.5 text-sm text-texto-suave">
            <IconeCirculoConfirmado className="size-4 shrink-0 text-marca" />
            Gratuito. Sem cadastro.
          </p>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
