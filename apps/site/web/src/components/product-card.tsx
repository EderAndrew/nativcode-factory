import { linkDeAcesso } from "../content/derive";
import type { IconeProduto, Produto } from "../content/produtos";
import {
  EtiquetaPrecoIcon,
  GraficoAltaIcon,
  Impressora3dIcon,
  OrcamentoIcon,
  ReciboIcon,
  SetaExternaIcon,
} from "./icons";
import { buttonVariants } from "./ui/button";

/** Conjunto fechado de ícones (data-model.md `Produto.identidade`). */
const ICONES: Record<IconeProduto, typeof EtiquetaPrecoIcon> = {
  "etiqueta-preco": EtiquetaPrecoIcon,
  recibo: ReciboIcon,
  orcamento: OrcamentoIcon,
  "impressora-3d": Impressora3dIcon,
  "grafico-alta": GraficoAltaIcon,
};

/**
 * Card de produto disponível (FR-005; contracts/ui.md, "Produtos"; referência `01`).
 * Card de conteúdo do guia `card`: `<article>` com mídia, cabeçalho, conteúdo e rodapé,
 * nessa ordem. A cor do produto aparece só no ícone (FR-001).
 */
export function ProductCard({ produto }: { produto: Produto }) {
  const Icone = ICONES[produto.identidade.icone];
  const acesso = linkDeAcesso(produto);

  return (
    <article
      id={produto.id}
      className="flex h-full flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:p-6"
    >
      <div
        aria-hidden="true"
        data-icone={produto.identidade.icone}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-white"
        style={{ backgroundColor: produto.identidade.cor }}
      >
        <Icone width={22} height={22} />
      </div>

      <header>
        <h3 className="text-xl font-semibold">{produto.nome}</h3>
        <p className="text-sm text-muted">{produto.categoria}</p>
        {produto.gratuito && (
          <p className="mt-3 inline-block rounded-full bg-ok-bg px-2.5 py-0.5 text-xs font-semibold text-ok-ink">
            Gratuito
          </p>
        )}
      </header>

      <div className="space-y-2">
        <p className="text-muted">{produto.descricao}</p>
        <p className="font-medium">{produto.beneficio}</p>
      </div>

      <footer className="mt-auto border-t border-line pt-4">
        {/* Nome acessível "Acessar {nome}, site externo", começando pelo texto visível
            (WCAG 2.5.3). `aria-label` em vez de texto oculto: o Chromium põe um espaço
            antes do texto oculto em posição absoluta ("Acessar Precifica , site…"). */}
        <a
          href={acesso.href}
          aria-label={acesso.nomeAcessivel}
          className={buttonVariants({
            variant: "secondary",
            className: "w-full justify-between",
          })}
        >
          {acesso.texto}
          <SetaExternaIcon width={18} height={18} />
        </a>
      </footer>
    </article>
  );
}
