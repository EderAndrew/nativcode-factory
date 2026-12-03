"use client";

import { useRef } from "react";

import { parseMoney, parsePercent } from "../../domain/parse";
import { sumCosts } from "../../domain/pricing";
import type { FieldName } from "../../domain/types";
import { CostsFieldset, type FieldHandlers } from "./costs-fieldset";
import {
  FieldErrorAnnouncer,
  useFieldErrorAnnouncer,
} from "./field-error-announcer";
import { RatesFieldset } from "./rates-fieldset";
import { ResultActions } from "./result-actions";
import { ResultPanel } from "./result-panel";
import { useCalculator } from "./use-calculator";

const TITULO_ID = "dados-do-produto";

function interpretar(campo: FieldName, texto: string) {
  return campo === "margem" || campo === "taxas"
    ? parsePercent(texto)
    : parseMoney(texto);
}

/**
 * Formulário da calculadora e área de resultado (contracts/ui.md, "Estrutura e nomes
 * acessíveis"). Não há envio: o resultado é atualizado a cada mudança (RN-011).
 */
export function Calculator() {
  const { state, dispatch, fields, result } = useCalculator();
  const anunciador = useFieldErrorAnnouncer();
  const primeiroCampo = useRef<HTMLInputElement>(null);
  const margem = fields.margem;

  const handlers: FieldHandlers = {
    onDigitar: (campo, texto) => {
      dispatch({ tipo: "digitar", campo, texto });
      // Campo corrigido: o próximo erro dele volta a ser anunciado.
      if (!("mensagem" in interpretar(campo, texto))) {
        anunciador.esquecer(campo);
      }
    },
    onSair: (campo, rotulo) => {
      dispatch({ tipo: "sair-do-campo", campo });
      const atual = fields[campo];
      if ("mensagem" in atual) {
        anunciador.anunciar(campo, `${rotulo}: ${atual.mensagem}`);
      }
    },
    onPausa: (campo) => dispatch({ tipo: "pausa", campo }),
  };

  // RN-012: estado inicial, anúncios limpos e foco no primeiro campo, sem confirmação.
  function limpar() {
    dispatch({ tipo: "limpar" });
    anunciador.limpar();
    primeiroCampo.current?.focus();
  }

  // Coluna única no celular; dados | resultado (2:1) quando cabem 32rem + 20rem, sem
  // breakpoints em px: com texto maior, volta a uma coluna (research.md §9).
  return (
    <div className="flex flex-wrap items-start gap-6">
      <form
        aria-labelledby={TITULO_ID}
        noValidate
        onSubmit={(evento) => evento.preventDefault()}
        className="flex min-w-0 flex-[2_1_32rem] flex-col gap-6 rounded-2xl border border-line bg-white p-[clamp(1.25rem,3vw,2rem)]"
      >
        <h2 id={TITULO_ID} className="text-2xl font-bold text-brand-900">
          Dados do produto
        </h2>
        <CostsFieldset
          campos={state.campos}
          fields={fields}
          custoTotal={sumCosts(fields)}
          primeiroCampoRef={primeiroCampo}
          {...handlers}
        />
        <div className="border-t border-line pt-6">
          <RatesFieldset campos={state.campos} fields={fields} {...handlers} />
        </div>
        <FieldErrorAnnouncer texto={anunciador.texto} />
      </form>
      {/* Ordem de tabulação de contracts/ui.md: "Como calculamos", copiar, limpar. */}
      <div className="flex min-w-0 flex-[1_1_20rem] flex-col gap-3">
        <ResultPanel result={result} />
        <ResultActions
          result={result}
          margem={margem.situacao === "valido" ? margem.valor : null}
          copia={state.copia}
          textoManualVisivel={state.textoManualVisivel}
          dispatch={dispatch}
          onLimpar={limpar}
        />
      </div>
    </div>
  );
}
