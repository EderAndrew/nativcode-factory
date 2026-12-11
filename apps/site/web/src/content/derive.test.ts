import { describe, expect, it } from "vitest";

import {
  dadosEstruturados,
  linkDeAcesso,
  produtosDisponiveis,
  secaoProdutos,
  serializarJsonLd,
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
    categoriaAplicacao: "UtilitiesApplication",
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

  it("com o registro real (Precifica, spec 005 FR-027; ReciboJá, spec 006 FR-094; OrçaPro, spec 007 FR-069; PrintCost, spec 008 FR-028; LucroMarket, spec 009 FR-058), lista os cinco na ordem", () => {
    const precifica = produtos.find((p) => p.id === "precifica");
    expect(precifica?.situacao).toBe("disponivel");
    expect(precifica?.url).toBe("https://precifica.nativcode.com.br");
    const secao = secaoProdutos(produtos);
    expect(secao.estado === "lista" && secao.produtos.map((p) => p.id)).toEqual(
      ["precifica", "reciboja", "orcapro", "printcost", "lucromarket"],
    );
  });

  it("o ReciboJá no registro real tem os dados de FR-094 (spec 006)", () => {
    const reciboja = produtos.find((p) => p.id === "reciboja");
    expect(reciboja).toEqual({
      id: "reciboja",
      nome: "ReciboJá",
      categoria: "Documentos e produtividade",
      descricao:
        "Crie recibos profissionais em PDF gratuitamente, sem cadastro e em poucos segundos.",
      beneficio:
        "Valor por extenso escrito para você, pronto para baixar ou imprimir.",
      gratuito: true,
      categoriaAplicacao: "BusinessApplication",
      url: "https://reciboja.nativcode.com.br",
      situacao: "disponivel",
      identidade: { cor: "#4f46e5", icone: "recibo" },
    });
    expect(reciboja && linkDeAcesso(reciboja).texto).toBe("Acessar ReciboJá");
  });

  it("o OrçaPro no registro real tem os dados de FR-069 (spec 007)", () => {
    const orcapro = produtos.find((p) => p.id === "orcapro");
    expect(orcapro).toEqual({
      id: "orcapro",
      nome: "OrçaPro",
      categoria: "Documentos e produtividade",
      descricao:
        "Crie orçamentos profissionais em PDF gratuitamente, sem cadastro, e salve para editar depois.",
      beneficio: "Contas certas e documento pronto para enviar ao cliente.",
      gratuito: true,
      categoriaAplicacao: "BusinessApplication",
      url: "https://orcapro.nativcode.com.br",
      situacao: "disponivel",
      identidade: { cor: "#c2410c", icone: "orcamento" },
    });
    expect(orcapro && linkDeAcesso(orcapro).texto).toBe("Acessar OrçaPro");
  });

  it("o PrintCost no registro real tem os dados de FR-028 (spec 008)", () => {
    const printcost = produtos.find((p) => p.id === "printcost");
    expect(printcost).toEqual({
      id: "printcost",
      nome: "PrintCost",
      categoria: "Impressão 3D",
      descricao:
        "Calcule o custo de uma peça impressa em 3D e descubra por quanto vender, de graça e sem cadastro.",
      beneficio:
        "Material, energia, desgaste e taxas na conta, com o lucro à vista.",
      gratuito: true,
      categoriaAplicacao: "BusinessApplication",
      url: "https://printcost.nativcode.com.br",
      situacao: "disponivel",
      identidade: { cor: "#0f766e", icone: "impressora-3d" },
    });
    expect(printcost && linkDeAcesso(printcost).texto).toBe(
      "Acessar PrintCost",
    );
  });

  it("o LucroMarket no registro real tem os dados de FR-058 (spec 009, research §23)", () => {
    const lucromarket = produtos.find((p) => p.id === "lucromarket");
    expect(lucromarket).toEqual({
      id: "lucromarket",
      nome: "LucroMarket",
      categoria: "Marketplace",
      descricao:
        "Descubra quanto sobra de cada venda em marketplace, depois de comissões, frete e impostos, de graça e sem cadastro.",
      beneficio:
        "Lucro, margem e preço de equilíbrio na hora, e o preço certo para a margem que você quer.",
      gratuito: true,
      categoriaAplicacao: "BusinessApplication",
      url: "https://lucromarket.nativcode.com.br",
      situacao: "disponivel",
      identidade: { cor: "#2f7a57", icone: "grafico-alta" },
    });
    expect(lucromarket && linkDeAcesso(lucromarket).texto).toBe(
      "Acessar LucroMarket",
    );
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

// US7 (T048): registro de teste com dois produtos (SC-008). O fictício tem identidade
// própria e nunca é publicado: existe só aqui e em `render.test.tsx`.
describe("registro de teste com dois produtos (US7)", () => {
  const precificaReal = produtos.find((p) => p.id === "precifica");
  if (!precificaReal) throw new Error("Precifica ausente do registro");
  const precifica: Produto = { ...precificaReal, situacao: "disponivel" };
  const ficticio: Produto = {
    ...produtoDeTeste("ficticio", "disponivel"),
    nome: "Fictício",
    gratuito: false,
    identidade: { cor: "#7c2d12", icone: "etiqueta-preco" },
  };
  const registro = [precifica, ficticio];
  const ficticioIndisponivel: readonly Produto[] = [
    precifica,
    { ...ficticio, situacao: "indisponivel" },
  ];

  it("ambos na seção e no rodapé, na ordem do registro", () => {
    const secao = secaoProdutos(registro);
    expect(secao.estado === "lista" && secao.produtos.map((p) => p.id)).toEqual(
      ["precifica", "ficticio"],
    );
    expect(produtosDisponiveis(registro).map((p) => p.id)).toEqual([
      "precifica",
      "ficticio",
    ]);
  });

  it("indisponivel: some da seção, do rodapé e dos dados estruturados", () => {
    expect(produtosDisponiveis(ficticioIndisponivel).map((p) => p.id)).toEqual([
      "precifica",
    ]);
    const nomes = (
      dadosEstruturados(site, ficticioIndisponivel).makesOffer ?? []
    ).map((o) => o.itemOffered.name);
    expect(nomes).toEqual(["Precifica"]);
  });

  it("dadosEstruturados segue contracts/seo.md, com price só quando gratuito", () => {
    expect(dadosEstruturados(site, registro)).toEqual({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "NativCode",
      url: "https://nativcode.com.br/",
      slogan: "Problemas reais. Soluções simples.",
      makesOffer: [
        {
          "@type": "Offer",
          price: "0",
          priceCurrency: "BRL",
          itemOffered: {
            "@type": "WebApplication",
            name: "Precifica",
            url: "https://precifica.nativcode.com.br",
            applicationCategory: "BusinessApplication",
            description: precifica.descricao,
          },
        },
        {
          "@type": "Offer",
          itemOffered: {
            "@type": "WebApplication",
            name: "Fictício",
            url: "https://ficticio.exemplo.test",
            applicationCategory: "UtilitiesApplication",
            description: "Descrição de teste.",
          },
        },
      ],
    });
  });

  it("estado real: o Precifica, o ReciboJá, o OrçaPro, o PrintCost e o LucroMarket em makesOffer e nunca com email (spec 004; spec 005 FR-027; spec 006 FR-094; spec 007 FR-069; spec 008 FR-028; spec 009 FR-058)", () => {
    const dados = dadosEstruturados(site, produtos);
    expect(dados).not.toHaveProperty("email");
    expect(dados.makesOffer?.map((o) => o.itemOffered.url)).toEqual([
      "https://precifica.nativcode.com.br",
      "https://reciboja.nativcode.com.br",
      "https://orcapro.nativcode.com.br",
      "https://printcost.nativcode.com.br",
      "https://lucromarket.nativcode.com.br",
    ]);
  });

  it("serializarJsonLd escapa < (nada fecha o <script>) e continua JSON válido", () => {
    const dados = dadosEstruturados(site, [
      { ...ficticio, descricao: "</script><script>alert(1)</script>" },
    ]);
    const json = serializarJsonLd(dados);
    expect(json).not.toContain("<");
    expect(JSON.parse(json)).toEqual(dados);
  });
});
