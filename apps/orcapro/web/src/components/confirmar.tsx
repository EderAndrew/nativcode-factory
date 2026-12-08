"use client";

import { lazy, Suspense, useCallback, useState, type ReactNode } from "react";

// Confirmação (T057; research §17; contracts/ui.md, "Diálogos"; guia `dialog`). `<dialog>`
// nativo aberto com `showModal()`: o navegador torna a página inerte, prende o foco, fecha
// com `Esc` e devolve o foco a quem o abriu. Os botões ficam num `<form method="dialog">`
// e a decisão vem do `returnValue`, lido no `close` (`Esc` deixa "", que vale como
// cancelar). O foco inicial fica em "Cancelar", a ação segura. Sem `role`, `aria-modal`,
// foco preso manual nem tratamento de `Esc`.

/**
 * Diálogos de contracts/ui.md: "Novo" e "Substituir". Os textos ficam no chunk do
 * diálogo (confirmar-dialogo.tsx), fora do JS inicial (research §22).
 */
export type PedidoConfirmacao = "novo" | "substituir";

export interface PendenteConfirmacao {
  readonly pedido: PedidoConfirmacao;
  readonly decidir: (confirmado: boolean) => void;
}

/** O diálogo fica num chunk à parte, carregado no primeiro pedido (research §22). */
const Dialogo = lazy(() => import("./confirmar-dialogo"));

/**
 * Confirmação reutilizável: `confirmar(pedido)` abre o diálogo e resolve com a decisão;
 * `dialogo` é o elemento a renderizar (nada enquanto não houver pedido).
 */
export function useConfirmacao(): {
  readonly confirmar: (pedido: PedidoConfirmacao) => Promise<boolean>;
  readonly dialogo: ReactNode;
} {
  const [pendente, setPendente] = useState<PendenteConfirmacao | null>(null);
  const confirmar = useCallback(
    (pedido: PedidoConfirmacao) =>
      new Promise<boolean>((resolver) => {
        setPendente({
          pedido,
          decidir: (confirmado) => {
            setPendente(null);
            resolver(confirmado);
          },
        });
      }),
    [],
  );
  return {
    confirmar,
    dialogo: pendente ? (
      <Suspense fallback={null}>
        <Dialogo pedido={pendente} />
      </Suspense>
    ) : null,
  };
}
