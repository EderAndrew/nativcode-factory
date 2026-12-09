// Cópia para a área de transferência (research §10; guia modern-web-guidance
// `copy-button`). Só a Async Clipboard API: a página é sempre servida em HTTPS, então
// não há `execCommand`. Sem a API (contexto não seguro) ou com a permissão negada, a
// promessa resolve `false` e a interface mostra o texto para cópia manual.

/** `true` se o texto foi copiado. */
export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

/**
 * VoiceOver ignora uma mensagem igual à anterior na mesma região, mesmo que ela tenha
 * sido esvaziada no meio: a repetição recebe um espaço sem quebra, que não é lido.
 */
export function diferenciarRepeticao(
  mensagem: string,
  anterior: string,
): string {
  return mensagem === anterior ? `${mensagem}\u00a0` : mensagem;
}
