"use client";

import type { Ref, SyntheticEvent } from "react";

import { Button } from "./ui/button";

// Confirmação de limpeza (contracts/ui.md, "Diálogo de limpeza"; research §11; guia
// `dialog`). `<dialog>` nativo aberto com `showModal()` por quem o usa: o navegador
// torna a página inerte, prende o foco, fecha com `Esc` e devolve o foco a "Limpar".
// Sem `role`, `aria-modal`, foco preso manual nem tratamento de `Esc`. A rolagem não
// passa para a página (`overscroll-behavior` em globals.css).

const TITULO = "confirmar-limpeza-titulo";

export function ConfirmarLimpeza({
  ref,
  limpar,
}: {
  readonly ref: Ref<HTMLDialogElement>;
  /** Chamada só quando a escolha foi "Limpar dados". */
  readonly limpar: () => void;
}) {
  function fechou(evento: SyntheticEvent<HTMLDialogElement>) {
    const dialogo = evento.currentTarget;
    const escolha = dialogo.returnValue;
    // `Esc` não define valor e os navegadores divergem sobre manter o anterior.
    dialogo.returnValue = "";
    if (escolha === "limpar") limpar();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={TITULO}
      onClose={fechou}
      className="dialogo-limpeza m-auto w-[min(26rem,calc(100%-2rem))] rounded-xl border border-borda bg-cartao p-6 text-texto shadow-lg backdrop:bg-black/50"
    >
      <h1 id={TITULO} className="text-lg font-semibold">
        Limpar o recibo?
      </h1>
      <p className="mt-2 text-sm text-texto-suave">
        Todos os dados preenchidos e o logotipo serão apagados.
      </p>
      {/* Botões de envio: `method="dialog"` fecha o diálogo com o `value` do botão. */}
      <form
        method="dialog"
        className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"
      >
        <Button type="submit" variant="secondary" value="cancelar" autoFocus>
          Cancelar
        </Button>
        <Button type="submit" value="limpar">
          Limpar dados
        </Button>
      </form>
    </dialog>
  );
}
