"use client";

import type { ReactNode } from "react";

import { reviseCampos } from "../../lib/mensagens";
import { IconeAlerta } from "../icones";

// Seção expansível (research §10; guia `accordion`): `<details>` nativo, não exclusivo
// (sem `name`), com o `<summary>` sem heading. O resumo (FR-009) só aparece com a seção
// fechada; o aviso de erro aparece sempre que a seção tem campo com erro visível, em
// texto e com ícone, nunca só pela cor. O conteúdo fechado continua encontrável pelo
// "Localizar" do navegador. A animação de abertura está em `globals.css`, só sem
// `prefers-reduced-motion` (NFR-011).

export function Secao({
  id,
  nome,
  icone,
  resumo,
  erros,
  aberta,
  alternar,
  children,
}: {
  readonly id: string;
  readonly nome: string;
  readonly icone: ReactNode;
  /** Resumo da seção fechada; vazio quando nada foi preenchido. */
  readonly resumo?: string;
  /** Campos com erro visível na seção. */
  readonly erros: number;
  readonly aberta: boolean;
  readonly alternar: (aberta: boolean) => void;
  readonly children: ReactNode;
}) {
  return (
    <details
      id={id}
      open={aberta}
      onToggle={(e) => {
        const agora = e.currentTarget.open;
        if (agora !== aberta) alternar(agora);
      }}
      className="secao rounded-xl border border-borda bg-cartao"
    >
      <summary className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl px-4 py-3">
        <span className="text-primaria [&_svg]:size-5" aria-hidden="true">
          {icone}
        </span>
        <span className="grid min-w-0 flex-1">
          <span className="font-semibold text-texto">{nome}</span>
          {!aberta && resumo ? (
            <span className="truncate text-sm text-texto-suave">{resumo}</span>
          ) : null}
          {erros > 0 ? (
            <span className="inline-flex items-center gap-1 text-sm font-medium text-erro">
              <IconeAlerta className="size-4" />
              {reviseCampos(erros)}
            </span>
          ) : null}
        </span>
      </summary>
      <div className="grid gap-4 border-t border-borda p-4">{children}</div>
    </details>
  );
}
