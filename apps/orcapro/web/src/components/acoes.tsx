"use client";

import { useRef, useState } from "react";

import type { EstadoGeracao, OrcamentoDocumento } from "../domain/tipos";
import { baixar } from "../lib/baixar";
import {
  IconeAlerta,
  IconeBaixar,
  IconeCadeado,
  IconeImpressora,
  IconeOlho,
} from "./icones";
import { Button, buttonVariants } from "./ui/button";

// Ações de exportação (contracts/ui.md, "Prévia e exportação"; FR-044–FR-047, FR-049;
// research §5; data-model.md EstadoGeracao). "Baixar PDF" valida; sem erros, gera no
// dispositivo e baixa. Pedidos durante a geração são ignorados (E31). Cada geração tem
// um número de tentativa: passado o limite de 20 s, ela vira falha e um resultado tardio
// é descartado (E33). O trabalho começa depois de o botão pintar "Gerando PDF…" (INP).
// O módulo do PDF (lib/pdf.ts) também é um chunk à parte, carregado no pré-carregamento
// ou no pedido (research §22); uma falha ao carregá-lo vira a mesma mensagem de falha.

const moduloPdf = () => import("../lib/pdf");

export const MENSAGEM_FALHA_PDF =
  "Não foi possível gerar o PDF. Seus dados continuam aqui.";

/** Espera a próxima pintura (`requestAnimationFrame`) e sai dela (`setTimeout`). */
function depoisDaPintura(): Promise<void> {
  return new Promise((resolver) => {
    requestAnimationFrame(() => setTimeout(resolver, 0));
  });
}

export interface GeracaoPdf {
  readonly geracao: EstadoGeracao;
  readonly baixarPdf: () => Promise<void>;
  readonly preCarregar: () => void;
}

/** Estado da geração, único na página. */
export function useGeracaoPdf({
  preparar,
  anunciar,
}: {
  /** Valida o formulário; devolve o documento e o nome do arquivo, ou `null` com erros. */
  readonly preparar: () => {
    readonly documento: OrcamentoDocumento;
    readonly nomeArquivo: string;
  } | null;
  readonly anunciar: (mensagem: string) => void;
}): GeracaoPdf {
  const [geracao, setGeracao] = useState<EstadoGeracao>({ fase: "ocioso" });
  const tentativaAtual = useRef(0);
  const gerando = useRef(false);
  const preCarregado = useRef(false);

  function preCarregar() {
    if (preCarregado.current) return;
    preCarregado.current = true;
    moduloPdf()
      .then((m) => m.preCarregarPdf())
      .catch(() => undefined);
  }

  async function baixarPdf() {
    if (gerando.current) return;
    const pronto = preparar();
    if (!pronto) return;

    const tentativa = ++tentativaAtual.current;
    gerando.current = true;
    setGeracao({ fase: "gerando", tentativa });
    anunciar("Gerando PDF…");
    try {
      await depoisDaPintura();
      const pdf = await moduloPdf();
      const arquivo = await pdf.comLimite(
        pdf.gerarPdf(pronto.documento),
        pdf.LIMITE_GERACAO_MS,
      );
      if (tentativa !== tentativaAtual.current) return;
      baixar(arquivo, pronto.nomeArquivo);
      setGeracao({ fase: "concluido", tentativa });
      anunciar("PDF gerado.");
    } catch {
      // Sem detalhes no console: a mensagem não pode carregar dados do orçamento.
      if (tentativa !== tentativaAtual.current) return;
      setGeracao({ fase: "falhou", tentativa });
      anunciar(MENSAGEM_FALHA_PDF);
    } finally {
      if (tentativa === tentativaAtual.current) gerando.current = false;
    }
  }

  return { geracao, baixarPdf, preCarregar };
}

/**
 * Ações junto à prévia: "Baixar PDF", "Imprimir orçamento" (secundária; FR-048), aviso
 * de falha e a mensagem de FR-049.
 */
export function Acoes({
  geracao,
  baixarPdf,
  preCarregar,
  imprimir,
}: GeracaoPdf & { readonly imprimir: () => void }) {
  const botao = useRef<HTMLButtonElement>(null);
  const ocupado = geracao.fase === "gerando";

  return (
    <div className="grid gap-3">
      <Button
        ref={botao}
        className="w-full"
        onClick={() => void baixarPdf()}
        onPointerEnter={preCarregar}
        onFocus={preCarregar}
        aria-busy={ocupado}
      >
        <IconeBaixar />
        {ocupado ? "Gerando PDF…" : "Baixar PDF"}
      </Button>
      <Button variante="secundaria" className="w-full" onClick={imprimir}>
        <IconeImpressora />
        Imprimir orçamento
      </Button>
      {geracao.fase === "falhou" ? (
        <div className="grid gap-2 rounded-lg border border-erro p-3 text-sm text-texto">
          <p className="flex items-start gap-1.5">
            <IconeAlerta className="mt-0.5 size-4 shrink-0 text-erro" />
            <span>{MENSAGEM_FALHA_PDF}</span>
          </p>
          <Button
            variante="contornada"
            onClick={() => {
              // O aviso some durante a nova tentativa: o foco vai ao botão principal.
              botao.current?.focus();
              void baixarPdf();
            }}
          >
            Tentar de novo
          </Button>
        </div>
      ) : null}
      <p className="flex items-start gap-1.5 text-sm text-texto-suave">
        <IconeCadeado className="mt-0.5 size-4 shrink-0" />
        <span>
          Os dados do orçamento são processados neste dispositivo e não são
          enviados a nenhum servidor. Nada fica guardado no navegador: fechar ou
          recarregar a página sem salvar o arquivo do orçamento apaga os dados.
        </span>
      </p>
    </div>
  );
}

/**
 * Barra fixa do celular (< 1024 px; FR-006; contracts/ui.md, "Layout"; research §16):
 * "Ver prévia" e "Baixar PDF", só enquanto a prévia está fora da janela e nenhum campo
 * tem foco, para nunca cobrir o campo nem a mensagem dele com o teclado aberto. Uma
 * linha, menos de 12% da altura da janela (guia `content-first-noise-reduction`); o
 * espaço dela fica reservado no fim da página e no `scroll-padding` (globals.css).
 */
export function BarraAcoes({
  visivel,
  verPrevia,
  geracao,
  baixarPdf,
  preCarregar,
}: GeracaoPdf & {
  readonly visivel: boolean;
  readonly verPrevia: () => void;
}) {
  const ocupado = geracao.fase === "gerando";
  return (
    <div
      role="region"
      aria-label="Ações do orçamento"
      hidden={!visivel}
      className="barra-acoes fixed inset-x-0 bottom-0 z-10 grid grid-cols-2 gap-2 border-t border-borda bg-cartao lg:hidden"
    >
      <a
        href="#previa"
        className={buttonVariants({
          variante: "secundaria",
          className: "px-2",
        })}
        onClick={(e) => {
          // Rola e põe o foco na prévia, sem mudar o endereço.
          e.preventDefault();
          verPrevia();
        }}
      >
        <IconeOlho />
        Ver prévia
      </a>
      <Button
        className="px-2"
        onClick={() => void baixarPdf()}
        onPointerEnter={preCarregar}
        onFocus={preCarregar}
        aria-busy={ocupado}
      >
        <IconeBaixar />
        {ocupado ? "Gerando PDF…" : "Baixar PDF"}
      </Button>
    </div>
  );
}
