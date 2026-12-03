// Validação dos campos do formulário, a fronteira confiável (data-model.md,
// "Mensagem de contato"; research.md §6). O navegador repete os mesmos limites só para a
// experiência do visitante.
import { z } from "zod";

export const LIMITES = {
  email: { max: 254 },
  titulo: { min: 3, max: 120 },
  mensagem: { min: 10, max: 5000 },
} as const;

export type Campo = "email" | "titulo" | "mensagem";

export interface DadosDaMensagem {
  email: string;
  titulo: string;
  mensagem: string;
}

export type ResultadoDaValidacao =
  { ok: true; dados: DadosDaMensagem } | { ok: false; campos: Campo[] };

const CONTROLE = /\p{Cc}/u;
// Na mensagem, só a quebra de linha é permitida (CRLF do envio do formulário vira LF).
const CONTROLE_EXCETO_LF = /[^\P{Cc}\n]/u;

const comprimento = (texto: string) => [...texto].length;

const texto = (min: number, max: number, controle: RegExp) =>
  z
    .string()
    .refine((valor) => comprimento(valor) >= min && comprimento(valor) <= max)
    .refine((valor) => !controle.test(valor));

const esquema = z.object({
  email: z
    .string()
    .refine((valor) => !CONTROLE.test(valor))
    .pipe(z.email().max(LIMITES.email.max)),
  titulo: texto(LIMITES.titulo.min, LIMITES.titulo.max, CONTROLE),
  mensagem: texto(
    LIMITES.mensagem.min,
    LIMITES.mensagem.max,
    CONTROLE_EXCETO_LF,
  ),
});

const ORDEM: Campo[] = ["email", "titulo", "mensagem"];

export function validarMensagem(
  entrada: Record<string, string | undefined>,
): ResultadoDaValidacao {
  const resultado = esquema.safeParse({
    email: (entrada.email ?? "").trim(),
    titulo: (entrada.titulo ?? "").trim(),
    mensagem: (entrada.mensagem ?? "").replace(/\r\n?/g, "\n").trim(),
  });
  if (resultado.success) return { ok: true, dados: resultado.data };
  const comErro = new Set(resultado.error.issues.map((issue) => issue.path[0]));
  return { ok: false, campos: ORDEM.filter((campo) => comErro.has(campo)) };
}
