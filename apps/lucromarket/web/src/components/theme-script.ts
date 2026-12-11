import { CHAVE_TEMA } from "../lib/tema";

/**
 * Script inline no `<head>` (research §13; guia `dark-mode-toggle`): aplica a escolha
 * salva do escuro no atributo `data-color-scheme` do `<html>` antes da primeira pintura,
 * sem piscar o claro. Só existe para isso: qualquer outro valor, ou falha ao ler o
 * armazenamento, deixa a página no claro. O `csp-estatica` põe o hash dele na CSP.
 */
export const SCRIPT_TEMA = `try{if(localStorage.getItem(${JSON.stringify(CHAVE_TEMA)})==="dark")document.documentElement.dataset.colorScheme="dark"}catch(e){}`;
