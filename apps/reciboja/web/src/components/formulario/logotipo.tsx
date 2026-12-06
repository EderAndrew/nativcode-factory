"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

import type { ErroLogotipo, Logotipo } from "../../domain/tipos";
import { processarLogotipo } from "../../lib/logotipo";
import { cn } from "../../lib/utils";
import { IconeAlerta } from "../icones";
import { Button, buttonVariants } from "../ui/button";

// Controle do logotipo (contracts/ui.md, "Campos"; guia `forms`). O `input type=file`
// nativo fica visualmente escondido, mas focável, dentro de um rótulo com cara de
// botão: teclado, leitor de tela e seletor do sistema continuam os do navegador. A
// recusa é anunciada em `role=status` junto ao controle e mantém o logotipo anterior.

const MENSAGEM: Record<ErroLogotipo, string> = {
  formato: "Este arquivo não é PNG, JPEG nem WebP.",
  tamanho: "O arquivo tem mais de 2 MB. Escolha uma imagem menor.",
  dimensoes: "A imagem é grande demais (máximo de 6000 px de lado).",
  corrompido: "Não foi possível abrir esta imagem. Tente outro arquivo.",
};

const ID = "logotipo";

interface PropsLogotipo {
  readonly logotipo: Logotipo | null;
  readonly alterar: (logotipo: Logotipo | null) => void;
}

export function ControleLogotipo({ logotipo, alterar }: PropsLogotipo) {
  const [mensagem, setMensagem] = useState("");
  const entrada = useRef<HTMLInputElement>(null);
  // Só o último arquivo escolhido vale, mesmo que um anterior termine depois.
  const pedido = useRef(0);
  // Ao sair (limpar recria o formulário), um arquivo ainda em processamento é ignorado.
  useEffect(() => {
    const pedidos = pedido;
    return () => {
      pedidos.current++;
    };
  }, []);

  async function escolher(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    // Esvazia o controle: escolher o mesmo arquivo de novo dispara `change`.
    evento.target.value = "";
    if (!arquivo) return;
    const atual = ++pedido.current;
    const resultado = await processarLogotipo(arquivo);
    if (atual !== pedido.current) return;
    if ("erro" in resultado) {
      setMensagem(MENSAGEM[resultado.erro]);
      return;
    }
    setMensagem("");
    alterar(resultado);
  }

  function remover() {
    pedido.current++;
    setMensagem("");
    alterar(null);
    // O botão "Remover" some: o foco volta ao controle de arquivo.
    entrada.current?.focus();
  }

  return (
    <div className="grid gap-1.5">
      <p id={`${ID}-rotulo`} className="text-sm font-medium text-texto">
        Logotipo
        <span className="font-normal text-texto-suave"> (opcional)</span>
      </p>

      {logotipo && (
        <div className="flex min-w-0 items-center gap-3">
          {/* Fundo branco: é como o logotipo aparece no documento (E18). */}
          <img
            src={logotipo.dataUrl}
            width={logotipo.largura}
            height={logotipo.altura}
            alt=""
            className="h-12 w-auto max-w-32 rounded-md border border-borda bg-white object-contain p-1"
          />
          <span className="truncate text-sm text-texto-suave">
            {logotipo.nome}
          </span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <label
          className={cn(
            buttonVariants({ variant: "secondary" }),
            "cursor-pointer has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-primaria",
          )}
        >
          <input
            ref={entrada}
            id={ID}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-labelledby={`${ID}-rotulo ${ID}-acao`}
            aria-describedby={`${ID}-ajuda ${ID}-mensagem`}
            onChange={escolher}
          />
          <span id={`${ID}-acao`}>
            {logotipo ? "Trocar" : "Escolher imagem"}
          </span>
        </label>
        {logotipo && (
          <Button
            variant="secondary"
            aria-label="Remover logotipo"
            onClick={remover}
          >
            Remover
          </Button>
        )}
      </div>

      <p id={`${ID}-ajuda`} className="text-sm text-texto-suave">
        PNG, JPEG ou WebP, até 2 MB
      </p>
      {/* Sempre no DOM (vazia quando não há recusa), para o anúncio funcionar. */}
      <p
        id={`${ID}-mensagem`}
        role="status"
        className="flex items-start gap-1.5 text-sm font-medium text-erro"
      >
        {mensagem && (
          <>
            <IconeAlerta className="mt-0.5 size-4 shrink-0" />
            <span>{mensagem}</span>
          </>
        )}
      </p>
    </div>
  );
}
