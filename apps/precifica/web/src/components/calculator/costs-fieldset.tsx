"use client";

import type { Ref } from "react";

import { formatMoney } from "../../domain/format";
import type { CostField, FieldName, FieldParse } from "../../domain/types";
import { MoneyField } from "./money-field";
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
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-2 text-lg font-semibold text-brand-900">
        Custos de uma unidade
      </legend>
      {CUSTOS.map(({ campo, id, rotulo, dica }, indice) => (
        <MoneyField
          key={campo}
          ref={indice === 0 ? primeiroCampoRef : undefined}
          id={id}
          rotulo={rotulo}
          dica={dica}
          unidade="R$"
          texto={campos[campo].texto}
          interpretacao={fields[campo]}
          podeMostrarErro={campos[campo].podeMostrarErro}
          enterKeyHint="next"
          onDigitar={(texto) => onDigitar(campo, texto)}
          onSair={() => onSair(campo, rotulo)}
          onPausa={() => onPausa(campo)}
        />
      ))}
      {custoTotal === null ? null : (
        <p className="font-semibold text-ink tabular-nums">
          Custo total: {formatMoney(custoTotal)}
        </p>
      )}
    </fieldset>
  );
}
