// Aviso nativo ao sair com alterações não salvas (FR-062; research §9; data-model.md
// Referencia). O ouvinte `beforeunload` só existe enquanto há alterações: registrá-lo o
// tempo todo tiraria a página do back/forward cache. `preventDefault()` sem texto
// próprio: o navegador mostra a mensagem dele (Safari no iOS e alguns navegadores
// móveis não mostram nenhuma; NFR-014).

function avisar(evento: BeforeUnloadEvent): void {
  evento.preventDefault();
}

/** Liga o aviso de saída; devolve a função que o desliga. */
export function avisarAoSair(): () => void {
  window.addEventListener("beforeunload", avisar);
  return () => window.removeEventListener("beforeunload", avisar);
}
