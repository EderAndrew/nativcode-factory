"use client";

import { useEffect, useRef } from "react";

import type { CampoId } from "../../domain/tipos";
import { IconeSetaBaixo } from "../icones";
import { Checkbox } from "../ui/checkbox";
import { CampoNumerico } from "./campo-numerico";
import type { PropsSecaoCampos } from "./material";
import { GradeCampos } from "./secao";

const ORIENTACAO_ID = "desgaste-ajuda";

export const CAMPOS_DESGASTE = ["valorImpressora", "vidaUtil"] as const;
export const CAMPOS_ADICIONAIS = ["maoDeObra", "embalagem", "outros"] as const;

/** "Revise 1 campo" / "Revise 2 campos" (contracts/ui.md, "Resumos de `<summary>`"). */
export function textoRevise(n: number): string {
  return `Revise ${n} ${n === 1 ? "campo" : "campos"}`;
}

/**
 * "03 Custos avançados" (contracts/ui.md, "Campos"; research §7 e §8). Um `<details>`
 * não exclusivo, recolhido por padrão, com o cartão das outras seções. Guia `accordion`:
 * sem título dentro do `<summary>` (leitores de tela o expõem como botão), seta logo
 * antes do nome. O resumo diz o que está em uso ("Desgaste incluído · Adicionais
 * R$ 5,00"), para que um valor numa seção fechada nunca fique invisível, ou "Revise n
 * campo(s)" quando há erro dentro; um erro novo abre a seção.
 *
 * O desgaste é um checkbox nativo (guia `checkbox`, `accent-color` da raiz; o rótulo é o
 * alvo de 44 px). Desmarcado, os dois campos somem, mas o texto deles continua no estado
 * da calculadora e volta ao marcar de novo (FR-004, Cenário C12).
 */
export function SecaoAvancados({
  textos,
  erros,
  desgasteAtivo,
  cargasExemplo,
  onDesgaste,
  resumoAdicionais,
  ...eventos
}: PropsSecaoCampos & {
  desgasteAtivo: boolean;
  /** Muda a cada "Ver um exemplo": a seção abre (research §12). */
  cargasExemplo: number;
  onDesgaste: (ativo: boolean) => void;
  /** "Adicionais R$ 5,00" quando a soma é maior que zero; `null` sem adicionais. */
  resumoAdicionais: string | null;
}) {
  const detalhes = useRef<HTMLDetailsElement>(null);
  const visiveis: readonly CampoId[] = desgasteAtivo
    ? [...CAMPOS_DESGASTE, ...CAMPOS_ADICIONAIS]
    : CAMPOS_ADICIONAIS;
  const nErros = visiveis.filter((c) => erros[c] !== null).length;

  // O exemplo abre a seção, para mostrar o desgaste e os adicionais (research §12).
  useEffect(() => {
    if (cargasExemplo > 0 && detalhes.current) detalhes.current.open = true;
  }, [cargasExemplo]);

  // Um erro novo com a seção fechada a abre (research §7).
  const anterior = useRef(0);
  useEffect(() => {
    if (nErros > anterior.current && detalhes.current)
      detalhes.current.open = true;
    anterior.current = nErros;
  }, [nErros]);

  const resumo =
    nErros > 0
      ? textoRevise(nErros)
      : [
          desgasteAtivo ? "Desgaste incluído" : "Desgaste não incluído",
          resumoAdicionais,
        ]
          .filter(Boolean)
          .join(" · ");

  return (
    <details
      ref={detalhes}
      className="group rounded-cartao border border-divisoria bg-cartao p-4 sm:p-6"
    >
      {/* `display: flex` remove o marcador nativo; a seta, à direita, o substitui. O
          subtítulo fica fora do nome do botão (`aria-hidden`); o resumo, não. */}
      <summary className="flex min-h-11 cursor-pointer items-start gap-3">
        <span
          aria-hidden="true"
          className="numeros grid size-9 shrink-0 place-items-center rounded-lg bg-dica-fundo text-sm font-semibold text-dica-texto"
        >
          03
        </span>
        <span className="grid min-w-0 grow">
          <span className="text-lg font-semibold text-texto">
            Custos avançados
          </span>
          <span aria-hidden="true" className="text-sm text-texto-suave">
            Pequenos custos também fazem diferença.
          </span>
          <span
            className={
              nErros > 0
                ? "text-sm font-semibold text-erro"
                : "text-sm text-texto-suave"
            }
          >
            <span className="sr-only">: </span>
            {resumo}
          </span>
        </span>
        <IconeSetaBaixo className="mt-2.5 size-5 shrink-0 text-texto-suave motion-safe:transition-transform group-open:rotate-180" />
      </summary>

      <div className="mt-5 grid gap-5">
        <div className="grid gap-1">
          <Checkbox
            id="desgasteAtivo"
            checked={desgasteAtivo}
            aria-describedby={ORIENTACAO_ID}
            onChange={(evento) => onDesgaste(evento.target.checked)}
            className="font-medium"
          >
            Incluir desgaste da impressora
          </Checkbox>
          <p id={ORIENTACAO_ID} className="text-sm text-texto-suave">
            Estimativa simplificada para recuperar o investimento na impressora;
            não mede o desgaste físico.
          </p>
        </div>
        {desgasteAtivo ? (
          <GradeCampos colunas={2}>
            {CAMPOS_DESGASTE.map((id) => (
              <CampoNumerico
                key={id}
                id={id}
                texto={textos[id]}
                erro={erros[id]}
                {...eventos}
              />
            ))}
          </GradeCampos>
        ) : null}
        <GradeCampos colunas={3}>
          {CAMPOS_ADICIONAIS.map((id) => (
            <CampoNumerico
              key={id}
              id={id}
              texto={textos[id]}
              erro={erros[id]}
              {...eventos}
            />
          ))}
        </GradeCampos>
      </div>
    </details>
  );
}
