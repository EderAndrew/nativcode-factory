/**
 * Rodapé (contracts/ui.md): produto, identificação discreta da NativCode (só texto) e
 * aviso de estimativa (RN-010).
 */
export function Rodape() {
  return (
    <footer className="mt-auto border-t border-divisoria bg-cartao">
      <div className="mx-auto grid w-full max-w-[70rem] gap-1 px-4 py-6 text-sm text-texto-suave">
        <p className="font-medium text-texto">
          PrintCost — Da primeira camada ao lucro.
        </p>
        <p>Um produto NativCode.</p>
        <p>
          Os resultados são estimativas e dependem dos dados informados; não há
          garantia de lucro ou de retorno financeiro.
        </p>
      </div>
    </footer>
  );
}
