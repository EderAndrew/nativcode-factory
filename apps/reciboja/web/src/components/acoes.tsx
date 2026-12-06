"use client";

import { useRef, useState, type MouseEvent, type Ref } from "react";

import type { EstadoGeracao, ReciboDocumento } from "../domain/tipos";
import { baixar } from "../lib/baixar";
import { gerarPdf, preCarregarPdf } from "../lib/pdf";
import {
  IconeBaixar,
  IconeDesfazer,
  IconeImpressora,
  IconeOlho,
} from "./icones";
import { Button, buttonVariants } from "./ui/button";

// Ações do recibo (contracts/ui.md, "Ações e estados" e "Layout"). "Baixar PDF": valida;
// se tudo estiver certo, gera no dispositivo e baixa. Cliques durante a geração são
// ignorados (FR-056); a falha é recuperável e não mexe nos dados (FR-055). O trabalho
// pesado começa no quadro seguinte, depois de o botão pintar "Gerando PDF…", para o INP
// medir só a troca de estado (research §14). O mesmo estado serve às ações da prévia e
// à barra fixa do celular (US5).

/** Espera a próxima pintura (`requestAnimationFrame`) e sai dela (`setTimeout`). */
function depoisDaPintura(): Promise<void> {
  return new Promise((resolver) => {
    requestAnimationFrame(() => setTimeout(resolver, 0));
  });
}

interface PropsGeracao {
  /** Valida o formulário; devolve o documento e o nome do arquivo, ou `null` com erros. */
  readonly preparar: () => {
    documento: ReciboDocumento;
    nomeArquivo: string;
  } | null;
  readonly anunciar: (mensagem: string) => void;
}

export interface GeracaoPdf {
  readonly geracao: EstadoGeracao;
  readonly baixarPdf: () => Promise<void>;
  readonly preCarregar: () => void;
}

/** Estado da geração (data-model.md, EstadoGeracao), único na página. */
export function useGeracaoPdf({
  preparar,
  anunciar,
}: PropsGeracao): GeracaoPdf & {
  /** Volta a "ocioso" (ao limpar), exceto durante uma geração. */
  readonly reiniciar: () => void;
} {
  const [geracao, setGeracao] = useState<EstadoGeracao>("ocioso");
  const gerando = useRef(false);
  const preCarregado = useRef(false);

  function preCarregar() {
    if (preCarregado.current) return;
    preCarregado.current = true;
    preCarregarPdf();
  }

  async function baixarPdf() {
    if (gerando.current) return;
    const pronto = preparar();
    if (!pronto) return;

    gerando.current = true;
    setGeracao("gerando");
    anunciar("Gerando o PDF…");
    try {
      await depoisDaPintura();
      const arquivo = await gerarPdf(pronto.documento);
      baixar(arquivo, pronto.nomeArquivo);
      setGeracao("concluido");
      anunciar("PDF gerado.");
    } catch {
      // Sem detalhes no console: a mensagem não pode carregar dados do recibo.
      setGeracao("falhou");
      anunciar("Não foi possível gerar o PDF. Seus dados continuam aqui.");
    } finally {
      gerando.current = false;
    }
  }

  function reiniciar() {
    if (!gerando.current) setGeracao("ocioso");
  }

  return { geracao, baixarPdf, preCarregar, reiniciar };
}

function BotaoPdf({
  geracao,
  baixarPdf,
  preCarregar,
  ...props
}: GeracaoPdf & {
  readonly className?: string;
  readonly ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <Button
      {...props}
      type="button"
      onClick={() => void baixarPdf()}
      onPointerEnter={preCarregar}
      onFocus={preCarregar}
      aria-busy={geracao === "gerando"}
    >
      <IconeBaixar />
      {geracao === "gerando" ? "Gerando PDF…" : "Baixar PDF"}
    </Button>
  );
}

/**
 * Ações junto à prévia. "Imprimir" (secundária) valida como "Baixar PDF" e só então
 * abre a impressão do navegador (FR-058, FR-062); cancelar não muda nada. "Limpar"
 * recomeça o recibo, com confirmação se houver dados (FR-063–FR-068).
 */
export function Acoes({
  imprimir,
  limpar,
  ...geracao
}: GeracaoPdf & {
  readonly imprimir: () => void;
  readonly limpar: () => void;
}) {
  const botao = useRef<HTMLButtonElement>(null);

  return (
    <div className="grid gap-3">
      <BotaoPdf {...geracao} ref={botao} className="w-full" />
      <Button
        type="button"
        variant="secondary"
        className="w-full"
        onClick={imprimir}
      >
        <IconeImpressora />
        Imprimir
      </Button>
      <Button type="button" variant="ghost" className="w-full" onClick={limpar}>
        <IconeDesfazer />
        Limpar
      </Button>
      {geracao.geracao === "falhou" && (
        <div className="grid gap-2 rounded-lg border border-erro p-3 text-sm text-texto">
          <p>Não foi possível gerar o PDF. Seus dados continuam aqui.</p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              // O aviso some durante a nova tentativa: o foco vai ao botão principal.
              botao.current?.focus();
              void geracao.baixarPdf();
            }}
          >
            Tentar de novo
          </Button>
        </div>
      )}
      <p className="text-sm text-texto-suave">
        O PDF inclui apenas o recibo, sem os campos do formulário.
      </p>
    </div>
  );
}

/** Link "Ver prévia": leva à prévia e põe o foco nela, sem mudar o endereço. */
export function LinkPrevia({
  verPrevia,
  className,
}: {
  readonly verPrevia: () => void;
  readonly className?: string;
}) {
  return (
    <a
      href="#previa"
      className={className}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
        verPrevia();
      }}
    >
      <IconeOlho />
      Ver prévia
    </a>
  );
}

/**
 * Barra fixa do celular (< 1024 px): "Baixar PDF" e "Ver prévia", só enquanto a prévia
 * não está visível e nenhum campo tem foco, para nunca cobrir o campo nem a mensagem
 * dele. A página reserva o espaço da barra embaixo (contracts/ui.md, "Layout").
 */
export function BarraAcoes({
  visivel,
  verPrevia,
  ...geracao
}: GeracaoPdf & {
  readonly visivel: boolean;
  readonly verPrevia: () => void;
}) {
  return (
    <div
      role="region"
      aria-label="Ações do recibo"
      hidden={!visivel}
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-2 gap-2 border-t border-borda bg-cartao p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <BotaoPdf {...geracao} className="px-2" />
      <LinkPrevia
        verPrevia={verPrevia}
        className={buttonVariants({ variant: "secondary", className: "px-2" })}
      />
    </div>
  );
}
