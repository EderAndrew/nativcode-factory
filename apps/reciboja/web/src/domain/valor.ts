import type { Campo, Centavos } from "./tipos";

// Valor recebido (spec "Regras de entrada monetária", E1–E6; research §5).
// Reescrito no ReciboJá (NFR-024): mesma convenção do Precifica, mais o formato
// brasileiro completo com milhar para valores colados.

/** R$ 999.999.999,99 (FR-011). */
export const VALOR_MAXIMO: Centavos = 99_999_999_999n;

/** Espaços comuns e não separáveis que vêm de valores colados. */
const ESPACOS = /^[\s\u00a0\u202f]+|[\s\u00a0\u202f]+$/g;

/** `10`, `10,5`, `10.50`: dígitos e, no máximo, um separador com 1 ou 2 casas. */
const SIMPLES = /^(\d+)(?:[.,](\d{1,2}))?$/;
/** `1.234,56`, `1.000.000,0`: milhar com ponto e vírgula decimal obrigatória. */
const COM_MILHAR = /^(\d{1,3}(?:\.\d{3})+),(\d{1,2})$/;
/** `1.234`, `1.000.000`: ponto como milhar sem centavos — não dá para saber. */
const MILHAR_SEM_CENTAVOS = /^\d{1,3}(?:\.\d{3})+$/;
/** `1,234.56`: formato americano. */
const AMERICANO = /^\d{1,3}(?:,\d{3})+\.\d+$/;
/** Mais de duas casas depois do separador decimal. */
const MUITAS_CASAS = /^(?:\d+[.,]\d{3,}|\d{1,3}(?:\.\d{3})+,\d{3,})$/;

function limpar(texto: string): string {
  const semEspacos = texto.replace(ESPACOS, "");
  const semPrefixo = semEspacos.startsWith("R$")
    ? semEspacos.slice(2)
    : semEspacos;
  return semPrefixo.replace(ESPACOS, "");
}

function paraCentavos(inteiro: string, casas = ""): Centavos {
  return (
    BigInt(inteiro.replaceAll(".", "")) * 100n + BigInt(casas.padEnd(2, "0"))
  );
}

export function interpretarValor(texto: string): Campo<Centavos> {
  const limpo = limpar(texto);
  if (limpo === "") return { situacao: "vazio" };

  const casamento = SIMPLES.exec(limpo) ?? COM_MILHAR.exec(limpo);
  if (!casamento) {
    if (MILHAR_SEM_CENTAVOS.test(limpo) || AMERICANO.test(limpo)) {
      return { situacao: "invalido", erro: "valor-ambiguo" };
    }
    if (MUITAS_CASAS.test(limpo)) {
      return { situacao: "invalido", erro: "valor-casas" };
    }
    return { situacao: "invalido", erro: "valor-formato" };
  }

  const valor = paraCentavos(casamento[1] ?? "", casamento[2]);
  if (valor === 0n) return { situacao: "invalido", erro: "valor-zero" };
  if (valor > VALOR_MAXIMO)
    return { situacao: "invalido", erro: "valor-limite" };
  return { situacao: "valido", valor };
}

const MILHAR = new Intl.NumberFormat("pt-BR", { useGrouping: true });

/**
 * `R$ 1.234,56`, com espaço não separável depois de `R$` (o valor nunca quebra entre
 * o símbolo e o número). Formata o inteiro e os centavos separadamente, sem passar por
 * número de ponto flutuante.
 */
export function formatarValor(valor: Centavos): string {
  const inteiro = MILHAR.format(valor / 100n);
  const centavos = (valor % 100n).toString().padStart(2, "0");
  return `R$\u00a0${inteiro},${centavos}`;
}
