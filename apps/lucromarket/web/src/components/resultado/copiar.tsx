"use client";

import { useEffect, useRef, useState } from "react";

import { copiarTexto, diferenciarRepeticao } from "../../lib/copiar";
import { IconeAlerta, IconeCirculoConfirmado, IconeCopiar } from "../icones";
import { Button } from "../ui/button";

// "Copiar resultado" (contracts/ui.md, "Ações" e "Resumo copiável"; research §12; guia
// modern-web-guidance `copy-button`). O status fica fora do botão (os filhos de um botão
// são apresentacionais e uma região viva ali não é anunciada com segurança), é a mesma
// mensagem para quem vê e para o leitor de tela e é limpo depois de 3 s. O botão nunca é
// desabilitado: copiar é idempotente e cliques repetidos reiniciam o tempo. O clique
// chama a cópia diretamente, em vez de Invoker Commands (adaptação ao React; o texto vem
// do estado, não de um elemento da página). Na falha, o texto aparece num `<textarea
// readonly>` já selecionado e focado.

const COPIADO = "Resultado copiado";
const FALHOU =
  "Não foi possível copiar. Selecione o texto abaixo e copie manualmente.";
/** Tempo da mensagem na tela (research §12). */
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
    const frase = diferenciarRepeticao(
      novo === "copiado" ? COPIADO : FALHOU,
      ultima.current,
    );
    ultima.current = frase;
    clearTimeout(timer.current);
    setEstado(novo);
    setMensagem(frase);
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

  // Ícone troca com o resultado: o estado não depende só da cor (guia `copy-button`).
  const Icone =
    estado === "copiado"
      ? IconeCirculoConfirmado
      : estado === "falhou"
        ? IconeAlerta
        : IconeCopiar;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button variante="secundaria" onClick={() => void copiar()}>
          <Icone />
          Copiar resultado
        </Button>
        <p
          id="mensagem-copia"
          role="status"
          className="min-w-0 text-sm font-semibold text-texto-suave"
        >
          {mensagem}
        </p>
      </div>
      {manualVisivel ? (
        <div className="grid gap-1.5">
          <label htmlFor="resumo-manual" className="text-sm font-semibold">
            Resumo do resultado
          </label>
          <textarea
            ref={manual}
            id="resumo-manual"
            readOnly
            rows={8}
            value={texto}
            className="numeros w-full min-w-0 resize-y rounded-campo border border-campo bg-cartao px-3 py-2 text-[max(1rem,1em)] text-texto"
          />
        </div>
      ) : null}
    </div>
  );
}
