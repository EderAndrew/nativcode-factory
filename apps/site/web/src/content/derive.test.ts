import { describe, expect, it } from "vitest";

import {
  linkDeAcesso,
  linkDeContato,
  produtosDisponiveis,
  secaoProdutos,
} from "./derive";
import { produtos, type Produto } from "./produtos";
import { site } from "./site";

// Registros de teste (data-model.md, "Funções derivadas"). Nunca publicados: só aqui.
function produtoDeTeste(id: string, situacao: Produto["situacao"]): Produto {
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

// US2 (T030): o registro real com o Precifica marcado como disponível, mais produtos
// fictícios nas situações que nunca aparecem. Só nos testes; nada disso é publicado.
describe("registro de teste com o Precifica disponível", () => {
  const precifica = produtos.find((p) => p.id === "precifica");
  if (!precifica) throw new Error("Precifica ausente do registro");
  const registro: readonly Produto[] = [
    { ...precifica, situacao: "disponivel" },
    produtoDeTeste("fora-do-ar", "indisponivel"),
    produtoDeTeste("encerrado", "descontinuado"),
  ];

  it("secaoProdutos devolve lista com só o Precifica", () => {
    const secao = secaoProdutos(registro);
    expect(secao.estado).toBe("lista");
    expect(secao.estado === "lista" && secao.produtos.map((p) => p.id)).toEqual(
      ["precifica"],
    );
  });

  it("indisponivel e descontinuado nunca aparecem", () => {
    const ids = produtosDisponiveis(registro).map((p) => p.id);
    expect(ids).not.toContain("fora-do-ar");
    expect(ids).not.toContain("encerrado");
    expect(
      secaoProdutos([
        produtoDeTeste("fora-do-ar", "indisponivel"),
        produtoDeTeste("encerrado", "descontinuado"),
      ]),
    ).toEqual({ estado: "vazia" });
  });
});

// US3 (T034): link de acesso a um produto disponível (FR-009; research.md §12).
describe("linkDeAcesso", () => {
  const precifica = produtos.find((p) => p.id === "precifica");
  if (!precifica) throw new Error("Precifica ausente do registro");
  const disponivel: Produto = { ...precifica, situacao: "disponivel" };

  it("leva ao endereço registrado", () => {
    expect(linkDeAcesso(disponivel).href).toBe(
      "https://precifica.nativcode.com.br",
    );
  });

  it("texto visível primeiro e nome acessível que indica outro site", () => {
    const link = linkDeAcesso(disponivel);
    expect(link.texto).toBe("Acessar Precifica");
    expect(link.nomeAcessivel).toBe("Acessar Precifica, site externo");
    expect(link.nomeAcessivel.startsWith(link.texto)).toBe(true);
  });

  it("abre na mesma aba: sem target", () => {
    expect(linkDeAcesso(disponivel)).not.toHaveProperty("target");
  });

  it("usa o nome e o endereço de cada produto", () => {
    const outro = produtoDeTeste("outro", "disponivel");
    expect(linkDeAcesso(outro)).toEqual({
      href: "https://outro.exemplo.test",
      texto: "Acessar Produto outro",
      nomeAcessivel: "Acessar Produto outro, site externo",
    });
  });
});

// US6 (T044): canal de contato (FR-016; data-model.md, `Site.contato`; contracts/ui.md,
// "Contato"). O endereço de teste usa o domínio reservado `.test`: nunca é publicado.
describe("linkDeContato", () => {
  it("com e-mail: link mailto, texto visível e o endereço em texto", () => {
    expect(linkDeContato({ email: "contato@exemplo.test" })).toEqual({
      href: "mailto:contato@exemplo.test",
      texto: "Enviar e-mail",
      endereco: "contato@exemplo.test",
    });
  });

  it("ignora espaços em volta do endereço", () => {
    expect(linkDeContato({ email: "  contato@exemplo.test " })?.href).toBe(
      "mailto:contato@exemplo.test",
    );
  });

  it("sem e-mail (null ou vazio): nada, nem link nem endereço", () => {
    expect(linkDeContato({ email: null })).toBeNull();
    expect(linkDeContato({ email: "" })).toBeNull();
    expect(linkDeContato({ email: "   " })).toBeNull();
  });

  it("com o conteúdo real (e-mail ainda não informado), não há contato", () => {
    expect(site.contato.email).toBeNull();
    expect(linkDeContato(site.contato)).toBeNull();
  });
});
