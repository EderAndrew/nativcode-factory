"use client";

import type { ReactNode } from "react";

import { totalItem } from "../../domain/contas";
import {
  formatarMoeda,
  lerDinheiro,
  lerQuantidade,
} from "../../domain/numeros";
import { LIMITES_TEXTO } from "../../domain/texto";
import type { ItemBruto } from "../../domain/tipos";
import { Label } from "../ui/label";
import { Output } from "../ui/output";
import { Campo } from "./campo";
import { idDoCampo } from "./contexto";

// Item editável (contracts/ui.md, "Itens"; FR-016; data-model.md ItemBruto.descricao,
// ItemBruto.unidade, ItemBruto.quantidade, ItemBruto.valorUnitario). O grupo é nomeado
// pelo título "Item N". O total é calculado e somente leitura, num `<output>` ligado à
// quantidade e ao valor. Os campos empilham por consulta de contêiner: sem rolagem
// horizontal em 320 px (NFR-015).

/** Sugestões de unidade (contracts/ui.md); a pessoa pode digitar outra. */
export const UNIDADES_SUGERIDAS = [
  "un",
  "h",
  "dia",
  "mês",
  "m",
  "m²",
  "m³",
  "kg",
  "l",
  "serviço",
  "diária",
  "pacote",
] as const;
export const ID_LISTA_UNIDADES = "unidades-sugeridas";

/** Lista de sugestões, uma vez por página. */
export function ListaUnidades() {
  return (
    <datalist id={ID_LISTA_UNIDADES}>
      {UNIDADES_SUGERIDAS.map((u) => (
        <option key={u} value={u} />
      ))}
    </datalist>
  );
}

type CampoItem = Exclude<keyof ItemBruto, "id">;

/** Total do item, ou "—" enquanto quantidade ou valor não forem válidos. */
function totalFormatado(item: ItemBruto): string {
  const q = lerQuantidade(item.quantidade);
  const v = lerDinheiro(item.valorUnitario);
  if (q.situacao !== "valido" || v.situacao !== "valido") return "—";
  return formatarMoeda(totalItem(q.valor, v.valor));
}

export function Item({
  item,
  numero,
  alterar,
  acoes,
}: {
  readonly item: ItemBruto;
  /** Posição na lista, a partir de 1. */
  readonly numero: number;
  readonly alterar: (campo: CampoItem, valor: string) => void;
  /** Ações do item (mover, duplicar, remover), ao lado do título. */
  readonly acoes?: ReactNode;
}) {
  const caminho = (campo: CampoItem) => `itens.${item.id}.${campo}`;
  const idTitulo = `item-${item.id}-titulo`;
  return (
    <div
      role="group"
      aria-labelledby={idTitulo}
      className="@container grid gap-3"
    >
      <div className="flex min-h-12 items-center justify-between gap-2">
        <h3 id={idTitulo} className="font-semibold text-texto">
          Item {numero}
        </h3>
        {acoes}
      </div>
      <div className="grid gap-3 @lg:grid-cols-[1fr_1fr_1fr_auto]">
        <Campo
          caminho={caminho("descricao")}
          rotulo="Descrição"
          valor={item.descricao}
          alterar={(v) => alterar("descricao", v)}
          obrigatorio
          limite={LIMITES_TEXTO.descricao}
          linhas={2}
          autoComplete="off"
          className="@lg:col-span-4"
        />
        <Campo
          caminho={caminho("unidade")}
          rotulo="Unidade"
          valor={item.unidade}
          alterar={(v) => alterar("unidade", v)}
          limite={LIMITES_TEXTO.unidade}
          lista={ID_LISTA_UNIDADES}
          autoComplete="off"
        />
        <Campo
          caminho={caminho("quantidade")}
          rotulo="Quantidade"
          valor={item.quantidade}
          alterar={(v) => alterar("quantidade", v)}
          obrigatorio
          inputMode="decimal"
          autoComplete="off"
        />
        <Campo
          caminho={caminho("valorUnitario")}
          rotulo="Valor unitário"
          valor={item.valorUnitario}
          alterar={(v) => alterar("valorUnitario", v)}
          obrigatorio
          inputMode="decimal"
          prefixo="R$"
          autoComplete="off"
        />
        <div className="grid content-start gap-1.5">
          <Label htmlFor={`item-${item.id}-total`}>Total</Label>
          <Output
            id={`item-${item.id}-total`}
            htmlFor={`${idDoCampo(caminho("quantidade"))} ${idDoCampo(caminho("valorUnitario"))}`}
            className="flex min-h-12 items-center whitespace-nowrap"
          >
            {totalFormatado(item)}
          </Output>
        </div>
      </div>
    </div>
  );
}
