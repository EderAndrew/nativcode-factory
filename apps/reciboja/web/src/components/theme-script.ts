/** Chave da preferência de tema (data-model.md, "Preferência de tema"): `light` ou
 * `dark`; ausente = segue o sistema. Único dado guardado no navegador (NFR-017). */
export const CHAVE_TEMA = "reciboja-tema";

/**
 * Script inline no `<head>` (research §12; guia `dark-mode-toggle`): aplica a escolha
 * salva no atributo `data-color-scheme` do `<html>` antes da primeira pintura, sem piscar
 * o tema do sistema. Só existe para isso; falha ao ler o armazenamento é ignorada e a
 * página segue o sistema (FR-073). O `csp-estatica` põe o hash dele na CSP do build.
 */
export const SCRIPT_TEMA = `try{var t=localStorage.getItem(${JSON.stringify(CHAVE_TEMA)});if(t==="light"||t==="dark")document.documentElement.dataset.colorScheme=t}catch(e){}`;
