/**
 * Chave da preferência de tema (data-model.md, "PreferenciaTema"): só `dark` é
 * gravado; ausente = claro, o padrão (Clarifications 2026-12-09). `light`, de versões
 * anteriores, também é aceito. Qualquer outro valor é ignorado.
 */
export const CHAVE_TEMA = "printcost-tema";

/**
 * Script inline no `<head>` (research §13; guia `dark-mode-toggle`): aplica a escolha
 * salva no atributo `data-color-scheme` do `<html>` antes da primeira pintura, sem piscar
 * o claro. Só existe para isso; valor desconhecido ou falha ao ler o armazenamento são
 * ignorados e a página fica no claro. O `csp-estatica` põe o hash
 * dele na CSP do build.
 */
export const SCRIPT_TEMA = `try{var t=localStorage.getItem(${JSON.stringify(CHAVE_TEMA)});if(t==="light"||t==="dark")document.documentElement.dataset.colorScheme=t}catch(e){}`;
