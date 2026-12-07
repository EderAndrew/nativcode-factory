import type { ReactNode } from "react";

import { IconeDocumento } from "../icones";

// Cabeçalho da prévia ("Pré-visualização"). Fica no lote inicial: a reserva de espaço da
// prévia (enquanto o chunk dela não chega) usa o mesmo título.

export function CabecalhoPrevia({
  children,
}: {
  readonly children?: ReactNode;
}) {
  return (
    <div className="flex min-h-12 flex-wrap items-center gap-x-3">
      <h2
        id="previa-titulo"
        className="flex items-center gap-2 font-semibold whitespace-nowrap"
      >
        <IconeDocumento className="size-5 text-primaria" />
        Pré-visualização
      </h2>
      {children}
    </div>
  );
}

/** Reserva o lugar da prévia, com a mesma altura, enquanto o chunk dela carrega. */
export function PreviaReservada() {
  return (
    <>
      <CabecalhoPrevia />
      <div className="folha-moldura">
        <div className="folha" />
      </div>
    </>
  );
}
