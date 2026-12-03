import { useReducer } from "react";

import { evaluate } from "../../domain/pricing";
import type { FieldName, RawInputs } from "../../domain/types";

/** Estado de interface de data-model.md ("Estado da interface"). */
interface FieldState {
  texto: string;
  /** Vira true no `blur` ou após 1.000 ms sem digitação. */
  podeMostrarErro: boolean;
}

export interface CalculatorState {
  campos: Record<FieldName, FieldState>;
  copia: "ociosa" | "copiada" | "falhou";
  textoManualVisivel: boolean;
}

export type CalculatorAction =
  | { tipo: "digitar"; campo: FieldName; texto: string }
  | { tipo: "sair-do-campo"; campo: FieldName }
  | { tipo: "pausa"; campo: FieldName }
  | { tipo: "limpar" }
  | { tipo: "copiar-ok" }
  | { tipo: "copiar-falhou" }
  | { tipo: "fim-mensagem-copia" };

const CAMPO_INICIAL: FieldState = { texto: "", podeMostrarErro: false };

export const ESTADO_INICIAL: CalculatorState = {
  campos: {
    materiaPrima: CAMPO_INICIAL,
    embalagem: CAMPO_INICIAL,
    maoDeObra: CAMPO_INICIAL,
    outrosCustos: CAMPO_INICIAL,
    margem: CAMPO_INICIAL,
    taxas: CAMPO_INICIAL,
  },
  copia: "ociosa",
  textoManualVisivel: false,
};

function textos(campos: CalculatorState["campos"]): RawInputs {
  return {
    materiaPrima: campos.materiaPrima.texto,
    embalagem: campos.embalagem.texto,
    maoDeObra: campos.maoDeObra.texto,
    outrosCustos: campos.outrosCustos.texto,
    margem: campos.margem.texto,
    taxas: campos.taxas.texto,
  };
}

function liberarErro(
  state: CalculatorState,
  campo: FieldName,
): CalculatorState {
  if (state.campos[campo].podeMostrarErro) return state;
  return {
    ...state,
    campos: {
      ...state.campos,
      [campo]: { ...state.campos[campo], podeMostrarErro: true },
    },
  };
}

export function calculatorReducer(
  state: CalculatorState,
  action: CalculatorAction,
): CalculatorState {
  switch (action.tipo) {
    case "digitar": {
      const campos = {
        ...state.campos,
        [action.campo]: { ...state.campos[action.campo], texto: action.texto },
      };
      // O texto para cópia manual some quando o resultado deixa de ser `ok`.
      const textoManualVisivel =
        state.textoManualVisivel &&
        evaluate(textos(campos)).result.estado === "ok";
      return { ...state, campos, textoManualVisivel };
    }
    case "sair-do-campo":
    case "pausa":
      return liberarErro(state, action.campo);
    case "limpar":
      return ESTADO_INICIAL;
    case "copiar-ok":
      return { ...state, copia: "copiada" };
    case "copiar-falhou":
      return { ...state, copia: "falhou", textoManualVisivel: true };
    case "fim-mensagem-copia":
      return { ...state, copia: "ociosa" };
  }
}

/** Estado da calculadora; interpretação e resultado derivados a cada render. */
export function useCalculator() {
  const [state, dispatch] = useReducer(calculatorReducer, ESTADO_INICIAL);
  const { fields, result } = evaluate(textos(state.campos));
  return { state, dispatch, fields, result };
}
