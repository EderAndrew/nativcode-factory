import { IconeAlerta } from "./icones";
import { Button } from "./ui/button";

// Aviso de exemplo (contracts/ui.md, "Aviso de exemplo"; FR-016): faixa no topo de "Sua
// impressão", `role="note"`, com o atalho "Sair do exemplo" (mesmo efeito de "Nova
// impressão"). Fica enquanto o exemplo estiver ativo, mesmo com campos alterados.

export function AvisoExemplo({ onSair }: { onSair: () => void }) {
  return (
    <div
      role="note"
      className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-cartao border border-divisoria bg-dica-fundo p-4 text-dica-texto"
    >
      <p className="flex min-w-0 flex-1 basis-60 gap-2">
        <IconeAlerta className="mt-0.5 size-5 shrink-0" />
        <span>
          Exemplo com valores ilustrativos, não recomendações de consumo,
          tarifa, vida útil ou margem.
        </span>
      </p>
      <Button variante="secundaria" onClick={onSair}>
        Sair do exemplo
      </Button>
    </div>
  );
}
