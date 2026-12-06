const LINK =
  "inline-flex min-h-11 items-center text-texto-suave underline-offset-4 hover:text-texto hover:underline";

/**
 * Rodapé de todas as páginas (contracts/ui.md, "Estrutura e textos"; FR-075, FR-076).
 * Discreto: texto suave e pequeno. O link da NativCode fica sublinhado por estar no meio
 * do texto.
 */
export function Rodape() {
  return (
    <footer className="border-t border-borda bg-cartao">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-semibold text-texto">ReciboJá</p>
          <p className="text-texto-suave">
            Gerador gratuito de recibos de pagamento
          </p>
        </div>
        <nav aria-label="Rodapé">
          <ul className="flex flex-wrap gap-x-6">
            <li>
              <a href="/privacidade/" className={LINK}>
                Privacidade
              </a>
            </li>
            <li>
              <a href="/termos/" className={LINK}>
                Termos de uso
              </a>
            </li>
          </ul>
        </nav>
        <p className="text-texto-suave">
          Desenvolvido por{" "}
          <a
            href="https://nativcode.com.br"
            className="inline-flex min-h-11 items-center text-texto-suave underline underline-offset-4 hover:text-texto"
          >
            NativCode
          </a>
        </p>
      </div>
    </footer>
  );
}
