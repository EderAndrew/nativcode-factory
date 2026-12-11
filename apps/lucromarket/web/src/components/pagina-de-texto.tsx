import type { Metadata } from "next";

import type { PaginaTexto } from "../content/paginas";
import { Cabecalho } from "./cabecalho";
import { Rodape } from "./rodape";

/** Título e descrição próprios da página (canônica e Open Graph entram na T053). */
export function metadadosDaPagina({
  titulo,
  descricao,
}: PaginaTexto): Metadata {
  return { title: `${titulo} — LucroMarket`, description: descricao };
}

/**
 * Páginas de texto (contracts/ui.md, "Páginas"): mesmo cabeçalho e rodapé da
 * calculadora, um `<h1>` e cada pergunta ou tema num `<section>` rotulado pelo seu
 * `<h2>`, sempre visível (research §21). Linhas de até 65 caracteres e o link "Voltar para
 * a calculadora" no fim. O link da página no rodapé leva `aria-current="page"`.
 */
export function PaginaDeTexto({ pagina }: { pagina: PaginaTexto }) {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-[75rem] grow px-4 pt-10 pb-16 sm:pt-14">
        <article className="mx-auto grid max-w-[65ch] gap-8 text-pretty">
          <h1 className="text-4xl font-bold tracking-tight text-balance">
            {pagina.titulo}
          </h1>
          {pagina.abertura?.map((paragrafo) => (
            <p key={paragrafo} className="text-texto-suave">
              {paragrafo}
            </p>
          ))}
          {pagina.secoes.map((secao, indice) => {
            const id = `secao-${indice + 1}`;
            return (
              <section
                key={secao.titulo}
                aria-labelledby={id}
                className="grid gap-3"
              >
                <h2 id={id} className="text-xl font-semibold text-balance">
                  {secao.titulo}
                </h2>
                {secao.paragrafos.map((paragrafo) => (
                  <p key={paragrafo} className="text-texto-suave">
                    {paragrafo}
                  </p>
                ))}
              </section>
            );
          })}
          <p>
            <a
              href="/"
              className="inline-flex min-h-11 items-center font-semibold text-marca underline underline-offset-4"
            >
              Voltar para a calculadora
            </a>
          </p>
        </article>
      </main>
      <Rodape atual={pagina.rota} />
    </>
  );
}
