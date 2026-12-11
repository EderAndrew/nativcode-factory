// Tema (FR-006; research §13; data-model.md). O claro é o padrão e a preferência do
// sistema não é lida: só a escolha do escuro é gravada; voltar ao claro remove a chave.

/** Chave da escolha no `localStorage`; o único valor gravado é `dark`. */
export const CHAVE_TEMA = "lucromarket-tema";

export type Tema = "claro" | "escuro";

/** Aplica a escolha no `<html>`, como o script inline: escuro põe o atributo; claro o tira. */
export function aplicarTema(tema: Tema): void {
  const raiz = document.documentElement;
  if (tema === "claro") delete raiz.dataset.colorScheme;
  else raiz.dataset.colorScheme = "dark";
}

/** Tema na tela agora: escuro só com o atributo; sem ele, o claro. */
export function temaExibido(): Tema {
  return document.documentElement.dataset.colorScheme === "dark"
    ? "escuro"
    : "claro";
}

/** Grava a escolha; com o armazenamento bloqueado, a troca vale só nesta visita. */
export function guardarTema(tema: Tema): void {
  try {
    if (tema === "claro") localStorage.removeItem(CHAVE_TEMA);
    else localStorage.setItem(CHAVE_TEMA, "dark");
  } catch {
    // Armazenamento bloqueado: nada a fazer.
  }
}
