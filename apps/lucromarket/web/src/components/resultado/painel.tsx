"use client";

import { useEffect, useRef, useState } from "react";

import { porcentagem, reais } from "../../domain/formatar";
import type {
  EstadoResultado,
  ResultadoLucro,
  Simulacao,
} from "../../domain/tipos";
import { cn } from "../../lib/utils";
import { IconeTendencia } from "../icones";
import { Composicao } from "./composicao";
import { CartaoEquilibrio } from "./equilibrio";
import { NotaEstimativa } from "./nota";

// Área "Resultado da venda" do modo "Quanto eu lucro" (contracts/ui.md, "Resultado:
// Quanto eu lucro"; research §8). A parte visual atualiza a cada render; o anúncio para
// leitor de tela espera 1.000 ms sem mudança.

export const ORIENTACAO_LUCRO =
  "Informe o preço de venda e o custo do produto para ver o resultado.";
export const CORRIJA_LUCRO =
  "Corrija os campos indicados para ver o resultado.";

const PAINEL: Record<EstadoResultado, { classe: string; rotulo: string }> = {
  lucro: {
    classe: "painel-lucro bg-painel-lucro",
    rotulo: "Lucro líquido estimado",
  },
  equilibrio: {
    classe: "painel-equilibrio bg-painel-equilibrio",
    rotulo: "Sem lucro nem prejuízo",
  },
  prejuizo: {
    classe: "painel-prejuizo bg-painel-prejuizo",
    rotulo: "Prejuízo estimado",
  },
};

/** Frase curta do anúncio (research §8). */
export function fraseLucro(simulacao: Simulacao<ResultadoLucro>): string {
  if (simulacao.tipo === "faltam") return ORIENTACAO_LUCRO;
  if (simulacao.tipo === "invalido") return CORRIJA_LUCRO;
  const r = simulacao.resultado;
  const margem = porcentagem(r.margemDecimos);
  switch (r.estado) {
    case "lucro":
      return `Lucro líquido estimado ${reais(r.lucro)}, margem ${margem}.`;
    case "equilibrio":
      return `Sem lucro nem prejuízo, margem ${margem}.`;
    case "prejuizo":
      return `Prejuízo estimado ${reais(r.lucro)}, margem ${margem}.`;
  }
}

/** Espera sem mudança antes de anunciar o resultado (research §8). */
const ESTAVEL_MS = 1_000;

/**
 * Texto do `role="status"` do resultado: a frase só entra depois de 1.000 ms estável e se
 * mudou desde o último anúncio. O exemplo do carregamento não é anunciado.
 */
export function useAnuncioResultado(frase: string): string {
  const [texto, setTexto] = useState("");
  const ultimo = useRef(frase);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (frase === ultimo.current) return;
      ultimo.current = frase;
      setTexto(frase);
    }, ESTAVEL_MS);
    return () => clearTimeout(timer);
  }, [frase]);
  return texto;
}

/** Cartão principal: rótulo, valor, selo de margem e "por unidade". */
export function PainelPrincipal({
  rotulo,
  valor,
  margemDecimos,
  estado,
}: {
  rotulo?: string;
  valor: number;
  margemDecimos: number;
  estado: EstadoResultado;
}) {
  const painel = PAINEL[estado];
  return (
    <div
      className={cn(
        "painel grid gap-4 rounded-cartao p-5 text-painel-texto sm:p-6",
        painel.classe,
      )}
    >
      <p className="flex items-center gap-2 text-sm font-semibold tracking-wide uppercase">
        <IconeTendencia className="size-4 shrink-0" />
        {rotulo ?? painel.rotulo}
      </p>
      <p className="numeros text-valor">{reais(valor)}</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="numeros rounded-full bg-selo-fundo px-3 py-1 text-sm font-semibold text-selo-texto">
          {porcentagem(margemDecimos)} de margem
        </p>
        <p className="text-sm">por unidade</p>
      </div>
    </div>
  );
}

function Mensagem({ texto }: { texto: string }) {
  return (
    <p className="rounded-cartao border border-dashed border-campo bg-cartao p-5 text-texto-suave">
      {texto}
    </p>
  );
}

export function ResultadoLucroArea({
  simulacao,
  exemplo,
}: {
  simulacao: Simulacao<ResultadoLucro>;
  exemplo: boolean;
}) {
  const anuncio = useAnuncioResultado(fraseLucro(simulacao));
  return (
    <>
      {simulacao.tipo === "ok" ? (
        <>
          <PainelPrincipal
            valor={simulacao.resultado.lucro}
            margemDecimos={simulacao.resultado.margemDecimos}
            estado={simulacao.resultado.estado}
          />
          <Composicao resultado={simulacao.resultado} />
          <CartaoEquilibrio equilibrio={simulacao.resultado.equilibrio} />
        </>
      ) : (
        <Mensagem texto={fraseLucro(simulacao)} />
      )}
      <NotaEstimativa exemplo={exemplo} />
      <p id="anuncio-resultado" role="status" className="sr-only">
        {anuncio}
      </p>
    </>
  );
}
