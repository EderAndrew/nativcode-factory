// Ícones copiados do Lucide 0.462.0, como SVG inline (nenhuma dependência), pelo
// arquivo do OrçaPro (cópia, sem importar código de outro produto; Constitution II).
// Só os ícones usados; outros entram com as telas que precisarem deles.
//
// ISC License — Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as
// part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide
// Contributors 2022.
// Permission to use, copy, modify, and/or distribute this software for any purpose with
// or without fee is hereby granted, provided that the above copyright notice and this
// permission notice appear in all copies.
// THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD
// TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN
// NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR
// CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR
// PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION,
// ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
import type { ReactNode, SVGProps } from "react";

export type PropsIcone = Omit<SVGProps<SVGSVGElement>, "children">;

/**
 * Base comum (guia modern-web-guidance `icons`, "Working with SVG directly"):
 * decorativo por padrão (`aria-hidden`); o texto ao lado ou o `aria-label` do botão dá
 * o nome. A cor vem de `currentColor`.
 */
export function Icone({
  children,
  ...props
}: PropsIcone & { children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

/** percent */
export function IconePercentual(props: PropsIcone) {
  return (
    <Icone {...props}>
      <line x1="19" x2="5" y1="5" y2="19" />
      <circle cx="6.5" cy="6.5" r="2.5" />
      <circle cx="17.5" cy="17.5" r="2.5" />
    </Icone>
  );
}

/** chevron-down */
export function IconeSetaBaixo(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="m6 9 6 6 6-6" />
    </Icone>
  );
}

/** copy */
export function IconeCopiar(props: PropsIcone) {
  return (
    <Icone {...props}>
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </Icone>
  );
}

/** check */
export function IconeConfirmado(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M20 6 9 17l-5-5" />
    </Icone>
  );
}

/** trash-2 */
export function IconeLixeira(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <line x1="10" x2="10" y1="11" y2="17" />
      <line x1="14" x2="14" y1="11" y2="17" />
    </Icone>
  );
}

/** file-plus */
export function IconeNovoDocumento(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M9 15h6" />
      <path d="M12 18v-6" />
    </Icone>
  );
}

/** lock */
export function IconeCadeado(props: PropsIcone) {
  return (
    <Icone {...props}>
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </Icone>
  );
}

/** sun */
export function IconeSol(props: PropsIcone) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </Icone>
  );
}

/** moon */
export function IconeLua(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </Icone>
  );
}

/** undo-2 */
export function IconeDesfazer(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />
    </Icone>
  );
}

/** circle-alert */
export function IconeAlerta(props: PropsIcone) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </Icone>
  );
}

/** circle-check */
export function IconeCirculoConfirmado(props: PropsIcone) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </Icone>
  );
}

/** tag */
export function IconeEtiqueta(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
      <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
    </Icone>
  );
}

/** lightbulb */
export function IconeLampada(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
      <path d="M9 18h6" />
      <path d="M10 22h4" />
    </Icone>
  );
}

/** info */
export function IconeInfo(props: PropsIcone) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </Icone>
  );
}

/** circle-question-mark (ajuda dos campos) */
export function IconeAjuda(props: PropsIcone) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </Icone>
  );
}
