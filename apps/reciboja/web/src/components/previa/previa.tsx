"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import type { ReciboDocumento } from "../../domain/tipos";
import { IconeCadeado } from "../icones";
import { DocumentoRecibo, DocumentoReservado } from "./documento";

// Coluna da prévia (contracts/ui.md, "Estrutura e textos" e "Layout"): título, selo de
// exemplo, o documento, as ações e as notas. Atualiza a cada alteração, sem ação extra
// (FR-038). No desktop fica fixa ao rolar só quando cabe inteira na janela.

interface PropsPrevia {
  /** `null` enquanto a data local não é conhecida (HTML estático, antes da hidratação). */
  readonly documento: ReciboDocumento | null;
  /** As ações do recibo (Baixar PDF…). */
  readonly children: ReactNode;
}

/** Margem acima da prévia fixa (`lg:top-6`), mais a mesma folga embaixo. */
const FOLGA_FIXA = 48;

function useCabeNaJanela() {
  const ref = useRef<HTMLElement>(null);
  const [cabe, setCabe] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () =>
      setCabe(el.offsetHeight + FOLGA_FIXA <= window.innerHeight);
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    window.addEventListener("resize", medir);
    return () => {
      observador.disconnect();
      window.removeEventListener("resize", medir);
    };
  }, []);

  return [ref, cabe] as const;
}

export function Previa({ documento, children }: PropsPrevia) {
  const [ref, cabe] = useCabeNaJanela();
  // Antes da hidratação o formulário está no estado inicial: só exemplos.
  const exemplo = documento?.exemplo ?? true;

  return (
    <aside
      ref={ref}
      id="previa"
      tabIndex={-1}
      aria-labelledby="previa-titulo"
      data-fixa={cabe ? "" : undefined}
      className="grid gap-5 rounded-xl border border-borda bg-cartao p-5 sm:p-8 lg:data-fixa:sticky lg:data-fixa:top-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="grid gap-1">
          <h2 id="previa-titulo" className="text-lg font-semibold text-texto">
            Prévia do recibo
          </h2>
          <p className="text-sm text-texto-suave">
            Atualizada enquanto você preenche
          </p>
        </div>
        {exemplo && (
          <p className="rounded-full bg-destaque px-3 py-1 text-sm font-semibold text-secundaria">
            Dados de exemplo
          </p>
        )}
      </div>

      <div className="grid gap-2">
        {documento ? (
          <DocumentoRecibo doc={documento} />
        ) : (
          <DocumentoReservado />
        )}
        <p className="text-center text-sm text-texto-suave">
          1 página · Formato A4
        </p>
      </div>

      {children}

      <p className="flex items-start gap-2 text-sm text-texto-suave">
        <IconeCadeado className="mt-0.5 size-4 shrink-0" />
        <span>
          Os dados ficam só neste dispositivo: nada é enviado nem guardado.
        </span>
      </p>
      <p className="text-sm text-texto-suave">
        Este recibo não substitui a nota fiscal quando a emissão dela for
        exigida por lei.
      </p>
    </aside>
  );
}
