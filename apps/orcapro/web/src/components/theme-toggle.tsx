"use client";

import { useEffect } from "react";

import { IconeLua, IconeSol } from "./icones";
import { CHAVE_TEMA } from "./theme-script";

type Tema = "light" | "dark";

const ehTema = (valor: unknown): valor is Tema =>
  valor === "light" || valor === "dark";

/** Aplica a escolha no `<html>` (`null` = segue o sistema), como o script inline. */
function aplicar(escolha: Tema | null) {
  const raiz = document.documentElement;
  if (escolha === null) delete raiz.dataset.colorScheme;
  else raiz.dataset.colorScheme = escolha;
}

/**
 * Alternador de tema de dois estados (US11; FR-056; research §18; guia
 * `dark-mode-toggle`): vai para o oposto do tema exibido. Se o alvo é o do sistema, a
 * chave sai e a página volta a segui-lo; a comparação com o sistema só acontece no
 * clique, nunca depois. Os dois nomes ficam no HTML e o CSS mostra o do tema exibido,
 * sem depender da hidratação (globals.css, `.alternar-tema`).
 */
export function ThemeToggle() {
  // Escolha feita em outra aba (`key` nulo: armazenamento todo limpo).
  useEffect(() => {
    function sincronizar(evento: StorageEvent) {
      if (evento.key !== CHAVE_TEMA && evento.key !== null) return;
      aplicar(ehTema(evento.newValue) ? evento.newValue : null);
    }
    window.addEventListener("storage", sincronizar);
    return () => window.removeEventListener("storage", sincronizar);
  }, []);

  function alternar() {
    const sistema: Tema = window.matchMedia("(prefers-color-scheme: dark)")
      .matches
      ? "dark"
      : "light";
    const atual = document.documentElement.dataset.colorScheme;
    const exibido = ehTema(atual) ? atual : sistema;
    const alvo: Tema = exibido === "dark" ? "light" : "dark";
    const escolha = alvo === sistema ? null : alvo;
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
      onClick={alternar}
      className="alternar-tema inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-borda bg-cartao text-texto hover:bg-destaque"
    >
      <span className="tema-claro inline-flex">
        <IconeSol className="size-5" />
        <span className="sr-only">Usar tema escuro</span>
      </span>
      <span className="tema-escuro inline-flex">
        <IconeLua className="size-5" />
        <span className="sr-only">Usar tema claro</span>
      </span>
    </button>
  );
}
