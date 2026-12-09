import type { ReactNode } from "react";

import { Cabecalho } from "./cabecalho";
import { Rodape } from "./rodape";

/**
 * Moldura das páginas de texto (FR-021; contracts/ui.md, "Páginas de texto"), no mesmo
 * desenho das páginas de texto do OrçaPro, sem importar código dele: `<article>` com
 * linhas curtas e o link "Voltar para a calculadora" no fim. Cabeçalho e rodapé iguais
 * aos da calculadora.
 */
export function PaginaDeTexto({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-[70rem] grow px-4 py-10 sm:py-14">
        <article className="mx-auto grid max-w-[65ch] gap-4 text-pretty text-texto-suave">
          <h1 className="text-3xl font-bold text-balance text-texto sm:text-4xl">
            {titulo}
          </h1>
          {children}
          <p className="mt-8">
            <a
              href="/"
              className="inline-flex min-h-11 items-center font-semibold text-marca underline underline-offset-4"
            >
              Voltar para a calculadora
            </a>
          </p>
        </article>
      </main>
      <Rodape />
    </>
  );
}
