"use client";

import { createContext, useContext } from "react";

// Ligação entre os campos e o estado do gerador (research §9). Cada campo é
// identificado pelo caminho do domínio (`fornecedor.nome`, `itens.<id>.quantidade`…),
// o mesmo de `ErroCampo.campo`.

export interface Formulario {
  /** Mensagem de erro visível do campo (depois de sair dele editado ou de pedir o PDF). */
  readonly erro: (caminho: string) => string | undefined;
  /** Campo editado perdeu o foco: passa a mostrar o erro, se houver. */
  readonly sair: (caminho: string) => void;
  /** Anuncia uma frase na região de status da página. */
  readonly anunciar: (mensagem: string) => void;
}

export const ContextoFormulario = createContext<Formulario | null>(null);

export function useFormulario(): Formulario {
  const contexto = useContext(ContextoFormulario);
  if (!contexto) throw new Error("Campo fora do formulário.");
  return contexto;
}

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

/**
 * `id` do elemento de cada campo: `fornecedor.nomeFantasia` → `fornecedor-nome-fantasia`,
 * `itens.<id>.valorUnitario` → `item-<id>-valor-unitario`.
 */
export function idDoCampo(caminho: string): string {
  if (caminho === "identificacao.validadeDias") return "identificacao-validade";
  const partes = caminho.split(".");
  if (partes[0] === "itens" && partes.length === 3) {
    return `item-${partes[1] ?? ""}-${kebab(partes[2] ?? "")}`;
  }
  return partes.map(kebab).join("-");
}

/** As sete seções, na ordem de FR-008 (índice 0 a 6). */
export const SECOES = [
  "fornecedor",
  "cliente",
  "identificacao",
  "itens",
  "ajustes",
  "condicoes",
  "personalizacao",
] as const;

export type IdSecao = (typeof SECOES)[number];

/**
 * Seção de um campo pelo início do caminho. `resumo.total` (total acima do limite) fica
 * na seção 4, junto aos itens, até o resumo financeiro da seção 5 existir (T047).
 */
export function secaoDoCampo(caminho: string): IdSecao {
  const grupo = caminho.split(".")[0];
  if (grupo === "resumo") return "itens";
  return SECOES.find((s) => s === grupo) ?? "fornecedor";
}
