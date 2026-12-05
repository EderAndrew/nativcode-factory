"use client";

import { useRef, useState } from "react";

import type { EstadoGeracao, ReciboDocumento } from "../domain/tipos";
import { baixar } from "../lib/baixar";
import { gerarPdf, preCarregarPdf } from "../lib/pdf";
import { IconeBaixar } from "./icones";
import { Button } from "./ui/button";

// Ações do recibo (contracts/ui.md, "Ações e estados"). "Baixar PDF": valida; se tudo
// estiver certo, gera no dispositivo e baixa. Cliques durante a geração são ignorados
// (FR-056); a falha é recuperável e não mexe nos dados (FR-055). O trabalho pesado
// começa no quadro seguinte, depois de o botão pintar "Gerando PDF…", para o INP medir
// só a troca de estado (research §14).

/** Espera a próxima pintura (`requestAnimationFrame`) e sai dela (`setTimeout`). */
function depoisDaPintura(): Promise<void> {
  return new Promise((resolver) => {
    requestAnimationFrame(() => setTimeout(resolver, 0));
  });
}

interface PropsAcoes {
  /** Valida o formulário; devolve o documento e o nome do arquivo, ou `null` com erros. */
  readonly preparar: () => {
    documento: ReciboDocumento;
    nomeArquivo: string;
  } | null;
  readonly anunciar: (mensagem: string) => void;
}

export function Acoes({ preparar, anunciar }: PropsAcoes) {
  const [geracao, setGeracao] = useState<EstadoGeracao>("ocioso");
  const gerando = useRef(false);
  const preCarregado = useRef(false);
  const botao = useRef<HTMLButtonElement>(null);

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

  return (
    <div className="grid gap-3">
      <Button
        ref={botao}
        type="button"
        onClick={() => void baixarPdf()}
        onPointerEnter={preCarregar}
        onFocus={preCarregar}
        aria-busy={geracao === "gerando"}
        className="w-full"
      >
        <IconeBaixar />
        {geracao === "gerando" ? "Gerando PDF…" : "Baixar PDF"}
      </Button>
      {geracao === "falhou" && (
        <div className="grid gap-2 rounded-lg border border-erro p-3 text-sm text-texto">
          <p>Não foi possível gerar o PDF. Seus dados continuam aqui.</p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              // O aviso some durante a nova tentativa: o foco vai ao botão principal.
              botao.current?.focus();
              void baixarPdf();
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
