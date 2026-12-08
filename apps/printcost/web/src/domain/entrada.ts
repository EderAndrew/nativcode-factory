import { comparar, fracao, ZERO } from "./fracao";
import type { CampoId, Fracao, Interpretado } from "./tipos";

export type { CampoId } from "./tipos";

// Interpretação do texto digitado (research §4; contracts/dominio.md, "Entrada"). O texto
// nunca é reescrito: a função só lê.

export type Regra = {
  /** Casas decimais máximas (0 = inteiro). */
  readonly casas: number;
  readonly minimo: { readonly valor: Fracao; readonly inclusivo: boolean };
  /** Máximo inclusivo. */
  readonly maximo: Fracao;
};

function regra(casas: number, maiorQueZero: boolean, maximo: bigint): Regra {
  return {
    casas,
    minimo: { valor: ZERO, inclusivo: !maiorQueZero },
    maximo: { n: maximo, d: 1n },
  };
}

/** Ordem dos campos na tela (contracts/ui.md). */
export const CAMPOS: readonly CampoId[] = [
  "precoRolo",
  "pesoRolo",
  "consumo",
  "horas",
  "minutos",
  "potencia",
  "tarifa",
  "valorImpressora",
  "vidaUtil",
  "maoDeObra",
  "embalagem",
  "outros",
  "margem",
  "taxas",
];

/** Limites e casas por campo: tabela de research §4. */
export const REGRAS: Readonly<Record<CampoId, Regra>> = {
  precoRolo: regra(2, false, 100_000n),
  pesoRolo: regra(2, true, 100_000n),
  consumo: regra(2, true, 100_000n),
  horas: regra(0, false, 9_999n),
  minutos: regra(0, false, 59n),
  potencia: regra(2, true, 10_000n),
  tarifa: regra(6, false, 100n),
  valorImpressora: regra(2, false, 1_000_000n),
  vidaUtil: regra(2, true, 1_000_000n),
  maoDeObra: regra(2, false, 1_000_000n),
  embalagem: regra(2, false, 1_000_000n),
  outros: regra(2, false, 1_000_000n),
  margem: {
    casas: 2,
    minimo: { valor: ZERO, inclusivo: true },
    maximo: fracao(9999n, 100n),
  },
  taxas: {
    casas: 2,
    minimo: { valor: ZERO, inclusivo: true },
    maximo: fracao(9999n, 100n),
  },
};

// Grupos de milhar com ponto, com ou sem parte decimal por vírgula: `1.000`, `2.500,00`.
const MILHAR = /^\d{1,3}(\.\d{3})+(,\d*)?$/;
const NUMERO = /^\d*[.,]?\d*$/;

export function interpretar(texto: string, r: Regra): Interpretado {
  const t = texto.trim();
  if (t === "") return { estado: "vazio" };
  if (t.startsWith("-")) return { estado: "invalido", erro: "negativo" };
  // Sem vírgula, `1.000` só é milhar onde três casas não são permitidas (na tarifa, com
  // seis casas, é o decimal 1,000).
  if (MILHAR.test(t) && (t.includes(",") || r.casas < 3))
    return { estado: "invalido", erro: "milhar" };
  if ((t.match(/[.,]/g) ?? []).length > 1)
    return { estado: "invalido", erro: "separadores" };
  if (!NUMERO.test(t)) return { estado: "invalido", erro: "nao-numerico" };

  const [inteiros = "", decimais] = t.split(/[.,]/);
  if (inteiros === "" || decimais === "")
    return { estado: "invalido", erro: "incompleto" };
  const casas = decimais?.length ?? 0;
  if (casas > r.casas) return { estado: "invalido", erro: "casas" };

  const valor = fracao(
    BigInt(inteiros + (decimais ?? "")),
    10n ** BigInt(casas),
  );
  const min = comparar(valor, r.minimo.valor);
  if (min < 0 || (min === 0 && !r.minimo.inclusivo))
    return { estado: "invalido", erro: "minimo" };
  if (comparar(valor, r.maximo) > 0)
    return { estado: "invalido", erro: "maximo" };
  return { estado: "valido", valor };
}
