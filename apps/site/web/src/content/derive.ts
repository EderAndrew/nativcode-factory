/** Funções puras que derivam o que cada parte da página mostra (data-model.md). */

import type { Produto } from "./produtos";
import type { Site } from "./site";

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

export type LinkDeContato = {
  href: `mailto:${string}`;
  /** Texto visível do link (contracts/ui.md, "Contato"). */
  texto: "Enviar e-mail";
  /** O endereço em texto, para quem não tem programa de e-mail configurado (FR-016). */
  endereco: string;
};

/**
 * Canal de contato (FR-016; research.md §11). Sem endereço informado (`null` ou vazio)
 * devolve `null`: nenhum link e nenhum endereço na página, e `verify:release` falha.
 */
export function linkDeContato(contato: Site["contato"]): LinkDeContato | null {
  const endereco = contato.email?.trim() ?? "";
  if (endereco === "") return null;
  return { href: `mailto:${endereco}`, texto: "Enviar e-mail", endereco };
}

export type OfertaJsonLd = {
  "@type": "Offer";
  price?: "0";
  priceCurrency?: "BRL";
  itemOffered: {
    "@type": "WebApplication";
    name: string;
    url: Produto["url"];
    applicationCategory: string;
    description: string;
  };
};

export type DadosEstruturados = {
  "@context": "https://schema.org";
  "@type": "Organization";
  name: string;
  url: string;
  slogan: string;
  email?: string;
  makesOffer?: OfertaJsonLd[];
};

/**
 * JSON-LD `Organization` da página inicial (contracts/seo.md, "JSON-LD"). Só produtos
 * `disponivel`, na ordem do registro (FR-006); `email` e `makesOffer` só quando existem;
 * `price` só para produto gratuito.
 */
export function dadosEstruturados(
  site: Site,
  registro: readonly Produto[],
): DadosEstruturados {
  const contato = linkDeContato(site.contato);
  const ofertas = produtosDisponiveis(registro).map(
    (produto): OfertaJsonLd => ({
      "@type": "Offer",
      ...(produto.gratuito
        ? { price: "0" as const, priceCurrency: "BRL" as const }
        : {}),
      itemOffered: {
        "@type": "WebApplication",
        name: produto.nome,
        url: produto.url,
        applicationCategory: produto.categoriaAplicacao,
        description: produto.descricao,
      },
    }),
  );

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.nome,
    url: `${site.url}/`,
    slogan: site.slogan,
    ...(contato !== null ? { email: contato.endereco } : {}),
    ...(ofertas.length > 0 ? { makesOffer: ofertas } : {}),
  };
}

/**
 * Texto para `<script type="application/ld+json">`. `<` vira `<`, que o JSON lê como
 * o mesmo caractere: nenhum conteúdo do registro consegue fechar o `<script>`.
 */
export function serializarJsonLd(dados: DadosEstruturados): string {
  return JSON.stringify(dados).replace(/</g, "\\u003c");
}
