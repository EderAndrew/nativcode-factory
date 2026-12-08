"use client";

import {
  formatarData,
  lerData,
  lerValidade,
  vencimento,
} from "../../domain/datas";
import { LIMITES_TEXTO } from "../../domain/texto";
import type { EstadoFormulario } from "../../domain/tipos";
import { Label } from "../ui/label";
import { Output } from "../ui/output";
import { Campo } from "./campo";

// Seção 3 (contracts/ui.md, "Seções"; FR-014; data-model.md
// EstadoFormulario.identificacao.*). O vencimento é calculado e somente leitura, num
// `<output>` ligado à emissão e à validade (E15).

type Identificacao = EstadoFormulario["identificacao"];

/** Vencimento `dd/mm/aaaa`, ou `null` com emissão ou validade inválida. */
export function vencimentoFormatado(id: Identificacao): string | null {
  const emissao = lerData(id.emissao);
  const dias = lerValidade(id.validadeDias);
  if (emissao.situacao !== "valido" || dias.situacao !== "valido") return null;
  return formatarData(vencimento(emissao.valor, dias.valor));
}

/** Resumo da seção fechada: "Nº ORC-001 · válido até 21/12/2026" (FR-009). */
export function resumoIdentificacao(id: Identificacao): string {
  const numero = id.numero.trim();
  const ate = vencimentoFormatado(id);
  const partes = [numero ? `Nº ${numero}` : "", ate ? `válido até ${ate}` : ""];
  const texto = partes.filter(Boolean).join(" · ");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function CamposIdentificacao({
  dados,
  alterar,
}: {
  readonly dados: Identificacao;
  readonly alterar: (campo: keyof Identificacao, valor: string) => void;
}) {
  const ate = vencimentoFormatado(dados);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Campo
        caminho="identificacao.numero"
        rotulo="Número do orçamento (opcional)"
        valor={dados.numero}
        alterar={(v) => alterar("numero", v)}
        limite={LIMITES_TEXTO.numero}
        autoComplete="off"
      />
      <Campo
        caminho="identificacao.titulo"
        rotulo="Título da proposta (opcional)"
        valor={dados.titulo}
        alterar={(v) => alterar("titulo", v)}
        limite={LIMITES_TEXTO.titulo}
        autoComplete="off"
      />
      <Campo
        caminho="identificacao.emissao"
        rotulo="Data de emissão"
        valor={dados.emissao}
        alterar={(v) => alterar("emissao", v)}
        obrigatorio
        tipo="date"
      />
      <Campo
        caminho="identificacao.validadeDias"
        rotulo="Validade (dias)"
        valor={dados.validadeDias}
        alterar={(v) => alterar("validadeDias", v)}
        obrigatorio
        inputMode="numeric"
        autoComplete="off"
      />
      <div className="grid content-start gap-1.5">
        <Label htmlFor="identificacao-vencimento">Vencimento</Label>
        <Output
          id="identificacao-vencimento"
          htmlFor="identificacao-emissao identificacao-validade"
          className="flex min-h-12 items-center"
        >
          {ate ?? "—"}
        </Output>
      </div>
    </div>
  );
}
