"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { FieldName } from "../../domain/types";

/** Espera para não falar por cima do campo que recebe o foco (research.md §7). */
const ATRASO_MS = 500;

/**
 * Anúncio dos erros de campo num único `aria-live="polite"` da página
 * (modern-web-guidance "accessible-error-announcement"): cada erro é anunciado uma vez,
 * 500 ms depois do `blur` que o revelou, e o anúncio é limpo quando o campo é corrigido.
 */
export function useFieldErrorAnnouncer() {
  const [texto, setTexto] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const anunciados = useRef(new Set<FieldName>());
  const campoAnunciado = useRef<FieldName | null>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  /** Chamar no `blur` de um campo cujo erro ficou visível. */
  const anunciar = useCallback((campo: FieldName, mensagem: string) => {
    if (anunciados.current.has(campo)) return;
    anunciados.current.add(campo);
    campoAnunciado.current = campo;
    clearTimeout(timer.current);
    setTexto("");
    timer.current = setTimeout(() => setTexto(mensagem), ATRASO_MS);
  }, []);

  /** Chamar quando o campo deixa de ter erro. */
  const esquecer = useCallback((campo: FieldName) => {
    anunciados.current.delete(campo);
    if (campoAnunciado.current === campo) {
      clearTimeout(timer.current);
      campoAnunciado.current = null;
      setTexto("");
    }
  }, []);

  /** Chamar em `limpar`. */
  const limpar = useCallback(() => {
    anunciados.current.clear();
    campoAnunciado.current = null;
    clearTimeout(timer.current);
    setTexto("");
  }, []);

  return { texto, anunciar, esquecer, limpar };
}

export function FieldErrorAnnouncer({ texto }: { texto: string }) {
  return (
    <div aria-live="polite" className="visually-hidden">
      {texto}
    </div>
  );
}
