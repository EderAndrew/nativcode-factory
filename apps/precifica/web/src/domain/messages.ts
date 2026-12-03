import type { FieldErrorKind } from "./types";

/** Mensagens de erro de campo (contracts/ui.md, "Mensagens de erro de campo"). */
export const FIELD_MESSAGES: Record<
  Exclude<FieldErrorKind, "limite">,
  string
> = {
  "muito-longo": "Valor muito longo. Confira o número digitado.",
  negativo: "Informe um valor igual ou maior que zero.",
  separadores:
    "Use só um separador decimal (vírgula ou ponto), sem separador de milhar. Exemplo: 1234,56.",
  "nao-numerico":
    "Digite apenas números, com vírgula ou ponto antes dos centavos. Exemplo: 10,50.",
  casas: "Use no máximo 2 casas decimais.",
};

export const LIMIT_MESSAGES = {
  custo: "O valor máximo por custo é R$ 1.000.000,00.",
  percentual: "Informe um percentual menor que 100%.",
} as const;
