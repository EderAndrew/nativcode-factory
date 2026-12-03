/**
 * Preferência de tema guardada no navegador (data-model.md, "Preferência de tema";
 * research.md §5; guia `dark-mode-toggle`). É a única informação guardada pela página.
 */
export type Tema = "light" | "dark";

/** Chave em `localStorage`; ausente = segue o sistema. */
export const CHAVE_TEMA = "color-scheme";

export function ehTema(valor: unknown): valor is Tema {
  return valor === "light" || valor === "dark";
}

/**
 * Controle de dois estados: vai para o oposto do tema exibido (a escolha atual ou, sem
 * ela, o sistema). Se o alvo coincide com o sistema, devolve `null`: a chave é removida e
 * a página volta a seguir o sistema. Senão, devolve o alvo, que é gravado. A divergência
 * só é avaliada aqui, na troca, nunca depois.
 */
export function proximaEscolha(
  escolhaAtual: string | undefined,
  sistema: Tema,
): Tema | null {
  const exibido = ehTema(escolhaAtual) ? escolhaAtual : sistema;
  const alvo: Tema = exibido === "dark" ? "light" : "dark";
  return alvo === sistema ? null : alvo;
}
