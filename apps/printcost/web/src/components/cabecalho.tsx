import { Marca } from "./marca";

/**
 * Cabeçalho (contracts/ui.md, "Estrutura e ordem de foco"): marca, slogan e selo. A troca
 * de tema entra na T047.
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
        <p className="rounded-full bg-dica-fundo px-3 py-1 text-sm font-medium text-dica-texto">
          Gratuito. Sem cadastro.
        </p>
      </div>
    </header>
  );
}
