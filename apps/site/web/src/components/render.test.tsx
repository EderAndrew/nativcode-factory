import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { produtos, type Produto } from "../content/produtos";
import { Contact } from "./contact";
import { Hero } from "./hero";
import { Products } from "./products";
import { SiteFooter } from "./site-footer";

// Renderização no Node com registros de teste, sem segundo build (research.md §14).
// Os registros existem só aqui; a página publicada usa o registro real.

const precificaReal = produtos.find((p) => p.id === "precifica");
if (!precificaReal) throw new Error("Precifica ausente do registro");
const precifica: Produto = { ...precificaReal, situacao: "disponivel" };
const precificaNaoPublicado: Produto = {
  ...precificaReal,
  situacao: "nao-publicado",
};

/** HTML → texto com espaços normalizados, para procurar os textos do contrato. */
function texto(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

describe("Products com o Precifica disponível (US2)", () => {
  const html = renderToStaticMarkup(<Products registro={[precifica]} />);

  it("mostra o card completo (contracts/ui.md, Produtos)", () => {
    expect(html).toContain('id="produtos"');
    expect(html).toMatch(/<h3[^>]*>Precifica<\/h3>/);
    const t = texto(html);
    expect(t).toContain("Ferramenta de precificação");
    expect(t).toContain("Gratuito");
    expect(t).toContain(precifica.descricao);
    expect(t).toContain(precifica.beneficio);
    expect(t).toContain("Acessar Precifica");
    expect(html).toContain('href="https://precifica.nativcode.com.br"');
    // Ícone na cor do produto, decorativo.
    expect(html).toContain("background-color:#1e3b30");
  });

  it("não mostra o estado vazio", () => {
    expect(texto(html)).not.toContain(
      "Nosso primeiro produto está quase pronto",
    );
    expect(html).not.toContain('href="#contato"');
  });

  it("sem o selo Gratuito quando o produto não é gratuito", () => {
    const pago = renderToStaticMarkup(
      <Products registro={[{ ...precifica, gratuito: false }]} />,
    );
    expect(texto(pago)).not.toContain("Gratuito");
  });
});

describe("Products com o registro real (spec 005 FR-027; spec 006 FR-094; spec 007 FR-069)", () => {
  const html = renderToStaticMarkup(<Products registro={produtos} />);

  it("lista o Precifica, o ReciboJá e o OrçaPro, nessa ordem, sem o estado vazio", () => {
    expect(
      [...html.matchAll(/<h3[^>]*>([^<]*)<\/h3>/g)].map((m) => m[1]),
    ).toEqual(["Precifica", "ReciboJá", "OrçaPro"]);
    expect(html).toContain('href="https://precifica.nativcode.com.br"');
    expect(texto(html)).not.toContain(
      "Nosso primeiro produto está quase pronto.",
    );
  });

  it("card do ReciboJá completo, com o próprio ícone e o link de acesso", () => {
    const card = html.match(/<article[^>]*id="reciboja"[\s\S]*?<\/article>/);
    expect(card).not.toBeNull();
    const [conteudo = ""] = card ?? [];
    const t = texto(conteudo);
    expect(t).toContain("ReciboJá");
    expect(t).toContain("Documentos e produtividade");
    expect(t).toContain("Gratuito");
    expect(t).toContain(
      "Crie recibos profissionais em PDF gratuitamente, sem cadastro e em poucos segundos.",
    );
    expect(t).toContain(
      "Valor por extenso escrito para você, pronto para baixar ou imprimir.",
    );
    expect(conteudo).toContain("background-color:#4f46e5");
    expect(conteudo).toContain('data-icone="recibo"');
    expect(conteudo).toMatch(
      /<a[^>]*href="https:\/\/reciboja\.nativcode\.com\.br"[^>]*aria-label="Acessar ReciboJá, site externo"[^>]*>/,
    );
    expect(t).toContain("Acessar ReciboJá");
    expect(conteudo).not.toContain("target=");
  });

  it("card do OrçaPro completo, com o próprio ícone e o link de acesso", () => {
    const card = html.match(/<article[^>]*id="orcapro"[\s\S]*?<\/article>/);
    expect(card).not.toBeNull();
    const [conteudo = ""] = card ?? [];
    const t = texto(conteudo);
    expect(t).toContain("OrçaPro");
    expect(t).toContain("Documentos e produtividade");
    expect(t).toContain("Gratuito");
    expect(t).toContain(
      "Crie orçamentos profissionais em PDF gratuitamente, sem cadastro, e salve para editar depois.",
    );
    expect(t).toContain(
      "Contas certas e documento pronto para enviar ao cliente.",
    );
    expect(conteudo).toContain("background-color:#c2410c");
    expect(conteudo).toContain('data-icone="orcamento"');
    expect(conteudo).toMatch(
      /<a[^>]*href="https:\/\/orcapro\.nativcode\.com\.br"[^>]*aria-label="Acessar OrçaPro, site externo"[^>]*>/,
    );
    expect(t).toContain("Acessar OrçaPro");
    expect(conteudo).not.toContain("target=");
  });
});

describe("Products sem produto disponível (US2)", () => {
  const html = renderToStaticMarkup(
    <Products registro={[precificaNaoPublicado]} />,
  );

  it("mostra a mensagem de estado vazio com o convite ao contato", () => {
    expect(texto(html)).toContain(
      "Nosso primeiro produto está quase pronto. Enquanto isso, fale com a gente.",
    );
    expect(html).toMatch(/<a[^>]*href="#contato"[^>]*>Fale com a gente<\/a>/);
  });

  it("não tem card nem link de produto", () => {
    expect(html).not.toContain("<h3");
    expect(html).not.toContain("precifica.nativcode.com.br");
  });
});

describe("SiteFooter (US2)", () => {
  it("lista o Precifica disponível", () => {
    const html = renderToStaticMarkup(<SiteFooter registro={[precifica]} />);
    expect(html).toMatch(
      /<a[^>]*href="https:\/\/precifica\.nativcode\.com\.br"[^>]*>Precifica<\/a>/,
    );
  });

  it("com o registro real, lista o Precifica e o ReciboJá (spec 005 FR-027; spec 006 FR-094)", () => {
    const html = renderToStaticMarkup(<SiteFooter registro={produtos} />);
    expect(html).toContain('id="rodape-produtos"');
    expect(html).toContain('href="https://precifica.nativcode.com.br"');
    expect(html).toMatch(
      /<a[^>]*href="https:\/\/reciboja\.nativcode\.com\.br"[^>]*>ReciboJá<\/a>/,
    );
  });

  it("sem disponíveis, não tem a lista de produtos", () => {
    const html = renderToStaticMarkup(
      <SiteFooter registro={[precificaNaoPublicado]} />,
    );
    expect(html).not.toContain("precifica.nativcode.com.br");
    expect(html).not.toContain('id="rodape-produtos"');
  });
});

describe("Acesso ao produto (US3)", () => {
  const html = renderToStaticMarkup(<Products registro={[precifica]} />);
  const link = html.match(
    /<a[^>]*href="https:\/\/precifica\.nativcode\.com\.br"[^>]*>([\s\S]*?)<\/a>/,
  );

  it("o card tem o link com nome acessível 'Acessar Precifica, site externo'", () => {
    expect(link).not.toBeNull();
    const [abertura = "", conteudo = ""] = link ?? [];
    expect(abertura).not.toContain("target=");
    // Nome acessível começando pelo texto visível (WCAG 2.5.3).
    expect(abertura).toContain('aria-label="Acessar Precifica, site externo"');
    expect(texto(conteudo)).toBe("Acessar Precifica");
  });

  it("duas interações até o produto: a chamada do hero aponta para #produtos (SC-002)", () => {
    const hero = renderToStaticMarkup(<Hero />);
    expect(hero).toMatch(
      /<a[^>]*href="#produtos"[^>]*>Conheça nossos produtos/,
    );
    expect(html).toContain('id="produtos"');
  });
});

// Spec 004 (US1): a seção de contato tem o formulário e nenhum endereço; o rodapé não
// mostra e-mail.
describe("Contato (spec 004)", () => {
  const html = renderToStaticMarkup(<Contact />);

  it("formulário com os três campos e o envio para /api/contato", () => {
    expect(html).toContain('id="contato"');
    expect(html).toMatch(/<h2[^>]*>Vamos conversar\?<\/h2>/);
    expect(texto(html)).toContain("propostas de parceria ou oportunidades.");
    const form = html.match(/<form[^>]*>/)?.[0] ?? "";
    expect(form).toContain('method="post"');
    expect(form).toContain('action="/api/contato"');
    expect(html).toContain('name="email"');
    expect(html).toContain('name="titulo"');
    expect(html).toContain('name="mensagem"');
  });

  it("sem mailto nem endereço de e-mail", () => {
    expect(html).not.toContain("mailto:");
    expect(texto(html)).not.toMatch(/[^\s@]+@[^\s@]+\.[^\s@]+/);
  });

  it("o rodapé não mostra e-mail", () => {
    expect(renderToStaticMarkup(<SiteFooter registro={[]} />)).not.toContain(
      "mailto:",
    );
  });
});

// US7 (T048): produto fictício de teste (nunca publicado) ao lado do Precifica (SC-008).
describe("Dois produtos (US7)", () => {
  const ficticio: Produto = {
    ...precifica,
    id: "ficticio",
    nome: "Fictício",
    url: "https://ficticio.exemplo.test",
    identidade: { cor: "#7c2d12", icone: "etiqueta-preco" },
  };

  it("o fictício aparece na seção e no rodapé, com a cor própria", () => {
    const secao = renderToStaticMarkup(
      <Products registro={[precifica, ficticio]} />,
    );
    expect(secao).toMatch(
      /<h3[^>]*>Precifica<\/h3>[\s\S]*<h3[^>]*>Fictício<\/h3>/,
    );
    expect(secao).toContain("background-color:#7c2d12");
    expect(secao).toContain('href="https://ficticio.exemplo.test"');
    const rodape = renderToStaticMarkup(
      <SiteFooter registro={[precifica, ficticio]} />,
    );
    expect(rodape).toMatch(
      /href="https:\/\/ficticio\.exemplo\.test"[^>]*>Fictício<\/a>/,
    );
  });

  it("marcado indisponivel, some da seção e do rodapé", () => {
    const registro = [
      precifica,
      { ...ficticio, situacao: "indisponivel" as const },
    ];
    for (const html of [
      renderToStaticMarkup(<Products registro={registro} />),
      renderToStaticMarkup(<SiteFooter registro={registro} />),
    ]) {
      expect(html).not.toContain("Fictício");
      expect(html).not.toContain("ficticio.exemplo.test");
      expect(html).toContain("precifica.nativcode.com.br");
    }
  });
});
