"use client";

import { LIMITES_TEXTO } from "../../domain/texto";
import type { EstadoFormulario } from "../../domain/tipos";
import { Campo } from "./campo";

// Seção 6 (T047; contracts/ui.md, "Seções"; FR-027; data-model.md
// EstadoFormulario.condicoes.*): quatro áreas de texto opcionais.

type Condicoes = EstadoFormulario["condicoes"];

const CAMPOS: readonly {
  readonly campo: keyof Condicoes;
  readonly rotulo: string;
}[] = [
  { campo: "pagamento", rotulo: "Condições de pagamento" },
  { campo: "prazo", rotulo: "Prazo de entrega ou execução" },
  { campo: "garantia", rotulo: "Garantia" },
  { campo: "observacoes", rotulo: "Observações" },
];

/** Resumo da seção fechada: o começo das condições preenchidas (FR-009). */
export function resumoCondicoes(c: Condicoes): string {
  return CAMPOS.map(({ campo }) => c[campo].replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(" · ");
}

export function CamposCondicoes({
  dados,
  alterar,
}: {
  readonly dados: Condicoes;
  readonly alterar: (campo: keyof Condicoes, valor: string) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {CAMPOS.map(({ campo, rotulo }) => (
        <Campo
          key={campo}
          caminho={`condicoes.${campo}`}
          rotulo={rotulo}
          valor={dados[campo]}
          alterar={(v) => alterar(campo, v)}
          limite={
            campo === "observacoes"
              ? LIMITES_TEXTO.observacoes
              : LIMITES_TEXTO.condicao
          }
          linhas={3}
          autoComplete="off"
        />
      ))}
    </div>
  );
}
