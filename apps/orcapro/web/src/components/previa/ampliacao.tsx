"use client";

import { useEffect, useRef } from "react";

import type { Pagina } from "../../domain/tipos";
import { IconeFechar } from "./icones-previa";
import { Button } from "../ui/button";
import { Folha } from "./folha";
import { Paginacao } from "./paginacao";

// Pré-visualização ampliada (T050; FR-038; contracts/ui.md, "Diálogos"; research §16;
// guias `dialog` e `prevent-page-scroll-under-modal-dialog`). Chunk carregado só no
// primeiro pedido de ampliação (JS inicial, research §22). `<dialog>` nativo aberto com
// `showModal()` ao montar: o navegador torna a página inerte, prende o foco, fecha com
// `Esc` e devolve o foco a "Ampliar". Sem `role`, `aria-modal`, foco preso manual nem
// tratamento de `Esc`. A folha tem largura de leitura (até 900 px, nunca menos de 800 px)
// e o diálogo rola nas duas direções em telas estreitas.

const TITULO = "ampliacao-titulo";

export default function Ampliacao({
  pagina,
  destaque,
  mudar,
  fechou,
}: {
  readonly pagina: Pagina;
  readonly destaque: string;
  readonly mudar: (pagina: number) => void;
  /** O diálogo fechou (botão ou `Esc`): quem o abriu o desmonta. */
  readonly fechou: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={TITULO}
      onClose={fechou}
      className="ampliacao m-auto max-h-[calc(100dvh-2rem)] w-[min(60rem,calc(100%-2rem))] max-w-none rounded-xl border border-borda bg-cartao p-4 text-texto shadow-lg backdrop:bg-black/50 sm:p-6"
    >
      <div className="sticky left-0 flex items-center justify-between gap-4">
        <h1 id={TITULO} className="text-lg font-semibold">
          Pré-visualização ampliada
        </h1>
        <form method="dialog">
          <Button type="submit" variante="fantasma" autoFocus>
            <IconeFechar />
            Fechar
          </Button>
        </form>
      </div>
      <div className="ampliacao-folha mt-4">
        <Folha pagina={pagina} destaque={destaque} />
      </div>
      <div className="sticky left-0 mt-4">
        <Paginacao atual={pagina.numero} total={pagina.total} mudar={mudar} />
      </div>
    </dialog>
  );
}
