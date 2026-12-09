import type { ReactNode } from "react";

import { cn } from "../../lib/utils";

/**
 * Número, título e subtítulo de uma seção do formulário (contracts/ui.md; research §14:
 * seções "01–04"; referência visual: o número num selo à esquerda). O número é
 * decorativo; o nome da seção vem do título.
 */
export function TopoSecao({
  numero,
  titulo,
  subtitulo,
}: {
  numero: string;
  titulo: ReactNode;
  subtitulo: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="numeros grid size-9 shrink-0 place-items-center rounded-lg bg-dica-fundo text-sm font-semibold text-dica-texto"
      >
        {numero}
      </span>
      <div className="grid min-w-0">
        {titulo}
        <p className="text-sm text-texto-suave">{subtitulo}</p>
      </div>
    </div>
  );
}

/** Cartão de uma seção numerada do formulário, sempre aberta. */
export function Secao({
  id,
  numero,
  titulo,
  subtitulo,
  children,
}: {
  id: string;
  numero: string;
  titulo: string;
  subtitulo: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="rounded-cartao border border-divisoria bg-cartao p-4 sm:p-6"
    >
      <TopoSecao
        numero={numero}
        subtitulo={subtitulo}
        titulo={
          <h3 id={id} className="text-lg font-semibold text-texto">
            {titulo}
          </h3>
        }
      />
      <div className="mt-5 grid gap-5">{children}</div>
    </section>
  );
}

/**
 * Grade dos campos de uma seção: uma coluna no celular e até três a partir de 640 px. Cada
 * `CampoNumerico` ocupa quatro linhas de `subgrid` (rótulo, ajuda, caixa, erro), então as
 * caixas da mesma linha ficam alinhadas mesmo com ajudas de tamanhos diferentes.
 */
export function GradeCampos({
  colunas,
  children,
}: {
  colunas: 2 | 3;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "grid gap-x-4 gap-y-5",
        colunas === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2",
      )}
    >
      {children}
    </div>
  );
}
