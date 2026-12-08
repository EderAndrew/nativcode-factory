import type { Fracao } from "./tipos";

// Formatação pt-BR (RN-001; contracts/dominio.md, "Formatação"). Tudo a partir de
// inteiros, sem ponto flutuante: o agrupamento de milhar vem do `Intl` sobre `bigint`.

const NBSP = " ";
const MILHARES = new Intl.NumberFormat("pt-BR", { useGrouping: true });

function agrupar(n: bigint): string {
  return MILHARES.format(n);
}

/** Inteiro em centésimos → `1.234,56`. */
function decimal2(centesimos: bigint): string {
  const negativo = centesimos < 0n;
  const v = negativo ? -centesimos : centesimos;
  const texto = `${agrupar(v / 100n)},${(v % 100n).toString().padStart(2, "0")}`;
  return negativo ? `-${texto}` : texto;
}

/** `R$ 1.234,56`, com espaço não separável, igual ao `Intl` com `currency: "BRL"`. */
export function moeda(centavos: bigint): string {
  return `R$${NBSP}${decimal2(centavos)}`;
}

/** Centésimos de ponto percentual → `30,01%`. */
export function percentual(centesimos: bigint): string {
  return `${decimal2(centesimos)}%`;
}

/** Percentual sem casas quando é inteiro: `10%`, `4,99%`. */
export function percentualCurto(centesimos: bigint): string {
  return centesimos % 100n === 0n
    ? `${agrupar(centesimos / 100n)}%`
    : percentual(centesimos);
}

/** Centésimos de kWh → `0,75 kWh`. */
export function kwh(centesimos: bigint): string {
  return `${decimal2(centesimos)} kWh`;
}

/** `5 h 30 min`, `45 min`, `30 h`. */
export function tempo(horas: number, minutos: number): string {
  const partes: string[] = [];
  if (horas > 0) partes.push(`${agrupar(BigInt(horas))} h`);
  if (minutos > 0 || horas === 0) partes.push(`${minutos} min`);
  return partes.join(" ");
}

/** Gramas com até duas casas, sem zeros à direita: `80,5 g`, `1.250 g`. */
export function gramas(f: Fracao): string {
  // As gramas aceitam no máximo duas casas (research §4), então `f × 100` é inteiro.
  const centesimos = (f.n * 100n) / f.d;
  const inteiro = agrupar(centesimos / 100n);
  const resto = (centesimos % 100n)
    .toString()
    .padStart(2, "0")
    .replace(/0+$/, "");
  return `${inteiro}${resto ? `,${resto}` : ""} g`;
}
