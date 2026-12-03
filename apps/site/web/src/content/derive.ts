/** Funções puras que derivam o que cada parte da página mostra (data-model.md). */

import type { Produto } from "./produtos";

/** Só os produtos `disponivel`, na ordem do registro (FR-006). */
export function produtosDisponiveis(
  registro: readonly Produto[],
): readonly Produto[] {
  return registro.filter((produto) => produto.situacao === "disponivel");
}

export type SecaoProdutos =
  { estado: "lista"; produtos: readonly Produto[] } | { estado: "vazia" };

/** Estado da seção de produtos: lista dos disponíveis ou vazia (FR-007). */
export function secaoProdutos(registro: readonly Produto[]): SecaoProdutos {
  const disponiveis = produtosDisponiveis(registro);
  return disponiveis.length > 0
    ? { estado: "lista", produtos: disponiveis }
    : { estado: "vazia" };
}

export type LinkDeAcesso = {
  /** Endereço registrado do produto (HTTPS). */
  href: Produto["url"];
  /** Texto visível: "Acessar {nome}". */
  texto: string;
  /** Nome acessível: o texto visível primeiro, depois ", site externo". */
  nomeAcessivel: string;
};

/**
 * Link de acesso a um produto (FR-009; research.md §12). Mesma aba, sem `target`: o
 * botão Voltar traz o visitante de volta e não há `window.opener` a proteger (NFR-015).
 * O nome acessível começa pelo texto visível (WCAG 2.5.3).
 */
export function linkDeAcesso(produto: Produto): LinkDeAcesso {
  const texto = `Acessar ${produto.nome}`;
  return {
    href: produto.url,
    texto,
    nomeAcessivel: `${texto}, site externo`,
  };
}
