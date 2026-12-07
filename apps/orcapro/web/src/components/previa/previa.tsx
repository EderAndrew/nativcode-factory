"use client";

import { lazy, Suspense, useMemo, useState } from "react";

import { documentoDaPrevia } from "../../domain/documento-previa";
import { paginar } from "../../domain/paginar";
import type { EstadoFormulario } from "../../domain/tipos";
import { IconeAmpliar } from "./icones-previa";
import { Button } from "../ui/button";
import { CabecalhoPrevia } from "./cabecalho";
import { Folha } from "./folha";
import { Paginacao } from "./paginacao";

// Prévia (T050; FR-035–FR-039; contracts/ui.md, "Prévia e exportação"; research §16):
// uma folha por vez, com "A4 · N páginas", o selo "Exemplo" fora da folha e os controles
// de página. A página atual é a escolhida, limitada ao total: quando o número de páginas
// diminui, a prévia mostra a última que ainda existe.
//
// Este módulo (com `paginar` e as métricas da fonte) é um chunk à parte, fora do JS
// inicial (research §22): o HTML estático já traz a prévia do exemplo, e o React a
// hidrata quando o chunk chega. A ampliação é outro chunk, baixado no primeiro pedido.

const carregarAmpliacao = () => import("./ampliacao");
const Ampliacao = lazy(carregarAmpliacao);

/** Pré-carrega o chunk da ampliação (primeiro `pointerenter`/`focus` de "Ampliar"). */
const preCarregar = () => {
  carregarAmpliacao().catch(() => undefined);
};

export default function Previa({
  formulario,
  hoje,
}: {
  readonly formulario: EstadoFormulario;
  /** "Hoje" do navegador, a emissão do exemplo. */
  readonly hoje: string;
}) {
  // O exemplo enquanto nada mudou; depois, os dados válidos (US4). Montar o documento
  // aqui deixa o exemplo fora do JS inicial (research §22).
  const documento = useMemo(
    () => documentoDaPrevia(formulario, hoje),
    [formulario, hoje],
  );
  const paginas = useMemo(() => paginar(documento), [documento]);
  const [escolhida, escolher] = useState(1);
  const [ampliada, ampliar] = useState(false);
  const total = paginas.length;
  const atual = Math.min(escolhida, total);
  const pagina = paginas[atual - 1];

  return (
    <>
      <CabecalhoPrevia>
        <p
          id="previa-paginas"
          className="text-sm whitespace-nowrap text-texto-suave"
        >
          {total === 1 ? "A4 · 1 página" : `A4 · ${total} páginas`}
        </p>
        <Button
          variante="fantasma"
          tamanho="icone"
          className="ms-auto"
          onPointerEnter={preCarregar}
          onFocus={preCarregar}
          onClick={() => ampliar(true)}
        >
          <IconeAmpliar />
          <span className="sr-only">Ampliar pré-visualização</span>
        </Button>
      </CabecalhoPrevia>

      <div id="previa-folha" className="relative">
        {pagina ? <Folha pagina={pagina} destaque={documento.cor} /> : null}
        {documento.exemplo ? (
          // Centrado na borda de cima, sobre a margem em branco da folha: não cobre
          // nenhum texto do documento.
          <p className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-texto px-3 py-0.5 text-xs font-semibold text-cartao shadow">
            Exemplo
          </p>
        ) : null}
      </div>

      <Paginacao
        id="previa-pagina-atual"
        atual={atual}
        total={total}
        mudar={escolher}
      />

      {ampliada && pagina ? (
        <Suspense fallback={null}>
          <Ampliacao
            pagina={pagina}
            destaque={documento.cor}
            mudar={escolher}
            fechou={() => ampliar(false)}
          />
        </Suspense>
      ) : null}
    </>
  );
}
