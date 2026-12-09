"use client";

import { useEffect, useRef } from "react";

import type { CampoId } from "../../domain/tipos";
import { cn } from "../../lib/utils";
import { IconeAlerta } from "../icones";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { DEFINICOES } from "./campos";

/** Pausa na digitação que libera a mensagem (research §5, FR-017). */
const PAUSA_MS = 1_000;

export type PropsCampo = {
  id: CampoId;
  texto: string;
  /** Mensagem visível (já filtrada pelo "tocado"); `null` sem erro. */
  erro: string | null;
  /** Ajuda do grupo (tempo), ligada também a este campo. */
  ajudaGrupoId?: string;
  /** Erro do grupo (tempo zero), ligado também a este campo. */
  erroGrupoId?: string;
  onDigitar: (campo: CampoId, texto: string) => void;
  onSair: (campo: CampoId) => void;
  onPausa: (campo: CampoId) => void;
};

/**
 * Campo numérico de contracts/ui.md ("Campos"). Rótulo visível acima, ajuda logo abaixo
 * do rótulo (acima da caixa, para o teclado não a cobrir), unidade dentro da borda do
 * campo ("R$" à esquerda; as demais à direita; Clarifications 2026-12-09) e erro abaixo,
 * com ícone de texto "Erro". As quatro partes ocupam quatro linhas de `subgrid`: numa
 * grade de várias colunas (`GradeCampos`), rótulos, ajudas e caixas ficam alinhados por
 * linha. Fora de uma grade, as linhas são implícitas, na mesma ordem.
 *
 * Guias modern-web-guidance `forms`, `validate-input-after-interaction` e
 * `accessible-error-announcement`: `aria-invalid` começa em "false"; o erro entra no
 * `aria-describedby` só enquanto está visível; ele aparece no `blur` ou após 1.000 ms sem
 * digitar, nunca a cada tecla.
 */
export function CampoNumerico({
  id,
  texto,
  erro,
  ajudaGrupoId,
  erroGrupoId,
  onDigitar,
  onSair,
  onPausa,
}: PropsCampo) {
  const def = DEFINICOES[id];
  const pausa = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(pausa.current), []);

  const unidadeId = `${id}-unidade`;
  const ajudaId = def.ajuda ? `${id}-ajuda` : undefined;
  const erroId = erro ? `${id}-erro` : undefined;
  const descricao = [unidadeId, ajudaGrupoId, ajudaId, erroId, erroGrupoId]
    .filter(Boolean)
    .join(" ");
  // Espaço da unidade dentro da caixa, pelo tamanho do texto ("g", "min", "R$/kWh").
  const recuo = def.antes
    ? "ps-10"
    : def.unidade.length <= 1
      ? "pe-8"
      : def.unidade.length <= 3
        ? "pe-12"
        : "pe-20";

  return (
    <div className="row-span-4 grid min-w-0 grid-rows-subgrid gap-y-1">
      <Label htmlFor={id} className="row-start-1 self-end">
        {def.rotulo}
        {def.obrigatorio ? (
          <span className="font-normal text-texto-suave"> (obrigatório)</span>
        ) : null}
      </Label>
      {def.ajuda ? (
        <p id={ajudaId} className="row-start-2 text-sm text-texto-suave">
          {def.ajuda}
        </p>
      ) : null}
      <div className="relative row-start-3 self-end">
        <Input
          id={id}
          name={id}
          inputMode={def.inteiro ? "numeric" : "decimal"}
          enterKeyHint="next"
          spellCheck={false}
          autoCorrect="off"
          required={def.obrigatorio}
          value={texto}
          aria-invalid={erro || erroGrupoId ? "true" : "false"}
          aria-describedby={descricao}
          className={`numeros ${recuo}`}
          onChange={(evento) => {
            onDigitar(id, evento.target.value);
            clearTimeout(pausa.current);
            pausa.current = setTimeout(() => onPausa(id), PAUSA_MS);
          }}
          onBlur={() => {
            clearTimeout(pausa.current);
            onSair(id);
          }}
        />
        {/* Texto da unidade sobre a caixa; o clique passa para o campo. */}
        <span
          id={unidadeId}
          className={`pointer-events-none absolute inset-y-0 flex items-center text-sm text-texto-suave ${def.antes ? "start-3" : "end-3"}`}
        >
          {def.unidade}
        </span>
      </div>
      {erro && erroId ? (
        <MensagemErro id={erroId} texto={erro} className="row-start-4" />
      ) : null}
    </div>
  );
}

/** Mensagem de erro com ícone de texto "Erro" (guia `validate-input-after-interaction`). */
export function MensagemErro({
  id,
  texto,
  className,
}: {
  id: string;
  texto: string;
  className?: string;
}) {
  return (
    <p
      id={id}
      className={cn(
        "flex items-start gap-1.5 text-sm font-medium text-erro",
        className,
      )}
    >
      <IconeAlerta
        role="img"
        aria-hidden={false}
        aria-label="Erro"
        className="mt-[0.15em] size-4 shrink-0"
      />
      <span>{texto}</span>
    </p>
  );
}
