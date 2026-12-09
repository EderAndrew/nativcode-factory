import { Marca } from "./marca";
import { ThemeToggle } from "./theme-toggle";

/**
 * Cabeçalho (contracts/ui.md, "Estrutura e ordem de foco"): marca, slogan, selo e o botão
 * de tema (research §13).
 */
export function Cabecalho() {
  return (
    <header className="border-b border-divisoria bg-cartao">
      <div className="mx-auto flex w-full max-w-[70rem] flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <Marca />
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
          <p className="rounded-full bg-dica-fundo px-3 py-1 text-sm font-medium text-dica-texto">
            Gratuito. Sem cadastro.
          </p>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
