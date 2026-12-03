import { linkDeContato, produtosDisponiveis } from "../content/derive";
import { produtos as registroReal, type Produto } from "../content/produtos";
import { site as siteReal, type Site } from "../content/site";
import { SECOES } from "./secoes";
import { Wordmark } from "./wordmark";

const LINK =
  "inline-flex min-h-11 items-center rounded-md text-muted hover:text-ink";

/**
 * Rodapé de todas as rotas (contracts/ui.md, "Rodapé"). Registro e conteúdo entram por
 * props só para os testes de renderização (T030, T048); a página usa os reais.
 */
export function SiteFooter({
  registro = registroReal,
  site = siteReal,
}: {
  registro?: readonly Produto[];
  site?: Site;
}) {
  const disponiveis = produtosDisponiveis(registro);
  const contato = linkDeContato(site.contato);
  // Ano do build (research.md §13): a página é estática, publicada de novo a cada ano.
  const ano = new Date().getFullYear();

  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] sm:px-6">
        <div className="space-y-2">
          <Wordmark />
          <p className="max-w-[40ch] text-muted">{site.descricao.rodape}</p>
          {contato !== null && (
            <p>
              <a href={contato.href} className={LINK}>
                {contato.endereco}
              </a>
            </p>
          )}
        </div>

        <nav aria-label="Rodapé">
          <ul>
            {SECOES.map((secao) => (
              <li key={secao.href}>
                <a href={secao.href} className={LINK}>
                  {secao.rotulo}
                </a>
              </li>
            ))}
            <li>
              <a href="/privacidade/" className={LINK}>
                Política de privacidade
              </a>
            </li>
          </ul>
        </nav>

        {disponiveis.length > 0 && (
          <section aria-labelledby="rodape-produtos">
            <h2 id="rodape-produtos" className="font-semibold">
              Produtos
            </h2>
            <ul>
              {disponiveis.map((produto) => (
                <li key={produto.id}>
                  <a href={produto.url} className={LINK}>
                    {produto.nome}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <p className="mx-auto max-w-6xl border-t border-line px-4 py-6 text-sm text-muted sm:px-6">
        © {ano} NativCode.
      </p>
    </footer>
  );
}
