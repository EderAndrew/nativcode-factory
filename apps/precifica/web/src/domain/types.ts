/**
 * Tipos do domínio (data-model.md). Dinheiro em centavos e percentuais em centésimos de
 * ponto percentual (30,02% = 3002n), sempre `bigint`.
 */

export type CostField =
  "materiaPrima" | "embalagem" | "maoDeObra" | "outrosCustos";
export type FieldName = CostField | "margem" | "taxas";

/** Texto exatamente como digitado, um por campo. */
export type RawInputs = Record<FieldName, string>;

/** Situações de erro, na ordem de verificação da RN-015. */
export type FieldErrorKind =
  | "muito-longo"
  | "negativo"
  | "separadores"
  | "nao-numerico"
  | "casas"
  | "limite";

export type FieldParse =
  | { situacao: "vazio" }
  | { situacao: "valido"; valor: bigint }
  | { situacao: FieldErrorKind; mensagem: string };

export interface PricingInput {
  custos: Record<CostField, bigint>;
  custoTotal: bigint;
  margem: bigint;
  taxas: bigint;
  margemInformadaZero: boolean;
}

export type PricingResult =
  | { estado: "aguardando-custo" }
  | { estado: "aguardando-margem" }
  | { estado: "corrigir-campos" }
  | { estado: "percentuais-invalidos"; soma: bigint }
  | { estado: "acima-do-limite" }
  | {
      estado: "ok";
      preco: bigint;
      custoTotal: bigint;
      taxas: bigint;
      lucro: bigint;
      margemEfetiva: bigint;
      semMargem: boolean;
    };
