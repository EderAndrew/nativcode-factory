/**
 * Chave da preferência de tema (data-model.md, "PreferenciaTema"): `light` ou `dark`;
 * ausente = segue o sistema. Qualquer outro valor é ignorado.
 */
export const CHAVE_TEMA = "printcost-tema";

/**
 * Script inline no `<head>` (research §13; guia `dark-mode-toggle`): aplica a escolha
 * salva no atributo `data-color-scheme` do `<html>` antes da primeira pintura, sem piscar
 * o tema do sistema. Só existe para isso; valor desconhecido ou falha ao ler o
 * armazenamento são ignorados e a página segue o sistema. O `csp-estatica` põe o hash
 * dele na CSP do build.
 */
export const SCRIPT_TEMA = `try{var t=localStorage.getItem(${JSON.stringify(CHAVE_TEMA)});if(t==="light"||t==="dark")document.documentElement.dataset.colorScheme=t}catch(e){}`;
