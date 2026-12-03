"use client";

import { useEffect, useRef, type Ref } from "react";

import type { FieldParse } from "../../domain/types";
import { cn } from "../../lib/utils";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

/** Pausa na digitação que libera a mensagem de erro (FR-014). */
const PAUSA_MS = 1_000;

export interface MoneyFieldProps {
  id: string;
  rotulo: string;
  dica?: string;
  unidade: "R$" | "%";
  texto: string;
  interpretacao: FieldParse;
  podeMostrarErro: boolean;
  enterKeyHint: "next" | "done";
  /** Exemplo de formato; o rótulo e a dica continuam visíveis (contracts/ui.md). */
  placeholder?: string;
  obrigatorio?: boolean;
  ref?: Ref<HTMLInputElement>;
  onDigitar: (texto: string) => void;
  onSair: () => void;
  onPausa: () => void;
}

/**
 * Campo numérico de contracts/ui.md ("Campos"): rótulo acima, unidade dentro da caixa (só
 * visual), erro e dica abaixo, ligados por `aria-describedby`; o erro aparece no `blur` ou
 * após a pausa
 * (modern-web-guidance "validate-input-after-interaction", "accessible-error-announcement").
 */
export function MoneyField({
  id,
  rotulo,
  dica,
  unidade,
  texto,
  interpretacao,
  podeMostrarErro,
  enterKeyHint,
  placeholder,
  obrigatorio = false,
  ref,
  onDigitar,
  onSair,
  onPausa,
}: MoneyFieldProps) {
  const pausa = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(pausa.current), []);

  const dicaId = dica ? `${id}-dica` : undefined;
  const erroId = `${id}-erro`;
  const erro =
    podeMostrarErro && "mensagem" in interpretacao
      ? interpretacao.mensagem
      : null;
  // A mensagem entra na descrição só enquanto está visível.
  const describedBy = [dicaId, erro ? erroId : undefined]
    .filter(Boolean)
    .join(" ");

  // Unidade dentro da caixa, fora do texto digitado; o recuo em `em` acompanha o zoom.
  const prefixo = unidade === "R$";

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      <div className="relative flex items-center">
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute text-sm font-semibold text-muted",
            prefixo ? "left-3.5" : "right-4",
          )}
        >
          {unidade}
        </span>
        <Input
          ref={ref}
          id={id}
          inputMode="decimal"
          autoComplete="off"
          enterKeyHint={enterKeyHint}
          placeholder={placeholder}
          required={obrigatorio}
          value={texto}
          aria-invalid={erro ? "true" : "false"}
          aria-describedby={describedBy || undefined}
          className={prefixo ? "pl-[2.75em]" : "pr-[2.75em]"}
          onChange={(evento) => {
            onDigitar(evento.target.value);
            clearTimeout(pausa.current);
            pausa.current = setTimeout(onPausa, PAUSA_MS);
          }}
          onBlur={() => {
            clearTimeout(pausa.current);
            onSair();
          }}
        />
      </div>
      {erro ? (
        <p
          id={erroId}
          className="flex items-start gap-1.5 text-sm font-medium text-danger"
        >
          <svg
            role="img"
            aria-label="Erro"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="mt-[0.1em] size-[1.25em] shrink-0"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM9 6a1 1 0 0 1 2 0v4a1 1 0 1 1-2 0V6Zm1 8.5a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z"
              clipRule="evenodd"
            />
          </svg>
          <span>{erro}</span>
        </p>
      ) : null}
      {dica ? (
        <p id={dicaId} className="text-sm text-muted">
          {dica}
        </p>
      ) : null}
    </div>
  );
}
