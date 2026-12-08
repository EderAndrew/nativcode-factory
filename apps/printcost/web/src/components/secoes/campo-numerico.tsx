"use client";

import { useEffect, useRef } from "react";

import type { CampoId } from "../../domain/tipos";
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
 * do rótulo (acima da caixa, para o teclado não a cobrir), unidade como texto ao lado e
 * erro abaixo, com ícone de texto "Erro". Guias modern-web-guidance `forms`,
 * `validate-input-after-interaction` e `accessible-error-announcement`: `aria-invalid`
 * começa em "false"; o erro entra no `aria-describedby` só enquanto está visível; ele
 * aparece no `blur` ou após 1.000 ms sem digitar, nunca a cada tecla.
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
  const unidade = (
    <span
      id={unidadeId}
      className="shrink-0 text-sm font-semibold text-texto-suave"
    >
      {def.unidade}
    </span>
  );

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Label htmlFor={id}>
        {def.rotulo}
        {def.obrigatorio ? (
          <span className="font-normal text-texto-suave"> (obrigatório)</span>
        ) : null}
      </Label>
      {def.ajuda ? (
        <p id={ajudaId} className="text-sm text-texto-suave">
          {def.ajuda}
        </p>
      ) : null}
      <div className="flex items-center gap-2">
        {def.antes ? unidade : null}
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
          className="numeros"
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
        {def.antes ? null : unidade}
      </div>
      {erro && erroId ? <MensagemErro id={erroId} texto={erro} /> : null}
    </div>
  );
}

/** Mensagem de erro com ícone de texto "Erro" (guia `validate-input-after-interaction`). */
export function MensagemErro({ id, texto }: { id: string; texto: string }) {
  return (
    <p
      id={id}
      className="flex items-start gap-1.5 text-sm font-medium text-erro"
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
