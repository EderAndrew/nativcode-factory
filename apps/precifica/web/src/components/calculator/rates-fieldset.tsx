"use client";

import type { FieldName, FieldParse } from "../../domain/types";
import type { FieldHandlers } from "./costs-fieldset";
import { MoneyField } from "./money-field";
import { GRADE_CAMPOS, StepLegend } from "./step-legend";
import type { CalculatorState } from "./use-calculator";

/** Campos percentuais (contracts/ui.md, "Campos"), na ordem da página. */
const PERCENTUAIS = [
  {
    campo: "margem",
    id: "margem",
    rotulo: "Margem de lucro desejada (obrigatório)",
    dica: "Percentual do preço de venda que fica como lucro. Margem de 20% sobre R$ 100,00 de custo dá R$ 125,00, e não R$ 120,00.",
    obrigatorio: true,
    enterKeyHint: "next",
  },
  {
    campo: "taxas",
    id: "taxas",
    rotulo: "Taxas sobre a venda",
    dica: "Some os percentuais cobrados sobre o preço: cartão, comissões, tributos.",
    obrigatorio: false,
    // Último campo do formulário.
    enterKeyHint: "done",
  },
] as const;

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
    <fieldset className="min-w-0">
      <StepLegend numero="02">Margem e taxas sobre a venda</StepLegend>
      <div className={GRADE_CAMPOS}>
        {PERCENTUAIS.map(
          ({ campo, id, rotulo, dica, obrigatorio, enterKeyHint }) => (
            <MoneyField
              key={campo}
              id={id}
              rotulo={rotulo}
              dica={dica}
              unidade="%"
              placeholder="0"
              obrigatorio={obrigatorio}
              texto={campos[campo].texto}
              interpretacao={fields[campo]}
              podeMostrarErro={campos[campo].podeMostrarErro}
              enterKeyHint={enterKeyHint}
              onDigitar={(texto) => onDigitar(campo, texto)}
              onSair={() => onSair(campo, rotulo)}
              onPausa={() => onPausa(campo)}
            />
          ),
        )}
      </div>
    </fieldset>
  );
}
