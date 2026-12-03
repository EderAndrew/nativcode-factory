"use client";

import type { FieldName, FieldParse } from "../../domain/types";
import type { FieldHandlers } from "./costs-fieldset";
import { MoneyField } from "./money-field";
import type { CalculatorState } from "./use-calculator";

const MARGEM = {
  id: "margem",
  rotulo: "Margem de lucro desejada (obrigatório)",
  dica: "Percentual do preço de venda que fica como lucro. Margem de 20% sobre R$ 100,00 de custo dá R$ 125,00, e não R$ 120,00.",
};

interface RatesFieldsetProps extends FieldHandlers {
  campos: CalculatorState["campos"];
  fields: Record<FieldName, FieldParse>;
}

/** Grupo "Margem e taxas sobre a venda" (contracts/ui.md). */
export function RatesFieldset({
  campos,
  fields,
  onDigitar,
  onSair,
  onPausa,
}: RatesFieldsetProps) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-2 text-lg font-semibold text-brand-900">
        Margem e taxas sobre a venda
      </legend>
      <MoneyField
        id={MARGEM.id}
        rotulo={MARGEM.rotulo}
        dica={MARGEM.dica}
        unidade="%"
        obrigatorio
        texto={campos.margem.texto}
        interpretacao={fields.margem}
        podeMostrarErro={campos.margem.podeMostrarErro}
        enterKeyHint="next"
        onDigitar={(texto) => onDigitar("margem", texto)}
        onSair={() => onSair("margem", MARGEM.rotulo)}
        onPausa={() => onPausa("margem")}
      />
    </fieldset>
  );
}
