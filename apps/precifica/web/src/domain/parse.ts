import * as z from "zod/mini";

import { FIELD_MESSAGES, LIMIT_MESSAGES } from "./messages";
import type { FieldErrorKind, FieldParse } from "./types";

/** Texto máximo, depois de remover os espaços nas pontas (research.md §6). */
const MAX_CARACTERES = 20;
/** R$ 1.000.000,00 por custo. */
const MAX_CUSTO = 100_000_000n;
/** Percentuais de 0,00 a 99,99. */
const MAX_PERCENTUAL = 9_999n;

const SEPARADOR = /[.,]/;
const NUMERO = /^[0-9]+(?:[.,][0-9]+)?$/;

/** "1234,5" → 123450n. Só para textos que já passaram pelas verificações de formato. */
function paraCentesimos(texto: string): bigint {
  const [inteiro = "0", casas = ""] = texto.split(SEPARADOR);
  return BigInt(inteiro) * 100n + BigInt(casas.padEnd(2, "0"));
}

/** Uma verificação da RN-015: se falha, para as seguintes e marca a situação. */
function etapa(
  situacao: FieldErrorKind,
  valido: (texto: string) => boolean,
  mensagem: string,
) {
  return z.refine<string>(valido, {
    error: mensagem,
    abort: true,
    params: { situacao },
  });
}

/** Verificações na ordem da RN-015 (data-model.md, `FieldParse`). */
function esquema(maximo: bigint, mensagemLimite: string) {
  return z.pipe(
    z.string().check(
      etapa(
        "muito-longo",
        (t) => t.length <= MAX_CARACTERES,
        FIELD_MESSAGES["muito-longo"],
      ),
      etapa("negativo", (t) => !t.startsWith("-"), FIELD_MESSAGES.negativo),
      etapa(
        "separadores",
        (t) => t.split(SEPARADOR).length <= 2,
        FIELD_MESSAGES.separadores,
      ),
      etapa(
        "nao-numerico",
        (t) => NUMERO.test(t),
        FIELD_MESSAGES["nao-numerico"],
      ),
      etapa(
        "casas",
        (t) => (t.split(SEPARADOR)[1]?.length ?? 0) <= 2,
        FIELD_MESSAGES.casas,
      ),
      etapa("limite", (t) => paraCentesimos(t) <= maximo, mensagemLimite),
    ),
    z.transform(paraCentesimos),
  );
}

const dinheiro = esquema(MAX_CUSTO, LIMIT_MESSAGES.custo);
const percentual = esquema(MAX_PERCENTUAL, LIMIT_MESSAGES.percentual);

function interpretar(schema: typeof dinheiro, texto: string): FieldParse {
  const limpo = texto.trim();
  if (limpo === "") return { situacao: "vazio" };

  const resultado = schema.safeParse(limpo);
  if (resultado.success) return { situacao: "valido", valor: resultado.data };

  const [problema] = resultado.error.issues;
  if (problema?.code !== "custom") {
    throw new Error("Verificação de campo sem situação definida.");
  }
  return {
    situacao: problema.params?.["situacao"] as FieldErrorKind,
    mensagem: problema.message,
  };
}

/** Texto de um custo → centavos (RN-015, FR-022). */
export function parseMoney(texto: string): FieldParse {
  return interpretar(dinheiro, texto);
}

/** Texto de um percentual → centésimos de ponto percentual (RN-015, RN-002/003). */
export function parsePercent(texto: string): FieldParse {
  return interpretar(percentual, texto);
}
