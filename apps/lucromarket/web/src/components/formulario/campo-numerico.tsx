"use client";

import { useEffect, useRef } from "react";

import { cn } from "../../lib/utils";
import { IconeAlerta } from "../icones";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { definicao, type CampoNumericoId } from "./campos";
import { CLASSE_CAMPO, CLASSE_LINHA_VAZIA } from "./cartao";

/** Pausa na digitação que libera a mensagem do campo (research §6). */
const PAUSA_MS = 1_000;

export interface EventosCampo {
  onDigitar: (id: CampoNumericoId, texto: string) => void;
  onSair: (id: CampoNumericoId) => void;
  onPausa: (id: CampoNumericoId) => void;
}

export type PropsCampo = EventosCampo & {
  id: CampoNumericoId;
  texto: string;
  /** Mensagem visível (já filtrada pelo "tocado"); `null` sem erro. */
  erro: string | null;
  /** Texto oculto que completa o rótulo acessível (", Cenário 2"; contracts/ui.md). */
  complementoRotulo?: string;
};

/**
 * Campo numérico de contracts/ui.md ("Campos"): rótulo acima, unidade dentro do campo,
 * ajuda curta sempre visível e mensagem de erro abaixo. A partir de `sm`, as quatro
 * partes ocupam quatro linhas de `subgrid` (`CLASSE_CAMPO`): numa grade de várias colunas
 * os rótulos e as caixas ficam alinhados mesmo com ajudas de tamanhos diferentes.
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
  complementoRotulo,
  onDigitar,
  onSair,
  onPausa,
}: PropsCampo) {
  const def = definicao(id);
  const pausa = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(pausa.current), []);

  const unidade = def.tipo === "dinheiro" ? "R$" : "%";
  const unidadeId = `${id}-unidade`;
  const ajudaId = def.ajuda ? `${id}-ajuda` : undefined;
  const erroId = erro ? `${id}-erro` : undefined;
  const descricao = [unidadeId, ajudaId, erroId].filter(Boolean).join(" ");

  return (
    <div className={CLASSE_CAMPO}>
      <Label htmlFor={id} className="sm:self-end">
        {def.rotulo}
        {complementoRotulo ? (
          <span className="sr-only">{complementoRotulo}</span>
        ) : null}
      </Label>
      <Input
        id={id}
        name={id}
        unidade={unidade}
        idUnidade={unidadeId}
        enterKeyHint="next"
        autoCorrect="off"
        required={def.obrigatorio !== undefined}
        value={texto}
        aria-invalid={erro ? "true" : "false"}
        aria-describedby={descricao}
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
      {def.ajuda && ajudaId ? (
        <p id={ajudaId} className="text-nota text-texto-suave">
          {def.ajuda}
        </p>
      ) : (
        <span aria-hidden="true" className={CLASSE_LINHA_VAZIA} />
      )}
      {erro && erroId ? (
        <MensagemErro id={erroId} texto={erro} />
      ) : (
        <span aria-hidden="true" className={CLASSE_LINHA_VAZIA} />
      )}
    </div>
  );
}

/** Mensagem de erro com ícone e o texto "Erro" para leitor de tela. */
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
        "flex items-start gap-1.5 text-sm font-medium text-prejuizo",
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
