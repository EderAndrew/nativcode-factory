"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { porcentagem, reais } from "../../domain/formatar";
import type {
  EstadoResultado,
  MotivoSemPreco,
  ResultadoLucro,
  ResultadoPreco,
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

/**
 * Espera sem mudança antes de anunciar o resultado (research §8). O `role="status"` fica
 * na calculadora, fora das áreas de cada modo, para a troca de modo também ser anunciada.
 */
const ESTAVEL_MS = 1_000;

/** Espera do aviso para não falar por cima do campo que recebe o foco (research §8). */
const ATRASO_AVISO_MS = 500;

/**
 * Texto do `role="status"` do resultado: a frase só entra depois de 1.000 ms estável e se
 * mudou desde o último anúncio. O exemplo do carregamento não é anunciado.
 *
 * `avisar(mensagem, fraseSeguinte)` põe um aviso no lugar da frase (ex.: "Simulação
 * limpa", User Story 6) e dá `fraseSeguinte` como já anunciada, para a orientação do
 * estado novo não tomar o lugar do aviso. Esvaziar antes de escrever repete o aviso
 * quando a ação se repete.
 */
export function useAnuncioResultado(frase: string) {
  const [texto, setTexto] = useState("");
  const ultimo = useRef(frase);
  const aviso = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (frase === ultimo.current) return;
      ultimo.current = frase;
      clearTimeout(aviso.current);
      setTexto(frase);
    }, ESTAVEL_MS);
    return () => clearTimeout(timer);
  }, [frase]);
  useEffect(() => () => clearTimeout(aviso.current), []);

  const avisar = useCallback((mensagem: string, fraseSeguinte: string) => {
    ultimo.current = fraseSeguinte;
    clearTimeout(aviso.current);
    setTexto("");
    aviso.current = setTimeout(() => setTexto(mensagem), ATRASO_AVISO_MS);
  }, []);

  return { texto, avisar };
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

// --- Modo "Que preço cobrar" (contracts/ui.md, "Resultado: Que preço cobrar") ---

export const ORIENTACAO_PRECO =
  "Informe o custo do produto e a margem desejada para ver o preço.";
export const CORRIJA_PRECO = "Corrija os campos indicados para ver o preço.";

const SEM_PRECO: Record<MotivoSemPreco, string> = {
  "percentuais-100":
    "Comissão, impostos e margem desejada somam 100% ou mais. Diminua a margem ou as taxas para calcular um preço.",
  "custos-zerados":
    "Informe ao menos um custo por unidade ou a tarifa fixa maior que zero para calcular um preço.",
  "acima-do-limite":
    "O preço necessário passa de R$ 1.000.000,00. Revise a margem ou as taxas.",
};

/** Frase do resultado do modo "preço": a do anúncio e a da área sem preço. */
export function frasePreco(simulacao: Simulacao<ResultadoPreco>): string {
  if (simulacao.tipo === "faltam") return ORIENTACAO_PRECO;
  if (simulacao.tipo === "invalido") return CORRIJA_PRECO;
  const r = simulacao.resultado;
  return r.tipo === "ok"
    ? `Preço sugerido ${reais(r.preco)}.`
    : SEM_PRECO[r.motivo];
}

export function ResultadoPrecoArea({
  simulacao,
  exemplo,
  margemZero,
}: {
  simulacao: Simulacao<ResultadoPreco>;
  exemplo: boolean;
  /** Margem desejada informada como 0%: o preço sugerido é o de equilíbrio. */
  margemZero: boolean;
}) {
  const frase = frasePreco(simulacao);
  const preco =
    simulacao.tipo === "ok" && simulacao.resultado.tipo === "ok"
      ? simulacao.resultado
      : null;
  return (
    <>
      {preco ? (
        <>
          <PainelPrincipal
            rotulo="Preço de venda sugerido"
            valor={preco.preco}
            margemDecimos={preco.resultado.margemDecimos}
            estado="lucro"
          />
          <div className="grid gap-1 rounded-cartao border border-divisoria bg-cartao p-4 sm:px-6">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold">
              Lucro líquido estimado
              <span className="numeros text-marca">
                {reais(preco.resultado.lucro)}
              </span>
            </p>
            {margemZero ? (
              <p className="text-nota text-texto-suave">
                Você escolheu não incluir lucro: este é o preço de equilíbrio.
              </p>
            ) : null}
          </div>
          <Composicao resultado={preco.resultado} />
          <CartaoEquilibrio equilibrio={preco.resultado.equilibrio} />
        </>
      ) : (
        <Mensagem texto={frase} />
      )}
      <NotaEstimativa exemplo={exemplo} />
    </>
  );
}

export function ResultadoLucroArea({
  simulacao,
  exemplo,
}: {
  simulacao: Simulacao<ResultadoLucro>;
  exemplo: boolean;
}) {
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
    </>
  );
}
