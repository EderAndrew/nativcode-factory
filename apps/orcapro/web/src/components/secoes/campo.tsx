"use client";

import type { HTMLInputAutoCompleteAttribute, ReactNode } from "react";

import type { LimiteTexto } from "../../domain/texto";
import { cn } from "../../lib/utils";
import { IconeAlerta } from "../icones";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { idDoCampo, useFormulario } from "./contexto";

// Campo do formulário (guias `forms`, `validate-input-after-interaction`,
// `accessible-error-announcement`). A validação é a do domínio (research §9), não a
// nativa: `aria-invalid` começa em "false" e vira "true" junto com a mensagem visível;
// a mensagem entra no `aria-describedby` só enquanto aparece. O erro aparece ao sair do
// campo editado ou ao pedir o PDF, e some assim que o valor fica válido. O contador
// "{usados} de {limite}" aparece a partir de 80% do limite.

const usados = (texto: string) => [...texto].length;

export function Campo({
  caminho,
  rotulo,
  valor,
  alterar,
  obrigatorio = false,
  limite,
  linhas,
  tipo = "text",
  autoComplete,
  inputMode,
  lista,
  prefixo,
  dica,
  className,
}: {
  readonly caminho: string;
  readonly rotulo: string;
  readonly valor: string;
  readonly alterar: (valor: string) => void;
  readonly obrigatorio?: boolean;
  /** Limite de texto (research §21): mostra o contador a partir de 80%. */
  readonly limite?: LimiteTexto;
  /** Número de linhas visíveis: com valor, o campo é uma área de texto. */
  readonly linhas?: number;
  readonly tipo?: "text" | "email" | "tel" | "date";
  readonly autoComplete?: HTMLInputAutoCompleteAttribute;
  readonly inputMode?: "text" | "decimal" | "numeric" | "email" | "tel";
  /** `id` de um `<datalist>` com sugestões. */
  readonly lista?: string;
  /** Texto fixo antes do campo, fora dele ("R$"). */
  readonly prefixo?: string;
  readonly dica?: ReactNode;
  readonly className?: string;
}) {
  const { erro: erroDe, sair, anunciar } = useFormulario();
  const id = idDoCampo(caminho);
  const erro = erroDe(caminho);
  const idDica = `${id}-dica`;
  const idContador = `${id}-contador`;
  const idErro = `${id}-erro`;

  const n = usados(valor);
  const mostrarContador =
    limite !== undefined && n >= Math.ceil(limite.caracteres * 0.8);
  const descritoPor = [
    dica ? idDica : "",
    mostrarContador ? idContador : "",
    erro ? idErro : "",
  ]
    .filter(Boolean)
    .join(" ");

  const comuns = {
    id,
    name: id,
    value: valor,
    required: obrigatorio,
    "aria-invalid": erro !== undefined,
    "aria-describedby": descritoPor || undefined,
    onBlur: () => sair(caminho),
  } as const;

  function mudar(novo: string) {
    if (
      limite !== undefined &&
      n < limite.caracteres &&
      usados(novo) >= limite.caracteres
    ) {
      anunciar(`Limite de ${limite.caracteres} caracteres atingido.`);
    }
    alterar(novo);
  }

  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Label htmlFor={id}>{rotulo}</Label>
      {dica ? (
        <p id={idDica} className="text-sm text-texto-suave">
          {dica}
        </p>
      ) : null}
      <div className="flex items-center gap-2">
        {prefixo ? (
          <span className="text-texto-suave" aria-hidden="true">
            {prefixo}
          </span>
        ) : null}
        {linhas !== undefined ? (
          <Textarea
            {...comuns}
            rows={linhas}
            className="min-h-0"
            autoComplete={autoComplete}
            onChange={(e) => mudar(e.target.value)}
          />
        ) : (
          <Input
            {...comuns}
            type={tipo}
            autoComplete={autoComplete}
            inputMode={inputMode}
            list={lista}
            onChange={(e) => mudar(e.target.value)}
          />
        )}
      </div>
      {mostrarContador ? (
        <p
          id={idContador}
          className={cn(
            "text-sm tabular-nums",
            n > limite.caracteres
              ? "font-medium text-erro"
              : "text-texto-suave",
          )}
        >
          {n} de {limite.caracteres}
        </p>
      ) : null}
      {erro ? (
        <p
          id={idErro}
          className="flex items-start gap-1.5 text-sm font-medium text-erro"
        >
          <IconeAlerta className="mt-0.5 size-4 shrink-0" />
          <span>{erro}</span>
        </p>
      ) : null}
    </div>
  );
}
