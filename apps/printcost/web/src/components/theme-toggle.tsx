"use client";

import { useSyncExternalStore } from "react";

import { IconeLua, IconeSol } from "./icones";
import { CHAVE_TEMA } from "./theme-script";

type Tema = "light" | "dark";

/**
 * Aplica a escolha no `<html>`, como o script inline: `dark` põe o atributo; `null` (o
 * claro, padrão) o remove.
 */
function aplicar(escolha: "dark" | null) {
  const raiz = document.documentElement;
  if (escolha === null) delete raiz.dataset.colorScheme;
  else raiz.dataset.colorScheme = escolha;
}

/** Tema na tela agora: escuro só com o atributo; sem ele, o claro (padrão). */
function exibido(): Tema {
  return document.documentElement.dataset.colorScheme === "dark"
    ? "dark"
    : "light";
}

/**
 * O tema exibido muda pelo clique ou pela outra aba (`storage`). O `MutationObserver` no
 * atributo cobre as duas origens sem estado duplicado. A preferência do sistema não é
 * lida (Clarifications 2026-12-09).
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
    aplicar(evento.newValue === "dark" ? "dark" : null);
  }
  window.addEventListener("storage", sincronizar);
  return () => {
    observador.disconnect();
    window.removeEventListener("storage", sincronizar);
  };
}

/**
 * Botão "Tema escuro" de dois estados (FR-022; research §13; guia `dark-mode-toggle`):
 * `aria-pressed` verdadeiro quando o escuro está na tela. O claro é o padrão: escolher o
 * escuro grava `dark`; voltar ao claro apaga a chave. Os dois ícones ficam à vista e o
 * realce do tema exibido vem do CSS (globals.css, `.alternar-tema`), certo desde a
 * primeira pintura; `aria-pressed` só existe depois da hidratação, quando o clique passa
 * a funcionar.
 */
export function ThemeToggle() {
  const escuro = useSyncExternalStore(
    assinar,
    () => exibido() === "dark",
    () => undefined,
  );

  function alternar() {
    const escolha = exibido() === "dark" ? null : "dark";
    try {
      if (escolha === null) localStorage.removeItem(CHAVE_TEMA);
      else localStorage.setItem(CHAVE_TEMA, escolha);
    } catch {
      // Armazenamento bloqueado: a troca vale só nesta visita.
    }
    aplicar(escolha);
  }

  return (
    <button
      type="button"
      aria-pressed={escuro}
      onClick={alternar}
      className="alternar-tema inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-lg border border-divisoria bg-cartao p-1 text-texto-suave hover:text-texto"
    >
      {/* Os dois ícones sempre à vista; o do tema na tela fica realçado (globals.css). */}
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
