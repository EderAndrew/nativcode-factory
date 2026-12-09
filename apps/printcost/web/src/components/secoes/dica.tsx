"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { IconeAjuda } from "../icones";

/** Atraso para fechar ao tirar o mouse: dá tempo de levá-lo até a dica (WCAG 1.4.13). */
const FECHAR_MS = 200;

/**
 * Ajuda de um campo num botão "?" (toggletip; FR-019, Clarifications 2026-12-09; guia
 * modern-web-guidance `tooltip`). A dica é um `popover="auto"`: abre ao passar o mouse,
 * ao focar ou ao tocar/clicar (`popovertarget` com ação `show`, que funciona antes da
 * hidratação); fecha com Esc, ao tocar fora (light dismiss) ou ao tirar o mouse do botão
 * e da dica, quando foi o mouse que a abriu. `interestfor` e `popover="hint"` ainda não
 * existem no Safari e no Firefox, e o comportamento deles é reproduzido aqui sem
 * polyfill. O texto fica no `id` dado, para o campo apontar `aria-describedby` para ele
 * mesmo com a dica fechada.
 */
export function Dica({
  id,
  assunto,
  children,
}: {
  id: string;
  /** Rótulo do campo: o botão se chama "Ajuda: {assunto}". */
  assunto: string;
  children: ReactNode;
}) {
  const botao = useRef<HTMLButtonElement>(null);
  const dica = useRef<HTMLDivElement>(null);
  const fechar = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Aberta pelo mouse: fecha quando ele sai. Aberta por toque, clique ou foco: fica. */
  const peloMouse = useRef(false);
  const [aberta, setAberta] = useState(false);

  useEffect(() => {
    const b = botao.current;
    const d = dica.current;
    if (!b || !d) return;
    // Âncora explícita pelo CSSOM (a CSP do build não aceita `style` no HTML): vale
    // também quando a dica é aberta por `showPopover()`, sem âncora implícita.
    const nome = `--${id}`;
    b.style.setProperty("anchor-name", nome);
    d.style.setProperty("position-anchor", nome);
    function aoAlternar(evento: Event) {
      const aberto = (evento as ToggleEvent).newState === "open";
      setAberta(aberto);
      if (!aberto) peloMouse.current = false;
    }
    d.addEventListener("toggle", aoAlternar);
    return () => {
      d.removeEventListener("toggle", aoAlternar);
      clearTimeout(fechar.current);
    };
  }, [id]);

  function abrir(mouse: boolean) {
    clearTimeout(fechar.current);
    const d = dica.current;
    if (!d) return;
    if (d.matches(":popover-open")) {
      if (!mouse) peloMouse.current = false;
      return;
    }
    peloMouse.current = mouse;
    d.showPopover();
  }

  function fecharDepois() {
    if (!peloMouse.current) return;
    clearTimeout(fechar.current);
    fechar.current = setTimeout(() => {
      if (dica.current?.matches(":popover-open")) dica.current.hidePopover();
    }, FECHAR_MS);
  }

  return (
    <>
      <button
        ref={botao}
        type="button"
        aria-expanded={aberta}
        popoverTarget={id}
        popoverTargetAction="show"
        className="botao-dica"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") abrir(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") fecharDepois();
        }}
        onClick={() => {
          // O `popovertarget` já abriu (ou manteve aberta): o clique fixa a dica.
          clearTimeout(fechar.current);
          peloMouse.current = false;
        }}
        onFocus={(e) => {
          // Foco pelo teclado abre; o foco que vem de um clique é tratado no clique.
          if (e.currentTarget.matches(":focus-visible")) abrir(false);
        }}
        onBlur={(e) => {
          if (dica.current?.contains(e.relatedTarget as Node | null)) return;
          if (dica.current?.matches(":popover-open"))
            dica.current.hidePopover();
        }}
      >
        <IconeAjuda className="size-4" />
        {/* Nome pelo conteúdo, não por `aria-label`: assim o botão não passa por rótulo
            do campo (o `aria-label` é tratado como rótulo, inclusive em testes). */}
        <span className="sr-only">Ajuda: {assunto}</span>
      </button>
      <div
        ref={dica}
        id={id}
        popover="auto"
        role="tooltip"
        className="dica"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") clearTimeout(fechar.current);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") fecharDepois();
        }}
      >
        {children}
      </div>
    </>
  );
}
