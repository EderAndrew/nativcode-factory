"use client";

import { useSyncExternalStore } from "react";

import { aplicarTema, CHAVE_TEMA, guardarTema, temaExibido } from "../lib/tema";
import { IconeLua, IconeSol } from "./icones";

/**
 * O tema exibido muda pelo clique ou por outra aba (`storage`). O `MutationObserver` no
 * atributo cobre as duas origens sem estado duplicado.
 */
function assinar(avisar: () => void) {
  const observador = new MutationObserver(avisar);
  observador.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-color-scheme"],
  });
  // Escolha feita em outra aba (`key` nulo: armazenamento todo limpo).
  function sincronizar(evento: StorageEvent) {
    if (evento.key !== CHAVE_TEMA && evento.key !== null) return;
    aplicarTema(evento.newValue === "dark" ? "escuro" : "claro");
  }
  window.addEventListener("storage", sincronizar);
  return () => {
    observador.disconnect();
    window.removeEventListener("storage", sincronizar);
  };
}

/**
 * Botão "Tema escuro" de dois estados (FR-006; research §13; guia `dark-mode-toggle`):
 * `aria-pressed` verdadeiro quando o escuro está na tela. Os dois ícones ficam à vista e o
 * realce do tema exibido vem do CSS (globals.css, `.alternar-tema`), certo desde a
 * primeira pintura; `aria-pressed` só existe depois da hidratação, quando o clique passa
 * a funcionar.
 */
export function ThemeToggle() {
  const escuro = useSyncExternalStore(
    assinar,
    () => temaExibido() === "escuro",
    () => undefined,
  );

  function alternar() {
    const tema = temaExibido() === "escuro" ? "claro" : "escuro";
    guardarTema(tema);
    aplicarTema(tema);
  }

  return (
    <button
      type="button"
      aria-pressed={escuro}
      onClick={alternar}
      className="alternar-tema inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-campo border border-divisoria bg-cartao p-1 text-texto-suave hover:text-texto"
    >
      <span className="tema-claro grid size-9 place-items-center rounded-md">
        <IconeSol className="size-[1.125rem]" />
      </span>
      <span className="tema-escuro grid size-9 place-items-center rounded-md">
        <IconeLua className="size-[1.125rem]" />
      </span>
      <span className="sr-only">Tema escuro</span>
    </button>
  );
}
