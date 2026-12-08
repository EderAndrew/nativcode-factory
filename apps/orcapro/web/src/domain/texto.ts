import { caractereSuportado } from "./caracteres";
import type { Leitura } from "./tipos";

// Campos de texto livre (research §21, §23; E8, E19, E20). O texto nunca vira HTML: a
// leitura só limpa, mede e confere se a fonte do documento sabe desenhá-lo.

export interface LimiteTexto {
  /** Máximo de caracteres (pontos de código, depois da limpeza). */
  readonly caracteres: number;
  /** Máximo de linhas; definido só nos campos de várias linhas. */
  readonly linhas?: number;
}

/** research §21. */
export const LIMITES_TEXTO = {
  nome: { caracteres: 120 },
  nomeFantasia: { caracteres: 80 },
  endereco: { caracteres: 200, linhas: 3 },
  numero: { caracteres: 20 },
  titulo: { caracteres: 120 },
  descricao: { caracteres: 300, linhas: 6 },
  unidade: { caracteres: 12 },
  despesasDescricao: { caracteres: 60 },
  condicao: { caracteres: 1000, linhas: 15 },
  observacoes: { caracteres: 2000, linhas: 30 },
} as const satisfies Record<string, LimiteTexto>;

// Controles C0 e C1 e DEL, exceto tabulação e quebra de linha (tratados à parte).
// eslint-disable-next-line no-control-regex -- remover controles é o objetivo (research §23)
const CONTROLES = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g;
const ESPACOS_NAS_PONTAS = /^[\s\u00a0\u202f]+|[\s\u00a0\u202f]+$/g;

/** Texto limpo: NFC, `\n` como quebra, sem controles, sem espaços nas pontas. */
export function lerTexto(texto: string, limite: LimiteTexto): Leitura<string> {
  let limpo = texto
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .replace(CONTROLES, "");
  if (limite.linhas === undefined) limpo = limpo.replace(/\n/g, " ");
  limpo = limpo.replace(ESPACOS_NAS_PONTAS, "");
  if (limpo === "") return { situacao: "vazio" };

  const pontos = [...limpo];
  if (pontos.length > limite.caracteres) {
    return {
      situacao: "invalido",
      erro: "limite",
      detalhe: String(limite.caracteres),
    };
  }
  if (limite.linhas !== undefined && limpo.split("\n").length > limite.linhas) {
    return {
      situacao: "invalido",
      erro: "limite",
      detalhe: `${limite.linhas} linhas`,
    };
  }
  const fora = pontos.find(
    (c) => c !== "\n" && !caractereSuportado(c.codePointAt(0) ?? 0),
  );
  if (fora !== undefined) {
    return { situacao: "invalido", erro: "caractere", detalhe: fora };
  }
  return { situacao: "valido", valor: limpo };
}
