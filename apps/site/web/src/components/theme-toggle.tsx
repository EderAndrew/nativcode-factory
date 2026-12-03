"use client";

import { useEffect } from "react";

import { CHAVE_TEMA, ehTema, proximaEscolha, type Tema } from "../lib/tema";
import { LuaIcon, SolIcon } from "./icons";

/** Aplica a escolha no `<html>` (`null` = segue o sistema), como o script inline. */
function aplicar(escolha: Tema | null) {
  const raiz = document.documentElement;
  if (escolha === null) delete raiz.dataset.colorScheme;
  else raiz.dataset.colorScheme = escolha;
}

/**
 * Botão de tema de dois estados (research.md §5; guia `dark-mode-toggle`). Os dois nomes
 * ficam no HTML e o CSS mostra o do tema exibido, sem depender de JavaScript
 * (contracts/ui.md, "Cabeçalho").
 */
export function ThemeToggle() {
  // Escolha feita em outra aba.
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
    const escolha = proximaEscolha(
      document.documentElement.dataset.colorScheme,
      sistema,
    );
    try {
      if (escolha === null) localStorage.removeItem(CHAVE_TEMA);
      else localStorage.setItem(CHAVE_TEMA, escolha);
    } catch {
      // Armazenamento bloqueado: a troca vale só nesta visita (US5, cenário 4).
    }
    aplicar(escolha);
  }

  return (
    <button
      type="button"
      onClick={alternar}
      className="theme-toggle inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-line bg-surface text-ink hover:bg-subtle"
    >
      <span className="tema-claro">
        <SolIcon />
        <span className="visually-hidden">
          Usar tema escuro (tema atual: claro)
        </span>
      </span>
      <span className="tema-escuro">
        <LuaIcon />
        <span className="visually-hidden">
          Usar tema claro (tema atual: escuro)
        </span>
      </span>
    </button>
  );
}
