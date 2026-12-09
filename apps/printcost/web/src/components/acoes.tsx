"use client";

import { useState } from "react";

import { ConfirmarRestaurar } from "./confirmar";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";

// Barra de ações do formulário (contracts/ui.md, "Barra de ações do formulário"; FR-014,
// FR-015, FR-016; research §11 e §12): "Nova impressão", "Ver um exemplo", "Restaurar
// tudo" (discreto, com confirmação) e a opção "Lembrar configurações neste dispositivo".

const AJUDA_ID = "lembrar-ajuda";
const AJUDA =
  "Guarda preço e peso do rolo, potência, tarifa e dados da impressora. Os dados da peça nunca são guardados.";
const AJUDA_INDISPONIVEL =
  "Não é possível guardar neste dispositivo. A calculadora funciona normalmente.";

export function Acoes({
  lembrar,
  armazenamentoDisponivel,
  onNovaImpressao,
  onExemplo,
  onLembrar,
  onRestaurarTudo,
}: {
  readonly lembrar: boolean;
  readonly armazenamentoDisponivel: boolean;
  readonly onNovaImpressao: () => void;
  readonly onExemplo: () => void;
  readonly onLembrar: (ativo: boolean) => void;
  readonly onRestaurarTudo: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variante="secundaria" onClick={onNovaImpressao}>
          Nova impressão
        </Button>
        <Button variante="secundaria" onClick={onExemplo}>
          Ver um exemplo
        </Button>
        <Button variante="fantasma" onClick={() => setConfirmando(true)}>
          Restaurar tudo
        </Button>
      </div>
      <div className="grid gap-1">
        <Checkbox
          id="lembrar"
          checked={lembrar && armazenamentoDisponivel}
          disabled={!armazenamentoDisponivel}
          aria-describedby={AJUDA_ID}
          onChange={(evento) => onLembrar(evento.target.checked)}
          className="font-medium"
        >
          Lembrar configurações neste dispositivo
        </Checkbox>
        {/* Os dois textos ocupam a mesma célula: a altura é a do maior, e a troca para
            "indisponível" logo após a hidratação não desloca o layout (research §11). */}
        <div className="grid text-sm text-texto-suave">
          <p
            id={armazenamentoDisponivel ? AJUDA_ID : undefined}
            className={`col-start-1 row-start-1 ${armazenamentoDisponivel ? "" : "invisible"}`}
            aria-hidden={armazenamentoDisponivel ? undefined : "true"}
          >
            {AJUDA}
          </p>
          <p
            id={armazenamentoDisponivel ? undefined : AJUDA_ID}
            className={`col-start-1 row-start-1 ${armazenamentoDisponivel ? "invisible" : ""}`}
            aria-hidden={armazenamentoDisponivel ? "true" : undefined}
          >
            {AJUDA_INDISPONIVEL}
          </p>
        </div>
      </div>
      {confirmando ? (
        <ConfirmarRestaurar
          onDecidir={(confirmado) => {
            setConfirmando(false);
            if (confirmado) onRestaurarTudo();
          }}
        />
      ) : null}
    </div>
  );
}
