"use client";

import { useEffect, useRef, useState, type Dispatch } from "react";

import { buildCopyText } from "../../domain/copy-text";
import type { PricingResult } from "../../domain/types";
import { Button } from "../ui/button";
import type { CalculatorAction, CalculatorState } from "./use-calculator";

/** Tempo da mensagem de cópia na tela (research.md §8). */
const MENSAGEM_MS = 4_000;

const COPIADO = "Resultado copiado.";
const FALHOU = "Não foi possível copiar. Copie o texto abaixo.";

interface ResultActionsProps {
  result: PricingResult;
  /** Margem desejada em centésimos de ponto percentual; `null` se não for válida. */
  margem: bigint | null;
  copia: CalculatorState["copia"];
  textoManualVisivel: boolean;
  dispatch: Dispatch<CalculatorAction>;
  onLimpar: () => void;
}

/**
 * "Copiar resultado" e "Limpar campos" (contracts/ui.md, "Ações"; research.md §8;
 * modern-web-guidance "copy-button"). Async Clipboard, sem `execCommand`; a confirmação
 * fica num `role="status"` fora do botão, que nunca é desabilitado. Na falha, o mesmo texto
 * aparece num `<textarea readonly>`, selecionado e com foco.
 */
export function ResultActions({
  result,
  margem,
  copia,
  textoManualVisivel,
  dispatch,
  onLimpar,
}: ResultActionsProps) {
  const [mensagem, setMensagem] = useState("");
  const ultimaMensagem = useRef("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [falhas, setFalhas] = useState(0);
  const manual = useRef<HTMLTextAreaElement>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Depois de cada falha, o texto manual recebe o foco já selecionado.
  useEffect(() => {
    if (falhas === 0) return;
    manual.current?.focus();
    manual.current?.select();
  }, [falhas]);

  const texto =
    result.estado === "ok" && margem !== null
      ? buildCopyText(result, margem)
      : null;

  function informar(base: string) {
    // VoiceOver não repete uma mensagem igual à anterior: o espaço não separável a
    // diferencia sem ser lido.
    const nova = base === ultimaMensagem.current ? `${base} ` : base;
    ultimaMensagem.current = nova;
    setMensagem(nova);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      dispatch({ tipo: "fim-mensagem-copia" });
    }, MENSAGEM_MS);
  }

  async function copiar(valor: string) {
    try {
      await navigator.clipboard.writeText(valor);
      dispatch({ tipo: "copiar-ok" });
      informar(COPIADO);
    } catch {
      // Permissão negada ou API ausente (contexto não seguro).
      dispatch({ tipo: "copiar-falhou" });
      informar(FALHOU);
      setFalhas((n) => n + 1);
    }
  }

  function limpar() {
    clearTimeout(timer.current);
    onLimpar();
  }

  return (
    <div className="flex flex-col gap-3">
      {texto === null ? null : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button onClick={() => void copiar(texto)}>Copiar resultado</Button>
          <p
            id="mensagem-copia"
            role="status"
            className="font-medium text-brand-900"
          >
            {copia === "ociosa" ? "" : mensagem}
          </p>
        </div>
      )}
      {texto !== null && textoManualVisivel ? (
        <div className="flex flex-col gap-1">
          <label htmlFor="texto-do-resultado" className="font-medium text-ink">
            Texto do resultado
          </label>
          <textarea
            ref={manual}
            id="texto-do-resultado"
            readOnly
            rows={5}
            value={texto}
            className="w-full min-w-0 rounded-lg border border-border bg-white px-3 py-2 text-[max(1rem,1em)] text-ink tabular-nums"
          />
        </div>
      ) : null}
      <div>
        <Button variant="secondary" onClick={limpar}>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="size-[1.1em] shrink-0"
          >
            <path
              fillRule="evenodd"
              d="M15.31 11.43a5.5 5.5 0 0 1-9.2 2.47l-.69-.69h2.33a.75.75 0 0 0 0-1.5H4.18a.75.75 0 0 0-.75.75v3.57a.75.75 0 0 0 1.5 0v-2.24l.69.69a7 7 0 0 0 11.7-3.14.75.75 0 1 0-1.45-.4Zm1.26-7.94a.75.75 0 0 0-1.5 0v2.24l-.69-.69a7 7 0 0 0-11.7 3.14.75.75 0 0 0 1.45.4 5.5 5.5 0 0 1 9.2-2.47l.69.69h-2.33a.75.75 0 0 0 0 1.5h3.57a.75.75 0 0 0 .75-.75V3.49Z"
              clipRule="evenodd"
            />
          </svg>
          Limpar campos
        </Button>
      </div>
    </div>
  );
}
