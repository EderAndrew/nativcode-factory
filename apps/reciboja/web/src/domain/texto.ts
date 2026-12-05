import { caractereSuportado } from "./caracteres";
import type { Campo } from "./tipos";

// Campos de texto livre (research §8; E9, E11, E12, E16, E20). O texto nunca vira
// HTML: a interpretação só limpa, mede e confere se a fonte do documento o desenha.

export interface OpcoesTexto {
  /** Preserva quebras de linha (só a descrição). */
  readonly multilinha?: boolean;
  /** Máximo de linhas quando `multilinha`. */
  readonly maxLinhas?: number;
}

// Controles C0 e C1 e DEL, exceto tab e quebra de linha (tratados à parte).
// eslint-disable-next-line no-control-regex -- remover controles é o objetivo (E11)
const CONTROLES = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g;
const ESPACOS_NAS_PONTAS = /^[\s\u00a0\u202f]+|[\s\u00a0\u202f]+$/g;

export function interpretarTexto(
  texto: string,
  limite: number,
  opcoes: OpcoesTexto = {},
): Campo<string> {
  let limpo = texto
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .replace(CONTROLES, "");
  if (!opcoes.multilinha) limpo = limpo.replace(/\n/g, " ");
  limpo = limpo.replace(ESPACOS_NAS_PONTAS, "");

  if (limpo === "") return { situacao: "vazio" };

  const pontos = [...limpo];
  if (pontos.length > limite) {
    return {
      situacao: "invalido",
      erro: "muito-longo",
      detalhe: String(limite),
    };
  }
  if (
    opcoes.multilinha &&
    opcoes.maxLinhas !== undefined &&
    limpo.split("\n").length > opcoes.maxLinhas
  ) {
    return {
      situacao: "invalido",
      erro: "linhas-demais",
      detalhe: String(opcoes.maxLinhas),
    };
  }
  const naoSuportado = pontos.find(
    (c) => c !== "\n" && !caractereSuportado(c.codePointAt(0) ?? 0),
  );
  if (naoSuportado !== undefined) {
    return {
      situacao: "invalido",
      erro: "caractere-nao-suportado",
      detalhe: naoSuportado,
    };
  }
  return { situacao: "valido", valor: limpo };
}
