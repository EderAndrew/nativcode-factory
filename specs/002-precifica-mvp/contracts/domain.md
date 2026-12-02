# Contrato do domínio — 002 Precifica MVP

Interface das funções puras de cálculo e validação (NFR-030). Ficam em
`apps/precifica/web/src/domain/`, sem dependência de React, do DOM ou do Next.js, e são
testadas com Vitest em ambiente Node. Os nomes abaixo são o contrato; a organização interna
dos arquivos pode variar.

Tipos em [data-model.md](../data-model.md). Dinheiro em centavos e percentuais em
centésimos de ponto percentual, ambos `bigint`.

## Funções

| Função                                | Entrada                          | Saída                                                                | Regras                          |
| ------------------------------------- | -------------------------------- | -------------------------------------------------------------------- | ------------------------------- |
| `parseMoney(text)`                    | texto digitado                   | `FieldParse` com valor em centavos                                   | RN-015, FR-022                  |
| `parsePercent(text)`                  | texto digitado                   | `FieldParse` com valor em centésimos de %                            | RN-015, RN-002/003              |
| `evaluate(raw: RawInputs)`            | os 6 textos                      | `{ fields: Record<campo, FieldParse>, result: PricingResult }`       | RN-001 a RN-011, FR-020, FR-026 |
| `calculatePrice(input: PricingInput)` | entradas válidas                 | `PricingResult` (`ok`, `percentuais-invalidos` ou `acima-do-limite`) | RN-004 a RN-009                 |
| `formatMoney(cents)`                  | centavos                         | `"R$ 1.234,56"` (espaço comum após `R$`)                             | FR-015                          |
| `formatPercent(hundredths)`           | centésimos de %                  | `"30,02%"` (sempre 2 casas)                                          | FR-010, FR-015                  |
| `buildCopyText(result, margem)`       | resultado `ok` e margem desejada | texto do [contrato de cópia](copy-text.md)                           | FR-012, NFR-026                 |

Validação com Zod (`zod/mini`): os esquemas transformam os textos de `RawInputs` em
`PricingInput` e produzem as situações de `FieldParse`; as mensagens são as de
[ui.md](ui.md).

## Garantias

- **Determinismo**: mesma entrada, mesma saída; sem `Date`, `Math.random`, `Intl` com
  variação por ambiente ou estado global.
- **Sem ponto flutuante** no caminho do cálculo (`bigint` do parse até a formatação).
- **Formatação independente de ICU**: `formatMoney` e `formatPercent` montam o texto sem
  `Intl`, para não variar entre navegadores e Node (por exemplo, espaço comum × espaço não
  separável).
- Os invariantes do estado `ok` (data-model.md) valem para toda entrada válida e são
  verificados por testes com a tabela de cenários e com combinações nos limites.

## Casos de teste obrigatórios

- Cenários de cálculo 1–12 e de entrada E1–E10 da spec, com os valores exatos.
- Limites: custo R$ 1.000.000,00 (válido) e R$ 1.000.000,01 (inválido); margem 99,99%
  com taxas 0 (válido) e M + T = 100,00% (inválido); preço exatamente R$ 100.000.000,00
  (válido) e um centavo acima (acima do limite).
- Margem efetiva: 2 casas, arredondamento meio para cima (Cenário 2: 29,9994% → 30,00%).
- Preço exato sem teto indevido (Cenários 1 e 4: 125,00, não 125,01) e teto quando há resto
  (Cenário 8: 14,2857… → 14,29).
- Prioridade de estados de `PricingResult` (data-model.md).
