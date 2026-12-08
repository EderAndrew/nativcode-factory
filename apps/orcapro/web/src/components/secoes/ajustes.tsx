"use client";

import type { ReactNode } from "react";

import { resumir } from "../../domain/contas";
import {
  formatarMoeda,
  formatarPercentual,
  lerDinheiro,
  lerPercentual,
  lerQuantidade,
} from "../../domain/numeros";
import { LIMITES_TEXTO } from "../../domain/texto";
import type {
  DescontoValores,
  EstadoFormulario,
  Leitura,
  Resumo,
  TipoDesconto,
} from "../../domain/tipos";
import { Output } from "../ui/output";
import { Radio } from "../ui/opcao";
import { Campo } from "./campo";

// Seção 5 (T047; contracts/ui.md, "Seções"; FR-022–FR-026; E10–E14; data-model.md
// EstadoFormulario.ajustes.*). Os dois valores de desconto ficam guardados ao trocar o
// tipo (E12), mas só o campo do tipo escolhido aparece e conta. O resumo financeiro é
// tolerante, como a prévia: o que ainda é inválido fica de fora; a validação estrita
// (desconto maior que o subtotal, E11/E13) é a do domínio, junto ao campo.

type Ajustes = EstadoFormulario["ajustes"];
type CampoAjuste = keyof Ajustes;

const TIPOS: readonly {
  readonly valor: TipoDesconto;
  readonly rotulo: string;
}[] = [
  { valor: "nenhum", rotulo: "Sem desconto" },
  { valor: "percentual", rotulo: "Percentual" },
  { valor: "fixo", rotulo: "Valor fixo" },
];

const valido = <T,>(l: Leitura<T>): T | null =>
  l.situacao === "valido" ? l.valor : null;

/** Resumo com o que já é válido (subtotal, desconto, despesas e total). */
export function resumoFinanceiro(f: EstadoFormulario): Resumo {
  const itens = f.itens.flatMap((i) => {
    const quantidade = valido(lerQuantidade(i.quantidade));
    const valorUnitario = valido(lerDinheiro(i.valorUnitario));
    return quantidade !== null && valorUnitario !== null
      ? [{ quantidade, valorUnitario }]
      : [];
  });
  const a = f.ajustes;
  let desconto: DescontoValores = { tipo: "nenhum" };
  if (a.descontoTipo === "percentual") {
    const percentual = valido(lerPercentual(a.descontoPercentual));
    if (percentual !== null) desconto = { tipo: "percentual", percentual };
  } else if (a.descontoTipo === "fixo") {
    const valor = valido(lerDinheiro(a.descontoFixo));
    if (valor !== null) desconto = { tipo: "fixo", valor };
  }
  const despesas = valido(lerDinheiro(a.despesasValor)) ?? 0n;
  return resumir(itens, { desconto, despesas }).resumo;
}

/** Resumo da seção fechada: "Desconto 5% · total R$ 4.465,00" (FR-009). */
export function resumoAjustes(f: EstadoFormulario): string {
  const r = resumoFinanceiro(f);
  if (r.subtotal === 0n && r.despesas === 0n) return "";
  const partes: string[] = [];
  if (r.desconto > 0n)
    partes.push(
      r.descontoPercentual !== null
        ? `Desconto ${formatarPercentual(r.descontoPercentual)}%`
        : `Desconto ${formatarMoeda(r.desconto)}`,
    );
  if (r.despesas > 0n) partes.push(`Despesas ${formatarMoeda(r.despesas)}`);
  partes.push(`total ${formatarMoeda(r.total)}`);
  const texto = partes.join(" · ");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Rótulo da linha de despesas, igual ao do documento (E14). */
const rotuloDespesas = (a: Ajustes) =>
  a.despesasDescricao.trim() || "Despesas adicionais";

export function CamposAjustes({
  formulario,
  alterar,
  erroTotal,
}: {
  readonly formulario: EstadoFormulario;
  readonly alterar: (campo: CampoAjuste, valor: string) => void;
  /** Mensagem do total acima do limite, se visível. */
  readonly erroTotal?: string;
}) {
  const a = formulario.ajustes;
  const r = resumoFinanceiro(formulario);
  return (
    <div className="grid gap-5">
      <fieldset className="grid gap-3">
        <legend className="mb-1 font-medium text-texto">Desconto</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          {TIPOS.map((t) => (
            <Radio
              key={t.valor}
              name="desconto-tipo"
              value={t.valor}
              checked={a.descontoTipo === t.valor}
              onChange={() => alterar("descontoTipo", t.valor)}
            >
              {t.rotulo}
            </Radio>
          ))}
        </div>
        {a.descontoTipo === "percentual" ? (
          <Campo
            caminho="ajustes.descontoPercentual"
            rotulo="Desconto (%)"
            valor={a.descontoPercentual}
            alterar={(v) => alterar("descontoPercentual", v)}
            inputMode="decimal"
            autoComplete="off"
            className="sm:max-w-60"
          />
        ) : null}
        {a.descontoTipo === "fixo" ? (
          <Campo
            caminho="ajustes.descontoFixo"
            rotulo="Desconto (R$)"
            valor={a.descontoFixo}
            alterar={(v) => alterar("descontoFixo", v)}
            inputMode="decimal"
            prefixo="R$"
            autoComplete="off"
            className="sm:max-w-60"
          />
        ) : null}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <Campo
          caminho="ajustes.despesasDescricao"
          rotulo="Descrição das despesas (opcional)"
          valor={a.despesasDescricao}
          alterar={(v) => alterar("despesasDescricao", v)}
          limite={LIMITES_TEXTO.despesasDescricao}
          autoComplete="off"
        />
        <Campo
          caminho="ajustes.despesasValor"
          rotulo="Valor das despesas (opcional)"
          valor={a.despesasValor}
          alterar={(v) => alterar("despesasValor", v)}
          inputMode="decimal"
          prefixo="R$"
          autoComplete="off"
        />
      </div>

      {/* Resumo financeiro (FR-024): as linhas de desconto e despesas só com valor. */}
      <dl className="grid gap-2 rounded-lg bg-destaque p-4">
        <Linha id="subtotal" rotulo="Subtotal">
          {formatarMoeda(r.subtotal)}
        </Linha>
        {r.desconto > 0n ? (
          <Linha
            id="desconto"
            rotulo={
              r.descontoPercentual !== null
                ? `Desconto (${formatarPercentual(r.descontoPercentual)}%)`
                : "Desconto"
            }
          >
            – {formatarMoeda(r.desconto)}
          </Linha>
        ) : null}
        {r.despesas > 0n ? (
          <Linha id="despesas" rotulo={rotuloDespesas(a)}>
            + {formatarMoeda(r.despesas)}
          </Linha>
        ) : null}
        <Linha id="total" rotulo="Valor total" destaque>
          {formatarMoeda(r.total)}
        </Linha>
      </dl>
      {erroTotal ? (
        <p
          id="resumo-total"
          tabIndex={-1}
          className="text-sm font-medium text-erro"
        >
          {erroTotal}
        </p>
      ) : null}
    </div>
  );
}

function Linha({
  id,
  rotulo,
  destaque = false,
  children,
}: {
  readonly id: string;
  readonly rotulo: string;
  readonly destaque?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <div
      className={
        destaque
          ? "flex items-baseline justify-between gap-3 border-t border-borda pt-2 text-lg"
          : "flex items-baseline justify-between gap-3"
      }
    >
      <dt id={`financeiro-${id}-rotulo`} className="min-w-0 break-words">
        {rotulo}
      </dt>
      <dd className="whitespace-nowrap">
        <Output id={`financeiro-${id}`}>{children}</Output>
      </dd>
    </div>
  );
}
