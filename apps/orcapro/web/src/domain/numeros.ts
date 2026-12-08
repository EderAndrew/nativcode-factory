import type { Centavos, Centesimos, Leitura, Milesimos } from "./tipos";

// Dinheiro, quantidade e percentual (spec "Regras de entrada numérica", E3, E4, E7;
// research §6). Reescrito no OrçaPro a partir da convenção do ReciboJá (NFR-024), mais
// quantidade e percentual. Nada passa por ponto flutuante.

/** R$ 99.999.999,99 por valor digitado (unitário, desconto fixo, despesas). */
export const DINHEIRO_MAXIMO: Centavos = 9_999_999_999n;
/** R$ 999.999.999,99 no total do orçamento. */
export const TOTAL_MAXIMO: Centavos = 99_999_999_999n;
/** 999.999,999. */
export const QUANTIDADE_MAXIMA: Milesimos = 999_999_999n;
/** 100,00%. */
export const PERCENTUAL_MAXIMO: Centesimos = 10_000n;

const ESPACOS = /^[\s\u00a0\u202f]+|[\s\u00a0\u202f]+$/g;

/** `10`, `10,5`, `10.50`: dígitos e, no máximo, um separador com 1 ou 2 casas. */
const DINHEIRO_SIMPLES = /^(\d+)(?:[.,](\d{1,2}))?$/;
/** `1.234,56`: milhar com ponto e vírgula decimal obrigatória. */
const DINHEIRO_MILHAR = /^(\d{1,3}(?:\.\d{3})+),(\d{1,2})$/;

/** Quantidade: até 3 casas, sem milhar. */
const QUANTIDADE = /^(\d+)(?:[.,](\d{1,3}))?$/;
/** `1.000`, `12.500`: ponto com 3 casas depois de um inteiro diferente de zero pode ser milhar. */
const QUANTIDADE_AMBIGUA = /^[1-9]\d{0,2}\.\d{3}$/;

/** Percentual: até 2 casas. */
const PERCENTUAL = /^(\d+)(?:[.,](\d{1,2}))?$/;

function semEspacos(texto: string): string {
  return texto.replace(ESPACOS, "");
}

/** Inteiro e casas decimais → unidades com `casas` dígitos de fração. */
function paraInteiro(inteiro: string, fracao: string, casas: number): bigint {
  return (
    BigInt(inteiro.replaceAll(".", "")) * 10n ** BigInt(casas) +
    BigInt(fracao.padEnd(casas, "0") || "0")
  );
}

/** Valor em reais → centavos. Zero é aceito (item cortesia, E3). */
export function lerDinheiro(texto: string): Leitura<Centavos> {
  let limpo = semEspacos(texto);
  if (limpo.startsWith("R$")) limpo = semEspacos(limpo.slice(2));
  if (limpo === "") return { situacao: "vazio" };

  const casamento = DINHEIRO_SIMPLES.exec(limpo) ?? DINHEIRO_MILHAR.exec(limpo);
  if (!casamento) return { situacao: "invalido", erro: "formato" };
  const valor = paraInteiro(casamento[1] ?? "0", casamento[2] ?? "", 2);
  if (valor > DINHEIRO_MAXIMO) return { situacao: "invalido", erro: "faixa" };
  return { situacao: "valido", valor };
}

/** Quantidade → milésimos, de 0,001 a 999.999,999, sem arredondar (E4). */
export function lerQuantidade(texto: string): Leitura<Milesimos> {
  const limpo = semEspacos(texto);
  if (limpo === "") return { situacao: "vazio" };
  const casamento = QUANTIDADE.exec(limpo);
  if (!casamento || QUANTIDADE_AMBIGUA.test(limpo)) {
    return { situacao: "invalido", erro: "formato" };
  }
  const valor = paraInteiro(casamento[1] ?? "0", casamento[2] ?? "", 3);
  if (valor === 0n || valor > QUANTIDADE_MAXIMA) {
    return { situacao: "invalido", erro: "faixa" };
  }
  return { situacao: "valido", valor };
}

/** Percentual → centésimos de ponto, de 0 a 100 com até 2 casas. */
export function lerPercentual(texto: string): Leitura<Centesimos> {
  const limpo = semEspacos(texto);
  if (limpo === "") return { situacao: "vazio" };
  const casamento = PERCENTUAL.exec(limpo);
  if (!casamento) return { situacao: "invalido", erro: "formato" };
  const valor = paraInteiro(casamento[1] ?? "0", casamento[2] ?? "", 2);
  if (valor > PERCENTUAL_MAXIMO) return { situacao: "invalido", erro: "faixa" };
  return { situacao: "valido", valor };
}

// ---------------------------------------------------------------------------
// Exibição

const MILHAR = new Intl.NumberFormat("pt-BR", { useGrouping: true });

/** Parte inteira e fração de `valor` com `casas` dígitos de fração. */
function partes(valor: bigint, casas: number): [bigint, string] {
  const divisor = 10n ** BigInt(casas);
  return [valor / divisor, (valor % divisor).toString().padStart(casas, "0")];
}

/** Fração sem zeros à direita ("500" → "5"; "000" → ""). */
const semZerosFinais = (fracao: string) => fracao.replace(/0+$/, "");

/**
 * "R$ 1.234,56" igual ao `Intl.NumberFormat('pt-BR', { style: 'currency', currency:
 * 'BRL' })`, com espaço não separável depois de "R$", sem passar por ponto flutuante.
 */
export function formatarMoeda(valor: Centavos): string {
  const [inteiro, centavos] = partes(valor, 2);
  return `R$\u00a0${MILHAR.format(inteiro)},${centavos}`;
}

/** "2,5 m²", "1 un", "1.500 h": sem zeros à direita, com milhar na exibição. */
export function formatarQuantidade(valor: Milesimos, unidade: string): string {
  const [inteiro, fracao] = partes(valor, 3);
  const casas = semZerosFinais(fracao);
  const numero = `${MILHAR.format(inteiro)}${casas ? `,${casas}` : ""}`;
  return unidade ? `${numero} ${unidade}` : numero;
}

/** "5", "7,25", "7,5" (sem o símbolo %). */
export function formatarPercentual(valor: Centesimos): string {
  const [inteiro, fracao] = partes(valor, 2);
  const casas = semZerosFinais(fracao);
  return `${inteiro}${casas ? `,${casas}` : ""}`;
}

// ---------------------------------------------------------------------------
// Texto canônico do arquivo (contracts/arquivo.md) e volta para o formulário

/** "3500.00": ponto decimal, exatamente 2 casas, sem milhar. */
export function dinheiroCanonico(valor: Centavos): string {
  const [inteiro, centavos] = partes(valor, 2);
  return `${inteiro}.${centavos}`;
}

/** "2.5": ponto decimal, até 3 casas, sem zeros à direita. */
export function quantidadeCanonica(valor: Milesimos): string {
  const [inteiro, fracao] = partes(valor, 3);
  const casas = semZerosFinais(fracao);
  return casas ? `${inteiro}.${casas}` : `${inteiro}`;
}

/** "7.25", "5": ponto decimal, até 2 casas, sem zeros à direita. */
export function percentualCanonico(valor: Centesimos): string {
  const [inteiro, fracao] = partes(valor, 2);
  const casas = semZerosFinais(fracao);
  return casas ? `${inteiro}.${casas}` : `${inteiro}`;
}

const INTEIRO_CANONICO = "(0|[1-9]\\d*)";
const DINHEIRO_CANONICO = new RegExp(`^${INTEIRO_CANONICO}\\.(\\d{2})$`);
const QUANTIDADE_CANONICA = new RegExp(
  `^${INTEIRO_CANONICO}(?:\\.(\\d{0,2}[1-9]))?$`,
);
const PERCENTUAL_CANONICO = new RegExp(
  `^${INTEIRO_CANONICO}(?:\\.(\\d?[1-9]))?$`,
);

/** Lê "3500.00"; `null` fora do formato canônico ou da faixa. */
export function lerDinheiroCanonico(texto: string): Centavos | null {
  const c = DINHEIRO_CANONICO.exec(texto);
  if (!c) return null;
  const valor = paraInteiro(c[1] ?? "0", c[2] ?? "", 2);
  return valor <= DINHEIRO_MAXIMO ? valor : null;
}

/** Lê "2.5"; `null` fora do formato canônico ou da faixa. */
export function lerQuantidadeCanonica(texto: string): Milesimos | null {
  const c = QUANTIDADE_CANONICA.exec(texto);
  if (!c) return null;
  const valor = paraInteiro(c[1] ?? "0", c[2] ?? "", 3);
  return valor > 0n && valor <= QUANTIDADE_MAXIMA ? valor : null;
}

/** Lê "7.25"; `null` fora do formato canônico ou da faixa. */
export function lerPercentualCanonico(texto: string): Centesimos | null {
  const c = PERCENTUAL_CANONICO.exec(texto);
  if (!c) return null;
  const valor = paraInteiro(c[1] ?? "0", c[2] ?? "", 2);
  return valor <= PERCENTUAL_MAXIMO ? valor : null;
}

/** "3.500,00": texto do campo do formulário, lido de volta por `lerDinheiro`. */
export function dinheiroParaEntrada(valor: Centavos): string {
  const [inteiro, centavos] = partes(valor, 2);
  return `${MILHAR.format(inteiro)},${centavos}`;
}

/** "2,5", "1500": texto do campo do formulário (sem milhar), lido por `lerQuantidade`. */
export function quantidadeParaEntrada(valor: Milesimos): string {
  return quantidadeCanonica(valor).replace(".", ",");
}

/** "7,25": texto do campo do formulário, lido por `lerPercentual`. */
export function percentualParaEntrada(valor: Centesimos): string {
  return percentualCanonico(valor).replace(".", ",");
}
