"use client";

import { useEffect, useRef, useState } from "react";

/** Pausa sem mudança antes de anunciar (research.md §7). */
const PAUSA_MS = 1_000;

/**
 * `role="status"` próprio do resultado, visualmente oculto (contracts/ui.md, "Área de
 * resultado"): anuncia o texto depois de 1.000 ms sem mudança e só se ele mudou desde o
 * último anúncio, para não falar a cada tecla (NFR-017). O texto da página na abertura não
 * é anunciado.
 */
export function ResultAnnouncer({ texto }: { texto: string }) {
  const [anunciado, setAnunciado] = useState("");
  const ultimo = useRef(texto);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (texto === ultimo.current) return;
      ultimo.current = texto;
      setAnunciado(texto);
    }, PAUSA_MS);
    return () => clearTimeout(timer);
  }, [texto]);

  return (
    <div id="anuncio-resultado" role="status" className="visually-hidden">
      {anunciado}
    </div>
  );
}
