import type { Centavos } from "./tipos";
import { VALOR_MAXIMO } from "./valor";

// Valor por extenso (spec "Regras do valor por extenso"; research §5). Função pura,
// sem dependência nem serviço externo (FR-027).

const UNIDADES = [
  "",
  "um",
  "dois",
  "três",
  "quatro",
  "cinco",
  "seis",
  "sete",
  "oito",
  "nove",
  "dez",
  "onze",
  "doze",
  "treze",
  "catorze",
  "quinze",
  "dezesseis",
  "dezessete",
  "dezoito",
  "dezenove",
];
const DEZENAS = [
  "",
  "",
  "vinte",
  "trinta",
  "quarenta",
  "cinquenta",
  "sessenta",
  "setenta",
  "oitenta",
  "noventa",
];
const CENTENAS = [
  "",
  "cento",
  "duzentos",
  "trezentos",
  "quatrocentos",
  "quinhentos",
  "seiscentos",
  "setecentos",
  "oitocentos",
  "novecentos",
];

/** 1–999 por extenso; "cem" só para 100 exato (regra 4). */
function ate999(n: number): string {
  if (n === 100) return "cem";
  const partes: string[] = [];
  const centena = Math.floor(n / 100);
  const resto = n % 100;
  if (centena > 0) partes.push(CENTENAS[centena] ?? "");
  if (resto > 0 && resto < 20) partes.push(UNIDADES[resto] ?? "");
  if (resto >= 20) {
    const dezena = DEZENAS[Math.floor(resto / 10)] ?? "";
    const unidade = resto % 10;
    partes.push(unidade > 0 ? `${dezena} e ${UNIDADES[unidade]}` : dezena);
  }
  return partes.join(" e ");
}

/** Parte inteira (1 a 999.999.999) com "real"/"reais" e o "de" dos milhões exatos. */
function reais(n: number): string {
  const milhoes = Math.floor(n / 1_000_000);
  const milhares = Math.floor(n / 1000) % 1000;
  const unidades = n % 1000;

  const grupos: { texto: string; valor: number }[] = [];
  if (milhoes > 0) {
    grupos.push({
      texto: `${ate999(milhoes)} ${milhoes === 1 ? "milhão" : "milhões"}`,
      valor: milhoes,
    });
  }
  if (milhares > 0) {
    grupos.push({
      texto: milhares === 1 ? "mil" : `${ate999(milhares)} mil`,
      valor: milhares,
    });
  }
  if (unidades > 0) grupos.push({ texto: ate999(unidades), valor: unidades });

  // Regra 5: "e" antes do último grupo quando ele é menor que 100 ou centena exata.
  const texto = grupos
    .map((grupo, i) => {
      if (i === 0) return grupo.texto;
      const ultimo = i === grupos.length - 1;
      const comE = ultimo && (grupo.valor < 100 || grupo.valor % 100 === 0);
      return `${comE ? " e " : " "}${grupo.texto}`;
    })
    .join("");

  // Regra 3: "de" quando a parte inteira é um número exato de milhões.
  const milhoesExatos = milhoes > 0 && milhares === 0 && unidades === 0;
  const moeda = n === 1 ? "real" : "reais";
  return `${texto}${milhoesExatos ? " de" : ""} ${moeda}`;
}

/**
 * Valor por extenso em pt-BR. `"maiuscula"` (padrão) quando aparece sozinho;
 * `"minuscula"` dentro da declaração (regra 6).
 */
export function valorPorExtenso(
  valor: Centavos,
  inicial: "maiuscula" | "minuscula" = "maiuscula",
): string {
  if (valor < 1n || valor > VALOR_MAXIMO) {
    throw new RangeError("Valor fora da faixa de R$ 0,01 a R$ 999.999.999,99.");
  }
  const inteiro = Number(valor / 100n);
  const centavos = Number(valor % 100n);

  const partes: string[] = [];
  if (inteiro > 0) partes.push(reais(inteiro));
  if (centavos > 0) {
    partes.push(
      `${ate999(centavos)} ${centavos === 1 ? "centavo" : "centavos"}`,
    );
  }
  const texto = partes.join(" e ");
  return inicial === "maiuscula"
    ? `${texto.charAt(0).toLocaleUpperCase("pt-BR")}${texto.slice(1)}`
    : texto;
}
