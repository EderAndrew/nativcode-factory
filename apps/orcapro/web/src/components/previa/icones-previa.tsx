import { Icone, type PropsIcone } from "../icones";

// Ícones usados só pela prévia e pela ampliação (Lucide 0.462.0, licença ISC em
// ../icones.tsx). Ficam aqui, e não em ../icones.tsx, para irem com o chunk da prévia:
// importados de um módulo que o JS inicial também usa, o Turbopack os punha no lote
// inicial (research §22).

/** chevron-left */
export function IconeSetaEsquerda(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="m15 18-6-6 6-6" />
    </Icone>
  );
}

/** chevron-right */
export function IconeSetaDireita(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="m9 18 6-6-6-6" />
    </Icone>
  );
}

/** maximize */
export function IconeAmpliar(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M8 3H5a2 2 0 0 0-2 2v3" />
      <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
      <path d="M3 16v3a2 2 0 0 0 2 2h3" />
      <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
    </Icone>
  );
}

/** x */
export function IconeFechar(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </Icone>
  );
}
