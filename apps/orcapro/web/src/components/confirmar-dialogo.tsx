"use client";

import { useEffect, useRef } from "react";

import type { PendenteConfirmacao } from "./confirmar";
import { Button } from "./ui/button";

// Diálogo da confirmação (T057), em chunk à parte: carregado só no primeiro pedido,
// fora do JS inicial (research §22). Comportamento descrito em confirmar.tsx.

const CONFIRMAR = "confirmar";

export default function Dialogo({
  pedido,
}: {
  readonly pedido: PendenteConfirmacao;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="confirmar-titulo"
      aria-describedby="confirmar-texto"
      onClose={(e) => {
        const d = e.currentTarget;
        const confirmado = d.returnValue === CONFIRMAR;
        d.returnValue = "";
        pedido.decidir(confirmado);
      }}
      className="m-auto w-[min(28rem,calc(100%-2rem))] max-w-none rounded-xl border border-borda bg-cartao p-6 text-texto shadow-lg backdrop:bg-black/50"
    >
      <h1 id="confirmar-titulo" className="text-lg font-semibold text-balance">
        {pedido.titulo}
      </h1>
      <p id="confirmar-texto" className="mt-2 text-pretty text-texto-suave">
        {pedido.texto}
      </p>
      <form method="dialog" className="mt-6 flex flex-wrap justify-end gap-2">
        <Button type="submit" value="" variante="contornada" autoFocus>
          Cancelar
        </Button>
        <Button type="submit" value={CONFIRMAR}>
          {pedido.acao}
        </Button>
      </form>
    </dialog>
  );
}
