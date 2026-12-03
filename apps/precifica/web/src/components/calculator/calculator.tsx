"use client";

import { parseMoney, parsePercent } from "../../domain/parse";
import { sumCosts } from "../../domain/pricing";
import type { FieldName } from "../../domain/types";
import { CostsFieldset, type FieldHandlers } from "./costs-fieldset";
import {
  FieldErrorAnnouncer,
  useFieldErrorAnnouncer,
} from "./field-error-announcer";
import { useCalculator } from "./use-calculator";

const TITULO_ID = "dados-do-produto";

function interpretar(campo: FieldName, texto: string) {
  return campo === "margem" || campo === "taxas"
    ? parsePercent(texto)
    : parseMoney(texto);
}

/**
 * Formulário da calculadora (contracts/ui.md, "Estrutura e nomes acessíveis"). Não há
 * envio: o resultado é atualizado a cada mudança (RN-011).
 */
export function Calculator() {
  const { state, dispatch, fields } = useCalculator();
  const anunciador = useFieldErrorAnnouncer();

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

  return (
    <form
      aria-labelledby={TITULO_ID}
      noValidate
      onSubmit={(evento) => evento.preventDefault()}
      className="flex flex-col gap-6"
    >
      <h2 id={TITULO_ID} className="text-xl font-semibold text-brand-900">
        Dados do produto
      </h2>
      <CostsFieldset
        campos={state.campos}
        fields={fields}
        custoTotal={sumCosts(fields)}
        {...handlers}
      />
      <FieldErrorAnnouncer texto={anunciador.texto} />
    </form>
  );
}
