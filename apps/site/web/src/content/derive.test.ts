import { describe, expect, it } from "vitest";

import { produtosDisponiveis, secaoProdutos } from "./derive";
import { produtos, type Produto } from "./produtos";

// Registros de teste (data-model.md, "Funções derivadas"). Nunca publicados: só aqui.
function produtoDeTeste(
  id: string,
  situacao: Produto["situacao"],
): Produto {
  return {
    id,
    nome: `Produto ${id}`,
    categoria: "Categoria de teste",
    descricao: "Descrição de teste.",
    beneficio: "Benefício de teste.",
    gratuito: true,
    url: `https://${id}.exemplo.test`,
    situacao,
    identidade: { cor: "#123456", icone: "etiqueta-preco" },
  };
}

describe("produtosDisponiveis", () => {
  it("mantém só os produtos com situação disponivel, na ordem do registro", () => {
    const registro = [
      produtoDeTeste("a", "disponivel"),
      produtoDeTeste("b", "nao-publicado"),
      produtoDeTeste("c", "disponivel"),
      produtoDeTeste("d", "indisponivel"),
      produtoDeTeste("e", "descontinuado"),
    ];

    expect(produtosDisponiveis(registro).map((p) => p.id)).toEqual(["a", "c"]);
  });

  it("devolve lista vazia quando nenhum está disponível", () => {
    expect(produtosDisponiveis([produtoDeTeste("a", "nao-publicado")])).toEqual(
      [],
    );
    expect(produtosDisponiveis([])).toEqual([]);
  });
});

describe("secaoProdutos", () => {
  it("devolve o estado lista com os disponíveis", () => {
    const registro = [
      produtoDeTeste("a", "indisponivel"),
      produtoDeTeste("b", "disponivel"),
    ];

    expect(secaoProdutos(registro)).toEqual({
      estado: "lista",
      produtos: [registro[1]],
    });
  });

  it("devolve o estado vazia quando não há disponíveis", () => {
    expect(secaoProdutos([produtoDeTeste("a", "descontinuado")])).toEqual({
      estado: "vazia",
    });
    expect(secaoProdutos([])).toEqual({ estado: "vazia" });
  });

  it("com o registro real (Precifica nao-publicado), a seção fica vazia", () => {
    const precifica = produtos.find((p) => p.id === "precifica");
    expect(precifica?.situacao).toBe("nao-publicado");
    expect(secaoProdutos(produtos)).toEqual({ estado: "vazia" });
  });
});
