"use client";

import { useEffect, useRef } from "react";

import { Button } from "./ui/button";

// Confirmação de "Restaurar tudo" (contracts/ui.md, "Diálogo 'Restaurar tudo'"; research
// §12; guia `dialog`). `<dialog>` nativo aberto com `showModal()`: o navegador torna a
// página inerte, prende o foco, fecha com `Esc` e devolve o foco a quem o abriu. Os
// botões ficam num `<form method="dialog">` e a decisão vem do `returnValue`, lido no
// `close` e zerado em seguida (`Esc` não define valor e conta como cancelar). Foco inicial
// em "Cancelar", a ação segura. Sem `role`, `aria-modal`, foco preso manual nem
// tratamento de `Esc`. Só existe no DOM enquanto aberto, para a página ter um único `<h1>`
// fora dele (o título do diálogo modal é `<h1>`, primeiro título no escopo).

const CONFIRMAR = "confirmar";

export function ConfirmarRestaurar({
  onDecidir,
}: {
  readonly onDecidir: (confirmado: boolean) => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="restaurar-titulo"
      aria-describedby="restaurar-texto"
      onClose={(evento) => {
        const d = evento.currentTarget;
        const confirmado = d.returnValue === CONFIRMAR;
        d.returnValue = "";
        onDecidir(confirmado);
      }}
      className="dialogo m-auto w-[min(28rem,calc(100%-2rem))] max-w-none rounded-cartao border border-divisoria bg-cartao p-6 text-texto shadow-lg"
    >
      <h1 id="restaurar-titulo" className="text-lg font-semibold text-balance">
        Restaurar tudo?
      </h1>
      <p id="restaurar-texto" className="mt-2 text-pretty text-texto-suave">
        Todos os campos serão esvaziados e as configurações guardadas neste
        dispositivo serão apagadas.
      </p>
      <form method="dialog" className="mt-6 flex flex-wrap justify-end gap-2">
        <Button type="submit" value="" variante="secundaria" autoFocus>
          Cancelar
        </Button>
        <Button type="submit" value={CONFIRMAR}>
          Restaurar tudo
        </Button>
      </form>
    </dialog>
  );
}
