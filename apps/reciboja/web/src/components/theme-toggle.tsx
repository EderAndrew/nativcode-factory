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
 * Botão de tema de dois estados (contracts/ui.md, "Ações e estados"; research §12; guia
 * `dark-mode-toggle`). Vai para o oposto do tema exibido; se o alvo é o do sistema, a
 * chave sai e a página volta a segui-lo. Os dois nomes ficam no HTML e o CSS mostra o
 * do tema exibido, sem depender da hidratação.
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
      // Armazenamento bloqueado: a troca vale só nesta visita (FR-073).
    }
    aplicar(escolha);
  }

  return (
    <button
      type="button"
      onClick={alternar}
      className="alternar-tema inline-flex size-12 items-center justify-center rounded-lg border border-borda bg-cartao text-texto hover:bg-destaque"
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
