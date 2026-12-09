"use client";

import { useEffect, useRef } from "react";

import { IconeInfo, IconeSetaBaixo } from "../icones";
import { CampoNumerico, MensagemErro } from "./campo-numerico";
import type { PropsSecaoCampos } from "./material";
import { GradeCampos, Secao } from "./secao";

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
    <Secao
      id="secao-precificacao"
      numero="04"
      titulo="Precificação"
      subtitulo="Defina quanto você quer ganhar."
    >
      <GradeCampos colunas={2}>
        <CampoNumerico
          id="margem"
          texto={textos.margem}
          erro={erros.margem}
          ajudaGrupoId={NOTA_ID}
          erroGrupoId={grupo}
          {...eventos}
        />
        <details ref={detalhes} className="taxas group row-span-3 min-w-0">
          <summary className="flex min-h-11 cursor-pointer items-start gap-2 text-sm font-medium text-texto">
            {/* `display: flex` remove o marcador nativo; a seta o substitui. */}
            <IconeSetaBaixo className="mt-0.5 size-4 shrink-0 text-texto-suave motion-safe:transition-transform group-open:rotate-180" />
            <span className="grid">
              Taxas comerciais (opcional)
              {resumo ? (
                <span
                  className={
                    erroTaxas
                      ? "font-semibold text-erro"
                      : "font-normal text-texto-suave"
                  }
                >
                  <span className="sr-only">: </span>
                  {resumo}
                </span>
              ) : null}
            </span>
          </summary>
          <div className="taxas-campo pt-1">
            <CampoNumerico
              id="taxas"
              texto={textos.taxas}
              erro={erros.taxas}
              erroGrupoId={grupo}
              {...eventos}
            />
          </div>
        </details>
      </GradeCampos>
      <p
        id={NOTA_ID}
        className="flex items-start gap-2 rounded-lg bg-dica-fundo px-3 py-2 text-sm text-dica-texto"
      >
        <IconeInfo className="mt-[0.15em] size-4 shrink-0" />
        <span>
          A margem é calculada sobre o preço de venda, não sobre o custo. Ex.:
          margem de 20% sobre R$ 100,00 de custo dá R$ 125,00, e não R$ 120,00.
        </span>
      </p>
      {mensagemSoma ? <MensagemErro id={SOMA_ID} texto={mensagemSoma} /> : null}
    </Secao>
  );
}
