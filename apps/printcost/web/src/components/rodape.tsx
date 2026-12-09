import { PAGINAS_DE_TEXTO } from "../app/metadados";

const LINK =
  "inline-flex min-h-11 items-center underline underline-offset-4 hover:text-texto";

/**
 * Rodapé de todas as páginas (contracts/ui.md, "Estrutura e ordem de foco"): produto e
 * frase da referência visual, links das páginas de texto (FR-021), identificação discreta
 * da NativCode (só texto) e aviso de estimativa (RN-010).
 */
export function Rodape() {
  return (
    <footer className="mt-auto border-t border-divisoria">
      <div className="mx-auto grid w-full max-w-[70rem] gap-3 px-4 py-6 text-sm text-texto-suave">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <p>PrintCost — da primeira camada ao lucro.</p>
          <p>Feito para quem transforma ideias em peças.</p>
        </div>
        <nav aria-label="Rodapé">
          <ul className="flex flex-wrap gap-x-6">
            {PAGINAS_DE_TEXTO.map(({ rota, titulo }) => (
              <li key={rota}>
                <a href={rota} className={LINK}>
                  {titulo}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p>
          Um produto NativCode. Os resultados são estimativas e dependem dos
          dados informados; não há garantia de lucro ou de retorno financeiro.
        </p>
      </div>
    </footer>
  );
}
