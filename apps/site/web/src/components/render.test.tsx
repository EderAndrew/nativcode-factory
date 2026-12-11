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

  it("um produto só: carrossel sem botões nem marcadores", () => {
    expect(html).not.toContain("Próximos produtos");
    expect(html).not.toContain("Páginas de produtos");
    expect(html).toContain('aria-label="1 de 1"');
  });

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

describe("Products com o registro real (spec 005 FR-027; spec 006 FR-094; spec 007 FR-069; spec 008 FR-028; spec 009 FR-058)", () => {
  const html = renderToStaticMarkup(<Products registro={produtos} />);

  it("lista o Precifica, o ReciboJá, o OrçaPro, o PrintCost e o LucroMarket, nessa ordem, sem o estado vazio", () => {
    expect(
      [...html.matchAll(/<h3[^>]*>([^<]*)<\/h3>/g)].map((m) => m[1]),
    ).toEqual(["Precifica", "ReciboJá", "OrçaPro", "PrintCost", "LucroMarket"]);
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

  it("card do PrintCost completo, com o próprio ícone e o link de acesso", () => {
    const card = html.match(/<article[^>]*id="printcost"[\s\S]*?<\/article>/);
    expect(card).not.toBeNull();
    const [conteudo = ""] = card ?? [];
    const t = texto(conteudo);
    expect(t).toContain("PrintCost");
    expect(t).toContain("Impressão 3D");
    expect(t).toContain("Gratuito");
    expect(t).toContain(
      "Calcule o custo de uma peça impressa em 3D e descubra por quanto vender, de graça e sem cadastro.",
    );
    expect(t).toContain(
      "Material, energia, desgaste e taxas na conta, com o lucro à vista.",
    );
    expect(conteudo).toContain("background-color:#0f766e");
    expect(conteudo).toContain('data-icone="impressora-3d"');
    expect(conteudo).toMatch(
      /<a[^>]*href="https:\/\/printcost\.nativcode\.com\.br"[^>]*aria-label="Acessar PrintCost, site externo"[^>]*>/,
    );
    expect(t).toContain("Acessar PrintCost");
    expect(conteudo).not.toContain("target=");
  });

  it("card do LucroMarket completo, com o próprio ícone e o link de acesso", () => {
    const card = html.match(/<article[^>]*id="lucromarket"[\s\S]*?<\/article>/);
    expect(card).not.toBeNull();
    const [conteudo = ""] = card ?? [];
    const t = texto(conteudo);
    expect(t).toContain("LucroMarket");
    expect(t).toContain("Marketplace");
    expect(t).toContain("Gratuito");
    expect(t).toContain(
      "Descubra quanto sobra de cada venda em marketplace, depois de comissões, frete e impostos, de graça e sem cadastro.",
    );
    expect(t).toContain(
      "Lucro, margem e preço de equilíbrio na hora, e o preço certo para a margem que você quer.",
    );
    expect(conteudo).toContain("background-color:#2f7a57");
    expect(conteudo).toContain('data-icone="grafico-alta"');
    expect(conteudo).toMatch(
      /<a[^>]*href="https:\/\/lucromarket\.nativcode\.com\.br"[^>]*aria-label="Acessar LucroMarket, site externo"[^>]*>/,
    );
    expect(t).toContain("Acessar LucroMarket");
    expect(conteudo).not.toContain("target=");
  });

  it("carrossel: um slide por produto com a posição, botões antes da faixa e status", () => {
    expect(html).toMatch(/<section[^>]*aria-roledescription="carrossel"/);
    const slides = [
      ...html.matchAll(
        /<div role="group" aria-roledescription="slide" aria-label="([^"]+)"/g,
      ),
    ].map((m) => m[1]);
    expect(slides).toEqual(["1 de 5", "2 de 5", "3 de 5", "4 de 5", "5 de 5"]);
    const t = texto(html);
    expect(t.indexOf("Produtos anteriores")).toBeGreaterThan(-1);
    expect(t.indexOf("Próximos produtos")).toBeLessThan(t.indexOf("Precifica"));
    // No início, só o "anterior" fica desativado.
    expect(html).toMatch(
      /<button[^>]*disabled=""[^>]*>[\s\S]*?Produtos anteriores/,
    );
    expect(html).toMatch(/<p role="status"/);
    expect(html).toContain('aria-label="Páginas de produtos"');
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
