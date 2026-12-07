const LINK = "inline-flex min-h-11 items-center underline underline-offset-4";

/**
 * Rodapé de todas as páginas (contracts/ui.md, "Estrutura e marcos"; FR-057). O link
 * continua "Termos de Uso"; o `<h1>` da página é "Termos de uso" (contracts/ui.md).
 */
export function Rodape() {
  return (
    <footer className="border-t border-borda">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm text-texto-suave">
        <span className="font-semibold text-texto">OrçaPro</span>
        <a href="https://nativcode.com.br" className={LINK}>
          Desenvolvido por NativCode
        </a>
        <a href="/privacidade/" className={LINK}>
          Política de Privacidade
        </a>
        <a href="/termos/" className={LINK}>
          Termos de Uso
        </a>
      </div>
    </footer>
  );
}
