"use client";

import { useEffect, useRef } from "react";

import type { PedidoConfirmacao, PendenteConfirmacao } from "./confirmar";
import { Button } from "./ui/button";

// Diálogo da confirmação (T057), em chunk à parte: carregado só no primeiro pedido,
// fora do JS inicial (research §22). Comportamento descrito em confirmar.tsx.

const CONFIRMAR = "confirmar";

/** Título, texto e o rótulo do botão que confirma (contracts/ui.md, "Diálogos"). */
const TEXTOS: Record<
  PedidoConfirmacao,
  { readonly titulo: string; readonly texto: string; readonly acao: string }
> = {
  novo: {
    titulo: "Começar um novo orçamento?",
    texto: "As alterações que não foram salvas em arquivo serão perdidas.",
    acao: "Começar novo",
  },
  substituir: {
    titulo: "Substituir o orçamento atual?",
    texto:
      "O orçamento aberto vai substituir o atual. As alterações não salvas serão perdidas.",
    acao: "Substituir",
  },
};

export default function Dialogo({
  pedido,
}: {
  readonly pedido: PendenteConfirmacao;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const { titulo, texto, acao } = TEXTOS[pedido.pedido];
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
        {titulo}
      </h1>
      <p id="confirmar-texto" className="mt-2 text-pretty text-texto-suave">
        {texto}
      </p>
      <form method="dialog" className="mt-6 flex flex-wrap justify-end gap-2">
        <Button type="submit" value="" variante="contornada" autoFocus>
          Cancelar
        </Button>
        <Button type="submit" value={CONFIRMAR}>
          {acao}
        </Button>
      </form>
    </dialog>
  );
}
