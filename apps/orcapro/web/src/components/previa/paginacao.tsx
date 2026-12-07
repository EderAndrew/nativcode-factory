import { IconeSetaDireita, IconeSetaEsquerda } from "./icones-previa";
import { Button } from "../ui/button";

// Controles de página (contracts/ui.md, "Prévia e exportação"; research §16), usados na
// prévia e na ampliação. Nos limites, o botão fica `aria-disabled` (não `disabled`): o
// foco não se perde quando a pessoa chega à primeira ou à última página. A região
// `role="status"` existe sempre, para anunciar "Página X de Y" quando houver mais de uma.

export function Paginacao({
  id,
  atual,
  total,
  mudar,
}: {
  /** Identificador do texto "Página X de Y". */
  readonly id?: string;
  readonly atual: number;
  readonly total: number;
  readonly mudar: (pagina: number) => void;
}) {
  const varias = total > 1;
  const primeira = atual <= 1;
  const ultima = atual >= total;
  return (
    <div className="flex items-center justify-between gap-2">
      {varias ? (
        <Button
          variante="contornada"
          tamanho="icone"
          aria-label="Página anterior"
          aria-disabled={primeira || undefined}
          onClick={() => {
            if (!primeira) mudar(atual - 1);
          }}
        >
          <IconeSetaEsquerda />
        </Button>
      ) : null}
      <p id={id} role="status" className="text-sm tabular-nums">
        {varias ? `Página ${atual} de ${total}` : ""}
      </p>
      {varias ? (
        <Button
          variante="contornada"
          tamanho="icone"
          aria-label="Próxima página"
          aria-disabled={ultima || undefined}
          onClick={() => {
            if (!ultima) mudar(atual + 1);
          }}
        >
          <IconeSetaDireita />
        </Button>
      ) : null}
    </div>
  );
}
