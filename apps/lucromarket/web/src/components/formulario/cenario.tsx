"use client";

import type { ReactNode } from "react";

import type { Cenario, IndiceCenario, Marketplace } from "../../domain/tipos";
import { cn } from "../../lib/utils";
import { IconeLoja } from "../icones";
import { Button } from "../ui/button";
import { CampoNumerico, type EventosCampo } from "./campo-numerico";
import { DEFINICOES_CENARIO, idCenario } from "./campos";
import { Cartao, GradeCampos } from "./cartao";
import { SeletorMarketplace, type Erros } from "./cartoes";

// Formulário do modo "Comparar marketplaces" (contracts/ui.md, "Por modo"; research §10):
// o cartão "Produto" com os valores comuns e um `<article>` por cenário.

type Eventos = EventosCampo & { erros: Erros };

/** Preço de venda e custo do produto, comuns aos cenários (FR-041). */
export function CartaoProduto({
  precoVenda,
  custoProduto,
  erros,
  ...eventos
}: Eventos & { precoVenda: string; custoProduto: string }) {
  return (
    <Cartao id="cartao-produto" titulo="Produto" icone={<IconeLoja />}>
      <GradeCampos className="sm:grid-cols-2">
        <CampoNumerico
          id="precoVenda"
          texto={precoVenda}
          erro={erros.precoVenda ?? null}
          {...eventos}
        />
        <CampoNumerico
          id="custoProduto"
          texto={custoProduto}
          erro={erros.custoProduto ?? null}
          {...eventos}
        />
      </GradeCampos>
    </Cartao>
  );
}

const CAMPOS = Object.keys(DEFINICOES_CENARIO) as (keyof Cenario &
  keyof typeof DEFINICOES_CENARIO)[];

/**
 * Um cenário (guia `card`): `<article>` com cabeçalho (`<h3>`, destaque em texto e, no
 * 3º, "Remover Cenário 3"), os campos e o resultado no `<footer>`. O cartão é o contêiner
 * de tamanho (`@container`): duas colunas de campos quando há espaço nele, não na janela.
 * Os rótulos acessíveis levam o número do cenário por texto oculto.
 */
export function CartaoCenario({
  indice,
  cenario,
  erros,
  destaque,
  resultado,
  onEscolher,
  onRemover,
  ...eventos
}: Eventos & {
  indice: IndiceCenario;
  cenario: Cenario;
  /** "Maior lucro", "Menor prejuízo" ou "Empate"; `null` sem destaque. */
  destaque: string | null;
  resultado: ReactNode;
  onEscolher: (indice: IndiceCenario, valor: Marketplace) => void;
  onRemover?: () => void;
}) {
  const numero = indice + 1;
  const nome = `Cenário ${numero}`;
  const complemento = `, ${nome}`;
  const tituloId = `cenario-${numero}-titulo`;
  return (
    <article
      aria-labelledby={tituloId}
      className={cn(
        "@container grid min-w-0 content-start gap-4 rounded-cartao border bg-cartao p-4 sm:p-6",
        destaque
          ? "border-marca shadow-[inset_0_3px_0_var(--marca)]"
          : "border-divisoria",
      )}
    >
      <header className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 id={tituloId} className="text-base font-semibold">
            {nome}
          </h3>
          {destaque ? (
            <p
              data-destaque
              className="rounded-full bg-realce px-3 py-0.5 text-sm font-semibold text-marca"
            >
              {destaque}
            </p>
          ) : null}
        </div>
        {onRemover ? (
          <Button
            variante="fantasma"
            className="text-texto-suave hover:text-texto"
            onClick={onRemover}
          >
            Remover {nome}
          </Button>
        ) : null}
      </header>
      {/* O marketplace ocupa a linha inteira; os sete campos, duas colunas. */}
      <GradeCampos className="@md:grid-cols-2 @md:[&>*:first-child]:col-span-2">
        <SeletorMarketplace
          indice={indice}
          valor={cenario.marketplace}
          onEscolher={onEscolher}
          complementoRotulo={complemento}
        />
        {CAMPOS.map((campo) => {
          const id = idCenario(campo, indice);
          return (
            <CampoNumerico
              key={id}
              id={id}
              texto={cenario[campo]}
              erro={erros[id] ?? null}
              complementoRotulo={complemento}
              {...eventos}
            />
          );
        })}
      </GradeCampos>
      <footer className="border-t border-divisoria pt-4">{resultado}</footer>
    </article>
  );
}
