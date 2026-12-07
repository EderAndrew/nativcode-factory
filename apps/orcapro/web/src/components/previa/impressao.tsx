"use client";

import { useEffect, useMemo } from "react";
import { createPortal } from "react-dom";

import { paginar } from "../../domain/paginar";
import type { OrcamentoDocumento } from "../../domain/tipos";
import { Folha } from "./folha";

// Impressão (T063; FR-048; contracts/documento.md, "Prévia e impressão"). Chunk à parte,
// carregado só no pedido (research §22). Recebe o documento já validado, desenha todas
// as folhas, com a mesma paginação da prévia e do PDF, num contêiner direto do `<body>`
// que só aparece na impressão (globals.css, `@media print`). `window.print()` é chamado
// depois que as imagens e as fontes ficam prontas; o `afterprint` tira as folhas do DOM.

export default function Impressao({
  documento,
  limpar,
}: {
  readonly documento: OrcamentoDocumento;
  /** Estável (o `set` do estado no gerador): chamado com `null` depois da impressão. */
  readonly limpar: (vazio: null) => void;
}) {
  const paginas = useMemo(() => paginar(documento), [documento]);

  useEffect(() => {
    let cancelada = false;
    const fim = () => limpar(null);
    window.addEventListener("afterprint", fim, { once: true });
    const imagens =
      document.querySelectorAll<HTMLImageElement>(".impressao img");
    void Promise.all([
      document.fonts.ready,
      ...[...imagens].map((i) => i.decode().catch(() => undefined)),
    ]).then(() => {
      if (!cancelada) window.print();
    });
    return () => {
      cancelada = true;
      window.removeEventListener("afterprint", fim);
    };
  }, [paginas, limpar]);

  return createPortal(
    <div className="impressao">
      {paginas.map((p) => (
        <Folha key={p.numero} pagina={p} destaque={documento.cor} />
      ))}
    </div>,
    document.body,
  );
}
