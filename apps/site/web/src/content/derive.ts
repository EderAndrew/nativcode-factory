/** Funções puras que derivam o que cada parte da página mostra (data-model.md). */

import type { Produto } from "./produtos";

/** Só os produtos `disponivel`, na ordem do registro (FR-006). */
export function produtosDisponiveis(
  registro: readonly Produto[],
): readonly Produto[] {
  return registro.filter((produto) => produto.situacao === "disponivel");
}

export type SecaoProdutos =
  | { estado: "lista"; produtos: readonly Produto[] }
  | { estado: "vazia" };

/** Estado da seção de produtos: lista dos disponíveis ou vazia (FR-007). */
export function secaoProdutos(registro: readonly Produto[]): SecaoProdutos {
  const disponiveis = produtosDisponiveis(registro);
  return disponiveis.length > 0
    ? { estado: "lista", produtos: disponiveis }
    : { estado: "vazia" };
}
