import type { ReactNode } from "react";

import type { NomeCampo } from "../../domain/tipos";

import { IconeAlerta } from "../icones";
import { Label } from "../ui/label";

// Um campo com rótulo, ajuda, contador de limite e mensagem de erro (contracts/ui.md;
// guias `forms` e `accessible-error-announcement`): `aria-invalid` é "false" até o erro
// aparecer, e a mensagem só entra no `aria-describedby` enquanto existe.

export interface PropsControle {
  readonly id: string;
  readonly "aria-invalid": boolean;
  readonly "aria-describedby"?: string;
}

interface PropsCampo {
  readonly id: string;
  readonly rotulo: string;
  readonly opcional?: boolean;
  readonly ajuda?: string;
  /** Mensagem de erro visível, se houver. */
  readonly erro?: string;
  /** Limite de caracteres: mostra "{usados} de {limite}" a partir de 80% (FR-084). */
  readonly limite?: number;
  readonly usados?: number;
  readonly children: (controle: PropsControle) => ReactNode;
}

export function Campo({
  id,
  rotulo,
  opcional = false,
  ajuda,
  erro,
  limite,
  usados = 0,
  children,
}: PropsCampo) {
  const mostrarContador = limite !== undefined && usados >= limite * 0.8;
  const idAjuda = ajuda ? `${id}-ajuda` : undefined;
  const idContador = mostrarContador ? `${id}-contador` : undefined;
  const idErro = erro ? `${id}-erro` : undefined;
  const descrita = [idAjuda, idContador, idErro].filter(Boolean).join(" ");

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>
        {rotulo}
        {opcional && (
          <span className="font-normal text-texto-suave"> (opcional)</span>
        )}
      </Label>
      {children({
        id,
        "aria-invalid": Boolean(erro),
        ...(descrita && { "aria-describedby": descrita }),
      })}
      {ajuda && (
        <p id={idAjuda} className="text-sm text-texto-suave">
          {ajuda}
        </p>
      )}
      {mostrarContador && (
        <p id={idContador} className="text-sm text-texto-suave tabular-nums">
          {usados} de {limite}
        </p>
      )}
      {erro && (
        <p
          id={idErro}
          className="flex items-start gap-1.5 text-sm font-medium text-erro"
        >
          <IconeAlerta className="mt-0.5 size-4 shrink-0" />
          <span>{erro}</span>
        </p>
      )}
    </div>
  );
}

/** Cabeçalho numerado de cada bloco do formulário (referência visual). */
export function CabecalhoSecao({
  numero,
  id,
  titulo,
  descricao,
}: {
  readonly numero: string;
  readonly id: string;
  readonly titulo: string;
  readonly descricao: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-lg bg-destaque text-sm font-semibold text-secundaria"
      >
        {numero}
      </span>
      <div className="min-w-0">
        <h2 id={id} className="text-lg font-semibold text-texto">
          {titulo}
        </h2>
        <p className="text-sm text-texto-suave">{descricao}</p>
      </div>
    </div>
  );
}

/** O que cada bloco do formulário recebe do gerador. */
export interface PropsBloco {
  readonly valor: (campo: NomeCampo) => string;
  /** Mensagem de erro visível do campo, se houver. */
  readonly erro: (campo: NomeCampo) => string | undefined;
  readonly alterar: (campo: NomeCampo, valor: string) => void;
  readonly sair: (campo: NomeCampo) => void;
}

/** Id do controle de cada campo (contracts/ui.md; os E2E usam os mesmos). */
export const ID_CAMPO: Record<NomeCampo, string> = {
  emitenteNome: "emitente-nome",
  emitenteDocumento: "emitente-documento",
  pagadorNome: "pagador-nome",
  pagadorDocumento: "pagador-documento",
  valor: "valor",
  formaPagamento: "forma-pagamento",
  formaOutros: "forma-outros",
  descricao: "descricao",
  data: "data",
  cidade: "cidade",
  uf: "uf",
  numero: "numero",
};

/** Ordem dos campos na página (ordem de foco): o primeiro inválido recebe o foco. */
export const ORDEM_CAMPOS: readonly NomeCampo[] = [
  "emitenteNome",
  "emitenteDocumento",
  "pagadorNome",
  "pagadorDocumento",
  "valor",
  "formaPagamento",
  "formaOutros",
  "descricao",
  "data",
  "cidade",
  "uf",
  "numero",
];
