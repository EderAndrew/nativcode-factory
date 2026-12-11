import type { ReactNode } from "react";

import { cn } from "../../lib/utils";

/**
 * Cartão do formulário (referência visual): ícone num quadrado de realce, `<h3>` e o
 * conteúdo; a nota opcional fecha o cartão. Sem cartões dentro de cartões
 * (`gemini-frontend-design`).
 */
export function Cartao({
  id,
  titulo,
  icone,
  nota,
  children,
  className,
}: {
  id: string;
  titulo: string;
  icone: ReactNode;
  nota?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-labelledby={`${id}-titulo`}
      className={cn(
        "grid gap-4 rounded-cartao border border-divisoria bg-cartao p-4 sm:p-6",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-campo bg-realce text-marca [&_svg]:size-5">
          {icone}
        </span>
        <h3 id={`${id}-titulo`} className="text-base font-semibold">
          {titulo}
        </h3>
      </div>
      {children}
      {nota ? <p className="text-nota text-texto-suave">{nota}</p> : null}
    </div>
  );
}

/**
 * Um campo dentro de `GradeCampos` (rótulo, caixa, ajuda, erro). No celular, uma coluna:
 * pilha simples (flexbox), sem linhas vazias. A partir de `sm`, com várias colunas, quatro
 * linhas de `subgrid` alinham rótulos e caixas entre colunas (guia `css-layout`: subgrid
 * só quando é preciso alinhar irmãos; research §16).
 */
export const CLASSE_CAMPO =
  "flex min-w-0 flex-col gap-y-1.5 sm:row-span-4 sm:grid sm:grid-rows-subgrid";

/** Linha vazia do `subgrid` (sem ajuda ou sem erro): some no celular. */
export const CLASSE_LINHA_VAZIA = "hidden sm:block";

/**
 * Grade dos campos de um cartão: as linhas do `subgrid` de cada campo (rótulo, caixa,
 * ajuda, erro) se alinham entre colunas; entre campos empilhados, 16 px.
 */
export function GradeCampos({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("grid gap-x-3 gap-y-4", className)}>{children}</div>
  );
}
