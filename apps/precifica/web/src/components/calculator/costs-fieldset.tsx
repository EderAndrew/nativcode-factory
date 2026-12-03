"use client";

import type { Ref } from "react";

import { formatMoney } from "../../domain/format";
import type { CostField, FieldName, FieldParse } from "../../domain/types";
import { MoneyField } from "./money-field";
import { GRADE_CAMPOS, StepLegend } from "./step-legend";
import type { CalculatorState } from "./use-calculator";

/** Campos de custo (contracts/ui.md, "Campos"), na ordem da página. */
const CUSTOS: {
  campo: CostField;
  id: string;
  rotulo: string;
  dica?: string;
}[] = [
  {
    campo: "materiaPrima",
    id: "materia-prima",
    rotulo: "Matéria-prima ou custo de aquisição",
  },
  { campo: "embalagem", id: "embalagem", rotulo: "Embalagem" },
  { campo: "maoDeObra", id: "mao-de-obra", rotulo: "Mão de obra" },
  {
    campo: "outrosCustos",
    id: "outros-custos",
    rotulo: "Outros custos",
    dica: "Inclua aqui a parte de custos fixos (como energia ou aluguel) e cobranças de valor fixo por venda.",
  },
];

export interface FieldHandlers {
  onDigitar: (campo: FieldName, texto: string) => void;
  onSair: (campo: FieldName, rotulo: string) => void;
  onPausa: (campo: FieldName) => void;
}

interface CostsFieldsetProps extends FieldHandlers {
  campos: CalculatorState["campos"];
  fields: Record<FieldName, FieldParse>;
  /** Soma dos custos; `null` enquanto algum custo é inválido. */
  custoTotal: bigint | null;
  /** Primeiro campo, que recebe o foco em "Limpar campos" (RN-012). */
  primeiroCampoRef?: Ref<HTMLInputElement>;
}

export function CostsFieldset({
  campos,
  fields,
  custoTotal,
  primeiroCampoRef,
  onDigitar,
  onSair,
  onPausa,
}: CostsFieldsetProps) {
  return (
    <fieldset className="min-w-0">
      <StepLegend numero="01">Custos de uma unidade</StepLegend>
      <div className={GRADE_CAMPOS}>
        {CUSTOS.map(({ campo, id, rotulo, dica }, indice) => (
          <MoneyField
            key={campo}
            ref={indice === 0 ? primeiroCampoRef : undefined}
            id={id}
            rotulo={rotulo}
            dica={dica}
            unidade="R$"
            placeholder="0,00"
            texto={campos[campo].texto}
            interpretacao={fields[campo]}
            podeMostrarErro={campos[campo].podeMostrarErro}
            enterKeyHint="next"
            onDigitar={(texto) => onDigitar(campo, texto)}
            onSair={() => onSair(campo, rotulo)}
            onPausa={() => onPausa(campo)}
          />
        ))}
      </div>
      {custoTotal === null ? null : (
        // O texto "Custo total:" fica direto no <p>, com o valor alinhado à direita.
        <p className="mt-5 flex flex-wrap items-baseline justify-between gap-x-4 rounded-lg bg-surface px-4 py-3 font-medium text-brand-900 tabular-nums">
          Custo total:{" "}
          <strong className="text-lg font-bold wrap-anywhere">
            {formatMoney(custoTotal)}
          </strong>
        </p>
      )}
    </fieldset>
  );
}
