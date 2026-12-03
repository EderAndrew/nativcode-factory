import { parseMoney, parsePercent } from "./parse";
import type {
  CostField,
  FieldName,
  FieldParse,
  PricingInput,
  PricingResult,
  RawInputs,
} from "./types";

/** 100% em centésimos de ponto percentual. */
const CEM_POR_CENTO = 10_000n;
/** R$ 100.000.000,00, o maior preço sugerido (FR-022). */
const MAX_PRECO = 10_000_000_000n;

const CUSTOS: readonly CostField[] = [
  "materiaPrima",
  "embalagem",
  "maoDeObra",
  "outrosCustos",
];

/** Divisão inteira com teto, para valores ≥ 0. */
function dividirParaCima(a: bigint, b: bigint): bigint {
  return (a + b - 1n) / b;
}

/** Divisão inteira arredondando o meio para cima, para valores ≥ 0. */
function dividirMeioParaCima(a: bigint, b: bigint): bigint {
  return (2n * a + b) / (2n * b);
}

/** Preço e composição a partir de entradas válidas (RN-004 a RN-009, research.md §5). */
export function calculatePrice(input: PricingInput): PricingResult {
  const { custoTotal, margem, taxas: percentualTaxas } = input;
  const soma = margem + percentualTaxas;
  if (soma >= CEM_POR_CENTO) return { estado: "percentuais-invalidos", soma };

  const preco = dividirParaCima(
    custoTotal * CEM_POR_CENTO,
    CEM_POR_CENTO - soma,
  );
  if (preco > MAX_PRECO) return { estado: "acima-do-limite" };

  const taxas = dividirMeioParaCima(preco * percentualTaxas, CEM_POR_CENTO);
  const lucro = preco - custoTotal - taxas;
  const margemEfetiva =
    preco === 0n ? 0n : dividirMeioParaCima(lucro * CEM_POR_CENTO, preco);

  return {
    estado: "ok",
    preco,
    custoTotal,
    taxas,
    lucro,
    margemEfetiva,
    semMargem: input.margemInformadaZero,
  };
}

function valorOuZero(campo: FieldParse): bigint {
  return campo.situacao === "valido" ? campo.valor : 0n;
}

/**
 * Custo total (C) exibido abaixo dos custos: soma dos 4 custos, com vazio valendo 0, ou
 * `null` se algum custo for inválido (FR-003).
 */
export function sumCosts(fields: Record<FieldName, FieldParse>): bigint | null {
  let total = 0n;
  for (const campo of CUSTOS) {
    const f = fields[campo];
    if (f.situacao === "valido") total += f.valor;
    else if (f.situacao !== "vazio") return null;
  }
  return total;
}

/** Os 6 textos → interpretação de cada campo e o estado do resultado. */
export function evaluate(raw: RawInputs): {
  fields: Record<FieldName, FieldParse>;
  result: PricingResult;
} {
  const fields: Record<FieldName, FieldParse> = {
    materiaPrima: parseMoney(raw.materiaPrima),
    embalagem: parseMoney(raw.embalagem),
    maoDeObra: parseMoney(raw.maoDeObra),
    outrosCustos: parseMoney(raw.outrosCustos),
    margem: parsePercent(raw.margem),
    taxas: parsePercent(raw.taxas),
  };

  const algumInvalido = Object.values(fields).some(
    (f) => f.situacao !== "valido" && f.situacao !== "vazio",
  );
  if (algumInvalido) return { fields, result: { estado: "corrigir-campos" } };

  const custos = {
    materiaPrima: valorOuZero(fields.materiaPrima),
    embalagem: valorOuZero(fields.embalagem),
    maoDeObra: valorOuZero(fields.maoDeObra),
    outrosCustos: valorOuZero(fields.outrosCustos),
  };
  // Todos os campos são válidos ou vazios aqui, então a soma existe.
  const custoTotal = sumCosts(fields) ?? 0n;
  const taxas = valorOuZero(fields.taxas);
  const margem =
    fields.margem.situacao === "valido" ? fields.margem.valor : null;

  if (margem !== null && margem + taxas >= CEM_POR_CENTO) {
    return {
      fields,
      result: { estado: "percentuais-invalidos", soma: margem + taxas },
    };
  }
  if (custoTotal === 0n)
    return { fields, result: { estado: "aguardando-custo" } };
  if (margem === null)
    return { fields, result: { estado: "aguardando-margem" } };

  return {
    fields,
    result: calculatePrice({
      custos,
      custoTotal,
      margem,
      taxas,
      margemInformadaZero: margem === 0n,
    }),
  };
}
