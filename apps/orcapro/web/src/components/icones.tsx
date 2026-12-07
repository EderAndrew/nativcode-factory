// Ícones copiados do Lucide 0.462.0 (research §14), como SVG inline: nenhuma dependência.
// Lista de research §14; "file-signature" não existe nessa versão, e "handshake" cobre
// a seção de assinaturas. `IconeAlerta` (circle-alert) acompanha os avisos de erro.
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
function Icone({ children, ...props }: PropsIcone & { children: ReactNode }) {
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

/** file-text */
export function IconeDocumento(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M10 9H8" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
    </Icone>
  );
}

/** user */
export function IconeUsuario(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </Icone>
  );
}

/** building */
export function IconePredio(props: PropsIcone) {
  return (
    <Icone {...props}>
      <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
      <path d="M9 22v-4h6v4" />
      <path d="M8 6h.01" />
      <path d="M16 6h.01" />
      <path d="M12 6h.01" />
      <path d="M12 10h.01" />
      <path d="M12 14h.01" />
      <path d="M16 10h.01" />
      <path d="M16 14h.01" />
      <path d="M8 10h.01" />
      <path d="M8 14h.01" />
    </Icone>
  );
}

/** calendar */
export function IconeCalendario(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
    </Icone>
  );
}

/** list */
export function IconeLista(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M3 12h.01" />
      <path d="M3 18h.01" />
      <path d="M3 6h.01" />
      <path d="M8 12h13" />
      <path d="M8 18h13" />
      <path d="M8 6h13" />
    </Icone>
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

/** handshake */
export function IconeAperto(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="m11 17 2 2a1 1 0 1 0 3-3" />
      <path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4" />
      <path d="m21 3 1 11h-2" />
      <path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" />
      <path d="M3 4h8" />
    </Icone>
  );
}

/** palette */
export function IconePaleta(props: PropsIcone) {
  return (
    <Icone {...props}>
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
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

/** plus */
export function IconeMais(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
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

/** arrow-up */
export function IconeSubir(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="m5 12 7-7 7 7" />
      <path d="M12 19V5" />
    </Icone>
  );
}

/** arrow-down */
export function IconeDescer(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M12 5v14" />
      <path d="m19 12-7 7-7-7" />
    </Icone>
  );
}

/** ellipsis-vertical (antigo more-vertical) */
export function IconeMaisOpcoes(props: PropsIcone) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="12" r="1" />
      <circle cx="12" cy="5" r="1" />
      <circle cx="12" cy="19" r="1" />
    </Icone>
  );
}

/** download */
export function IconeBaixar(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" x2="12" y1="15" y2="3" />
    </Icone>
  );
}

/** printer */
export function IconeImpressora(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6" />
      <rect x="6" y="14" width="12" height="8" rx="1" />
    </Icone>
  );
}

/** folder-open */
export function IconePastaAberta(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />
    </Icone>
  );
}

/** save */
export function IconeSalvar(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" />
      <path d="M7 3v4a1 1 0 0 0 1 1h7" />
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

/** eye */
export function IconeOlho(props: PropsIcone) {
  return (
    <Icone {...props}>
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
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
