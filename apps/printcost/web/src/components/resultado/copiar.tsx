"use client";

import { useEffect, useRef, useState } from "react";

import { copiarTexto, diferenciarRepeticao } from "../../lib/copiar";
import { IconeAlerta, IconeConfirmado, IconeCopiar } from "../icones";

// "Copiar resultado" (contracts/ui.md, "Copiar"; research §10; FR-013; guia
// modern-web-guidance `copy-button`). O status fica fora do botão (os filhos de um
// botão são apresentacionais e uma região viva ali não é anunciada com segurança), é a
// mesma mensagem para quem vê e para o leitor de tela e é limpo depois de 3 s. O botão
// nunca é desabilitado: copiar é idempotente e cliques repetidos reiniciam o tempo. O
// clique chama a cópia diretamente, em vez de Invoker Commands (adaptação ao React).

const COPIADO = "Resultado copiado";
const FALHOU =
  "Não foi possível copiar. Selecione o texto abaixo e copie manualmente.";
/** Tempo da mensagem na tela (research §10). */
const MENSAGEM_MS = 3_000;

type Estado = "ocioso" | "copiado" | "falhou";

export function Copiar({ texto }: { texto: string }) {
  const [estado, setEstado] = useState<Estado>("ocioso");
  const [mensagem, setMensagem] = useState("");
  const [manualVisivel, setManualVisivel] = useState(false);
  const [falhas, setFalhas] = useState(0);
  const ultima = useRef("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const manual = useRef<HTMLTextAreaElement>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Depois de cada falha, o texto manual recebe o foco já selecionado.
  useEffect(() => {
    if (falhas === 0) return;
    manual.current?.focus();
    manual.current?.select();
  }, [falhas]);

  function informar(novo: Exclude<Estado, "ocioso">) {
    const texto = diferenciarRepeticao(
      novo === "copiado" ? COPIADO : FALHOU,
      ultima.current,
    );
    ultima.current = texto;
    clearTimeout(timer.current);
    setEstado(novo);
    setMensagem(texto);
    timer.current = setTimeout(() => {
      setEstado("ocioso");
      setMensagem("");
    }, MENSAGEM_MS);
  }

  async function copiar() {
    if (await copiarTexto(texto)) {
      setManualVisivel(false);
      informar("copiado");
    } else {
      setManualVisivel(true);
      informar("falhou");
      setFalhas((n) => n + 1);
    }
  }

  const Icone =
    estado === "copiado"
      ? IconeConfirmado
      : estado === "falhou"
        ? IconeAlerta
        : IconeCopiar;

  return (
    <div className="mt-6 grid gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={() => void copiar()}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-destaque px-4 py-2 font-semibold text-painel transition-colors hover:underline motion-safe:transition-[color,background-color,scale] motion-safe:active:scale-[0.98] [&_svg]:size-5 [&_svg]:shrink-0"
        >
          <Icone />
          Copiar resultado
        </button>
        <p
          id="mensagem-copia"
          role="status"
          className="min-w-0 text-sm font-medium text-painel-texto"
        >
          {mensagem}
        </p>
      </div>
      {manualVisivel ? (
        <div className="grid gap-1">
          <label
            htmlFor="resumo-manual"
            className="text-sm font-medium text-painel-texto"
          >
            Resumo do resultado
          </label>
          <textarea
            ref={manual}
            id="resumo-manual"
            readOnly
            rows={8}
            value={texto}
            className="numeros w-full min-w-0 resize-y rounded-lg border border-painel-suave bg-painel-sub px-3 py-2 text-[max(1rem,1em)] text-painel-texto"
          />
        </div>
      ) : null}
    </div>
  );
}
