"use client";

import { useSyncExternalStore } from "react";

import { IconeLua, IconeSol } from "./icones";
import { CHAVE_TEMA } from "./theme-script";

type Tema = "light" | "dark";

const ehTema = (valor: unknown): valor is Tema =>
  valor === "light" || valor === "dark";

const MIDIA_ESCURA = "(prefers-color-scheme: dark)";

/** Aplica a escolha no `<html>` (`null` = segue o sistema), como o script inline. */
function aplicar(escolha: Tema | null) {
  const raiz = document.documentElement;
  if (escolha === null) delete raiz.dataset.colorScheme;
  else raiz.dataset.colorScheme = escolha;
}

const sistema = (): Tema =>
  window.matchMedia(MIDIA_ESCURA).matches ? "dark" : "light";

/** Tema na tela agora: a escolha no `<html>` ou, sem ela, o do sistema. */
function exibido(): Tema {
  const atual = document.documentElement.dataset.colorScheme;
  return ehTema(atual) ? atual : sistema();
}

/**
 * O tema exibido muda pelo clique, pela outra aba (`storage`) ou pelo sistema. O
 * `MutationObserver` no atributo cobre as três origens sem estado duplicado.
 */
function assinar(avisar: () => void) {
  const midia = window.matchMedia(MIDIA_ESCURA);
  const observador = new MutationObserver(avisar);
  observador.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-color-scheme"],
  });
  // Escolha feita em outra aba (`key` nulo: armazenamento todo limpo).
  function sincronizar(evento: StorageEvent) {
    if (evento.key !== CHAVE_TEMA && evento.key !== null) return;
    aplicar(ehTema(evento.newValue) ? evento.newValue : null);
  }
  midia.addEventListener("change", avisar);
  window.addEventListener("storage", sincronizar);
  return () => {
    observador.disconnect();
    midia.removeEventListener("change", avisar);
    window.removeEventListener("storage", sincronizar);
  };
}

/**
 * Botão "Tema escuro" de dois estados (FR-022; research §13; guia `dark-mode-toggle`):
 * `aria-pressed` verdadeiro quando o escuro está na tela; o clique vai para o oposto do
 * tema exibido. Se o alvo é o do sistema, a chave sai e a página volta a segui-lo; a
 * comparação com o sistema só acontece no clique, nunca depois. Os dois ícones
 * ficam à vista e o realce do tema exibido vem do CSS (globals.css, `.alternar-tema`),
 * certo desde a primeira pintura; `aria-pressed` só
 * existe depois da hidratação, quando o clique passa a funcionar.
 */
export function ThemeToggle() {
  const escuro = useSyncExternalStore(
    assinar,
    () => exibido() === "dark",
    () => undefined,
  );

  function alternar() {
    const alvo: Tema = exibido() === "dark" ? "light" : "dark";
    const escolha = alvo === sistema() ? null : alvo;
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
