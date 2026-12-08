"use client";

import { useEffect, useRef } from "react";

import { IconeSetaBaixo } from "../icones";
import { CampoNumerico, MensagemErro } from "./campo-numerico";
import type { PropsSecaoCampos } from "./material";
import { Secao } from "./secao";

const NOTA_ID = "margem-nota";
const SOMA_ID = "percentuais-erro";

/**
 * "04 Precificação" (contracts/ui.md, "Campos"; research §7). A margem fica sempre
 * visível, com a nota fixa de margem × acréscimo. As taxas ficam num `<details>` não
 * exclusivo (sem `name`), recolhido por padrão (guia `accordion`: sem título dentro do
 * `<summary>`); o resumo diz o que está em uso, para que um valor numa seção fechada
 * nunca fique invisível, e "Revise 1 campo" quando há erro dentro.
 */
export function SecaoPrecificacao({
  textos,
  erros,
  resumoTaxas,
  mensagemSoma,
  ...eventos
}: PropsSecaoCampos & {
  /** "Taxas: 10%" quando preenchidas e válidas; `null` sem taxas. */
  resumoTaxas: string | null;
  /** Soma de margem e taxas ≥ 100%, visível depois da interação. */
  mensagemSoma: string | null;
}) {
  const detalhes = useRef<HTMLDetailsElement>(null);
  const erroTaxas = erros.taxas !== null;

  // Um erro que aparece com a seção fechada a abre (research §7).
  useEffect(() => {
    if (erroTaxas && detalhes.current) detalhes.current.open = true;
  }, [erroTaxas]);

  const grupo = mensagemSoma ? SOMA_ID : undefined;
  const resumo = erroTaxas ? "Revise 1 campo" : resumoTaxas;

  return (
    <Secao id="secao-precificacao" numero="04" titulo="Precificação">
      <CampoNumerico
        id="margem"
        texto={textos.margem}
        erro={erros.margem}
        ajudaGrupoId={NOTA_ID}
        erroGrupoId={grupo}
        {...eventos}
      />
      <p
        id={NOTA_ID}
        className="rounded-lg bg-dica-fundo px-3 py-2 text-sm text-dica-texto"
      >
        A margem é calculada sobre o preço de venda, não sobre o custo. Ex.:
        margem de 20% sobre R$ 100,00 de custo dá R$ 125,00, e não R$ 120,00.
      </p>
      <details ref={detalhes} className="group">
        <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-2 font-medium text-texto">
          {/* `display: flex` remove o marcador nativo; a seta o substitui. */}
          <IconeSetaBaixo className="size-4 shrink-0 text-texto-suave motion-safe:transition-transform group-open:rotate-180" />
          Taxas comerciais (opcional)
          {resumo ? (
            <span
              className={
                erroTaxas
                  ? "text-sm font-semibold text-erro"
                  : "text-sm font-normal text-texto-suave"
              }
            >
              · {resumo}
            </span>
          ) : null}
        </summary>
        <div className="pt-2">
          <CampoNumerico
            id="taxas"
            texto={textos.taxas}
            erro={erros.taxas}
            erroGrupoId={grupo}
            {...eventos}
          />
        </div>
      </details>
      {mensagemSoma ? <MensagemErro id={SOMA_ID} texto={mensagemSoma} /> : null}
    </Secao>
  );
}
