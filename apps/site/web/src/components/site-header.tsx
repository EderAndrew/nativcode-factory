"use client";

import { usePathname } from "next/navigation";

import { SECOES } from "./secoes";
import { Wordmark } from "./wordmark";

/**
 * Cabeçalho na forma larga. O menu recolhido entra em US4 (T038) e o botão de tema em
 * US5 (T042). Links são `<a>` comuns, sem `next/link`: nada é pré-carregado depois do
 * carregamento (SC-013).
 */
export function SiteHeader() {
  // Na `/`, a marca leva ao conteúdo; nas demais rotas, à página inicial.
  const naInicial = usePathname() === "/";

  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        {/* O nome contém o texto visível "nativcode factory." (WCAG 2.5.3). */}
        <a
          href={naInicial ? "#conteudo" : "/"}
          aria-label="NativCode factory, início"
          className="inline-flex min-h-11 items-center rounded-md"
        >
          <Wordmark />
        </a>
        <nav aria-label="Principal">
          <ul className="flex flex-wrap items-center gap-x-1">
            {SECOES.map((secao) => (
              <li key={secao.href}>
                <a
                  href={secao.href}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-3 font-medium text-muted hover:text-ink"
                >
                  {secao.rotulo}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
