import { secaoProdutos } from "../content/derive";
import { produtos as registroReal, type Produto } from "../content/produtos";
import { Carrossel } from "./carrossel";
import { ProductCard } from "./product-card";
import { buttonVariants } from "./ui/button";

/**
 * Seção de produtos (FR-005 a FR-007; contracts/ui.md, "Produtos"). O registro entra por
 * prop só para os testes de renderização; a página usa o real.
 *
 * Os cards ficam num carrossel com 3 por vez no computador (emenda da spec 008 ao
 * `contracts/ui.md`, "Produtos"; guia `carousel`).
 */
export function Products({
  registro = registroReal,
}: {
  registro?: readonly Produto[];
}) {
  const secao = secaoProdutos(registro);

  return (
    <section
      id="produtos"
      aria-labelledby="produtos-titulo"
      aria-roledescription={secao.estado === "lista" ? "carrossel" : undefined}
      className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20"
    >
      <h2
        id="produtos-titulo"
        className="text-[clamp(1.75rem,1.4rem+1.5vw,2.5rem)] leading-tight font-bold tracking-tight"
      >
        Nossos produtos
      </h2>
      <p className="mt-3 max-w-[65ch] text-muted">
        Ferramentas simples para resolver tarefas do dia a dia.
      </p>

      {secao.estado === "lista" ? (
        <Carrossel>
          {secao.produtos.map((produto) => (
            <ProductCard key={produto.id} produto={produto} />
          ))}
        </Carrossel>
      ) : (
        // Estado vazio: sem nome, link ou data de produto (FR-007).
        <div className="mt-8 max-w-2xl rounded-xl border border-line bg-surface p-5 sm:p-6">
          <p>
            Nosso primeiro produto está quase pronto. Enquanto isso, fale com a
            gente.
          </p>
          <a
            href="#contato"
            className={buttonVariants({
              variant: "secondary",
              className: "mt-4",
            })}
          >
            Fale com a gente
          </a>
        </div>
      )}
    </section>
  );
}
