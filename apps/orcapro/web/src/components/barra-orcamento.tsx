"use client";

import { useRef } from "react";

import {
  IconeAlerta,
  IconeNovoDocumento,
  IconePastaAberta,
  IconeSalvar,
} from "./icones";
import { Button } from "./ui/button";

// Barra do orçamento (T058; contracts/ui.md, "Barra do orçamento"; FR-007, FR-050 a
// FR-053, FR-063, FR-064). Título "Seu orçamento", selo de estado, as três ações do
// arquivo e o aviso de perda. As ações nunca usam a cor primária cheia, reservada a
// "Baixar PDF" (FR-007): "Novo" é fantasma, "Abrir" e "Salvar" são contornadas. Os
// retornos ficam em linha (visíveis) e são anunciados pela região de status da página
// (guia `toolbar`, "Action buttons and feedback").

export type SituacaoOrcamento = "exemplo" | "alterado" | "salvo";

const SELO: Record<SituacaoOrcamento, string> = {
  exemplo: "Exemplo",
  alterado: "Alterações não salvas",
  salvo: "Salvo em arquivo",
};

export type Retorno =
  | { readonly tipo: "sucesso"; readonly mensagem: string }
  | { readonly tipo: "erro"; readonly mensagem: string };

export const ID_ABRIR_ARQUIVO = "abrir-arquivo";

export function BarraOrcamento({
  situacao,
  retorno,
  novo,
  abrir,
  salvar,
}: {
  readonly situacao: SituacaoOrcamento;
  readonly retorno: Retorno | null;
  readonly novo: () => void;
  /** Arquivo escolhido (cancelar a escolha não chama nada; E30). */
  readonly abrir: (arquivo: File) => void;
  readonly salvar: () => void;
}) {
  const entrada = useRef<HTMLInputElement>(null);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id="seu-orcamento" className="text-xl font-semibold">
          Seu orçamento
        </h2>
        <span
          data-selo-estado
          className="rounded-full border border-borda bg-cartao px-2.5 py-0.5 text-sm text-texto-suave"
        >
          {SELO[situacao]}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variante="fantasma" onClick={novo}>
          <IconeNovoDocumento />
          Novo orçamento
        </Button>
        <Button variante="contornada" onClick={() => entrada.current?.click()}>
          <IconePastaAberta />
          Abrir orçamento
        </Button>
        <input
          ref={entrada}
          id={ID_ABRIR_ARQUIVO}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const arquivo = e.currentTarget.files?.[0];
            // Zera a escolha: o mesmo arquivo pode ser aberto de novo.
            e.currentTarget.value = "";
            if (arquivo) abrir(arquivo);
          }}
        />
        <Button variante="contornada" onClick={salvar}>
          <IconeSalvar />
          Salvar orçamento
        </Button>
      </div>
      {retorno ? (
        <p
          data-retorno-arquivo={retorno.tipo}
          className={
            retorno.tipo === "erro"
              ? "flex items-start gap-1.5 text-sm font-medium text-erro"
              : "text-sm text-texto"
          }
        >
          {retorno.tipo === "erro" ? (
            <IconeAlerta className="mt-0.5 size-4 shrink-0" />
          ) : null}
          <span>{retorno.mensagem}</span>
        </p>
      ) : null}
      <p className="text-sm text-texto-suave">
        Nada fica guardado neste navegador. Salve o arquivo para continuar
        depois.
      </p>
    </div>
  );
}
