import type { ReactNode } from "react";

/** Data da última atualização de um texto legal. */
export interface Atualizacao {
  readonly iso: string;
  readonly texto: string;
}

/**
 * Moldura das páginas legais (contracts/ui.md, "Páginas legais, 404 e metadados"): texto
 * em `<article>` com linhas curtas e `text-wrap: pretty` nos parágrafos (guia
 * `typography`), data de atualização e link "Voltar para o gerador". Cabeçalho e rodapé
 * vêm do layout.
 */
export function PaginaDeTexto({
  titulo,
  atualizadaEm,
  children,
}: {
  titulo: string;
  atualizadaEm: Atualizacao;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-7xl grow px-4 py-10 sm:py-14">
      <article className="texto-legal mx-auto max-w-[60ch] text-texto">
        <h1 className="text-3xl font-bold text-balance sm:text-4xl">
          {titulo}
        </h1>
        <p className="mt-3 text-sm text-texto-suave">
          Última atualização:{" "}
          <time dateTime={atualizadaEm.iso}>{atualizadaEm.texto}</time>
        </p>
        {children}
        <p className="mt-12">
          <a
            href="/"
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-4"
          >
            Voltar para o gerador
          </a>
        </p>
      </article>
    </main>
  );
}
