import { createHash } from "node:crypto";

import { CHAVE_TEMA } from "../lib/tema";

/**
 * Script inline no `<head>` (research.md §5; guia `dark-mode-toggle`): aplica a escolha
 * salva antes da primeira pintura, no atributo `data-color-scheme` do `<html>` que o CSS
 * lê. Só existe para isso; falha ao ler o armazenamento é ignorada e a página segue o
 * sistema.
 */
export const SCRIPT_TEMA = `try{var t=localStorage.getItem(${JSON.stringify(CHAVE_TEMA)});if(t==="light"||t==="dark")document.documentElement.dataset.colorScheme=t}catch(e){}`;

/** Hash para `script-src 'sha256-…'` da CSP de produção (NFR-017; validation.md, T043). */
export function hashScriptTema(): string {
  return `sha256-${createHash("sha256").update(SCRIPT_TEMA, "utf8").digest("base64")}`;
}
