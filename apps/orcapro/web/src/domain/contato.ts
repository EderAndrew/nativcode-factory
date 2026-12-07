import { caractereSuportado } from "./caracteres";
import type { Leitura } from "./tipos";

// Telefone/WhatsApp e e-mail (research §8; E18). Sem verificação de existência.

/** Caracteres com pontuação (research §21). */
export const LIMITE_TELEFONE = 20;
export const LIMITE_EMAIL = 100;

const PONTUACAO_TELEFONE = /[\s().\-+\u00a0]/g;

/**
 * Só dígitos (DDD + número, 10 ou 11), aceitando o prefixo `55` (com ou sem `+`).
 * DDD de 11 a 99; com 11 dígitos, o número começa com 9.
 */
export function lerTelefone(texto: string): Leitura<string> {
  const limpo = texto.trim();
  if (limpo === "") return { situacao: "vazio" };
  if ([...limpo].length > LIMITE_TELEFONE) {
    return {
      situacao: "invalido",
      erro: "limite",
      detalhe: String(LIMITE_TELEFONE),
    };
  }
  let digitos = limpo.replace(PONTUACAO_TELEFONE, "");
  if (!/^\d+$/.test(digitos)) return { situacao: "invalido", erro: "formato" };
  if (
    (digitos.length === 12 || digitos.length === 13) &&
    digitos.startsWith("55")
  ) {
    digitos = digitos.slice(2);
  }
  const ddd = Number(digitos.slice(0, 2));
  const valido =
    (digitos.length === 10 || (digitos.length === 11 && digitos[2] === "9")) &&
    ddd >= 11;
  return valido
    ? { situacao: "valido", valor: digitos }
    : { situacao: "invalido", erro: "formato" };
}

/** `(11) 99999-1234` ou `(11) 3333-4444`. */
export function formatarTelefone(digitos: string): string {
  const ddd = digitos.slice(0, 2);
  const numero = digitos.slice(2);
  const corte = numero.length - 4;
  return `(${ddd}) ${numero.slice(0, corte)}-${numero.slice(corte)}`;
}

/** Uma `@`, domínio com ponto, sem espaços. */
const EMAIL = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

export function lerEmail(texto: string): Leitura<string> {
  const limpo = texto.trim();
  if (limpo === "") return { situacao: "vazio" };
  if ([...limpo].length > LIMITE_EMAIL) {
    return {
      situacao: "invalido",
      erro: "limite",
      detalhe: String(LIMITE_EMAIL),
    };
  }
  if (!EMAIL.test(limpo)) return { situacao: "invalido", erro: "formato" };
  const fora = [...limpo].find(
    (c) => !caractereSuportado(c.codePointAt(0) ?? 0),
  );
  if (fora !== undefined) {
    return { situacao: "invalido", erro: "caractere", detalhe: fora };
  }
  return { situacao: "valido", valor: limpo };
}
