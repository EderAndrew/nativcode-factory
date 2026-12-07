import { objetoCanonico } from "./arquivo";
import type { EstadoFormulario } from "./tipos";

// Alterações não salvas (data-model.md Referencia; research §9; FR-060, FR-061). A
// referência é a serialização canônica do orçamento no estado inicial, no último
// salvamento ou na última abertura; baixar o PDF e imprimir não a mudam.

/** Impressão digital curta do logotipo: tamanho + 64 primeiros + 64 últimos caracteres. */
export function impressaoLogotipo(dataUrl: string): string {
  return `${dataUrl.length}:${dataUrl.slice(0, 64)}:${dataUrl.slice(-64)}`;
}

/**
 * Serialização canônica para comparar estados: igual à do arquivo, com campos inválidos
 * como o texto bruto marcado e o logotipo como impressão digital (comparação barata).
 */
export function impressaoDigital(estado: EstadoFormulario): string {
  const { objeto } = objetoCanonico(estado, true, (l) =>
    impressaoLogotipo(l.dataUrl),
  );
  return JSON.stringify(objeto);
}

/** Há alterações desde a referência? */
export function alterado(
  estado: EstadoFormulario,
  referencia: string,
): boolean {
  return impressaoDigital(estado) !== referencia;
}
