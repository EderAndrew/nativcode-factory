"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type MouseEvent } from "react";

import { MenuIcon } from "./icons";
import { SECOES } from "./secoes";
import { ThemeToggle } from "./theme-toggle";
import { Wordmark } from "./wordmark";

const ID_MENU = "menu-principal";

/**
 * Cabeçalho de todas as rotas (contracts/ui.md, "Cabeçalho"; research.md §6; guia
 * `navbar`). Um único `<nav>`: a lista é um popover aberto pelo botão "Menu" e vira
 * navegação em linha quando a linha inteira cabe, medida no próprio cabeçalho, sem
 * breakpoint fixo. Sem script o cabeçalho fica recolhido e o popover nativo funciona.
 * O botão de tema é o último item da lista: em linha no cabeçalho e dentro do menu
 * recolhido (US4, cenário 2; ordem de foco do contrato). Links são `<a>` comuns, sem `next/link`: nada é
 * pré-carregado depois do carregamento (SC-013).
 */
export function SiteHeader() {
  // Na `/`, a marca leva ao conteúdo; nas demais rotas, à página inicial.
  const naInicial = usePathname() === "/";
  const cabecalho = useRef<HTMLElement>(null);
  const linha = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Polyfill só onde falta a API, fora do bundle principal (research.md §6).
    if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
      void import("@oddbird/popover-polyfill");
    }

    const header = cabecalho.current;
    const inner = linha.current;
    const menu = lista.current;
    const gatilho = botao.current;
    if (!header || !inner || !menu || !gatilho) return;

    let larguraMedida = 0;
    let quadro = 0;

    function medir(forcar: boolean) {
      if (!header || !inner || !menu || !gatilho) return;
      const largura = header.clientWidth;
      const larga = header.classList.contains("is-wide");
      // Recolhido, só mede de novo quando o cabeçalho cresce: medir a cada redução
      // alternaria as formas sem parar (guia `navbar`).
      if (!forcar && !larga && largura <= larguraMedida) {
        larguraMedida = largura;
        return;
      }
      larguraMedida = largura;

      // Um popover aberto fica na camada superior, fora da linha: tira o atributo para
      // medir e o reabre se a forma continuar recolhida. `setAttribute`/`removeAttribute`
      // em vez da propriedade `popover` (o polyfill depende disso).
      const estavaAberto =
        menu.hasAttribute("popover") && menu.matches(":popover-open");
      menu.removeAttribute("popover");
      header.classList.add("is-wide", "is-measuring");
      const cabe = inner.scrollWidth <= inner.clientWidth;
      if (!cabe) {
        header.classList.remove("is-wide");
        menu.setAttribute("popover", "auto");
        if (estavaAberto) {
          (
            menu.showPopover as (opcoes?: { source?: HTMLElement }) => void
          ).call(menu, { source: gatilho });
        }
      }
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(() =>
        header.classList.remove("is-measuring"),
      );
    }

    medir(true);
    const observador = new ResizeObserver(() => medir(false));
    observador.observe(header);
    observador.observe(menu);
    return () => {
      observador.disconnect();
      cancelAnimationFrame(quadro);
    };
  }, []);

  // O popover não fecha sozinho ao seguir um link de âncora (research.md §6).
  function fecharAoEscolher(evento: MouseEvent<HTMLUListElement>) {
    const menu = evento.currentTarget;
    if (
      evento.target instanceof Element &&
      evento.target.closest("a") &&
      menu.hasAttribute("popover") &&
      menu.matches(":popover-open")
    ) {
      menu.hidePopover();
    }
  }

  return (
    <header ref={cabecalho} className="site-header border-b border-line">
      <div
        ref={linha}
        className="header-inner mx-auto flex max-w-6xl items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:px-6"
      >
        {/* O nome contém o logotipo "nativcode" e o texto visível "factory." (WCAG 2.5.3). */}
        <a
          href={naInicial ? "#conteudo" : "/"}
          aria-label="NativCode factory, início"
          className="inline-flex min-h-11 items-center rounded-md"
        >
          <Wordmark />
        </a>
        <nav aria-label="Principal" className="site-nav">
          <button
            ref={botao}
            type="button"
            popoverTarget={ID_MENU}
            popoverTargetAction="toggle"
            aria-controls={ID_MENU}
            className="menu-button inline-flex min-h-11 min-w-11 items-center gap-2 rounded-md border border-line bg-surface px-3 font-medium text-ink hover:bg-subtle"
          >
            <MenuIcon />
            <span>Menu</span>
          </button>
          {/* Logo após o botão: o navegador não acrescenta `aria-details` (guia `navbar`). */}
          <ul
            ref={lista}
            id={ID_MENU}
            popover="auto"
            onClick={fecharAoEscolher}
            className="site-menu"
          >
            {SECOES.map((secao) => (
              <li key={secao.href}>
                <a
                  href={secao.href}
                  className="flex min-h-11 min-w-11 items-center rounded-md px-3 font-medium text-muted hover:text-ink"
                >
                  {secao.rotulo}
                </a>
              </li>
            ))}
            <li className="tema-item">
              <ThemeToggle />
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
