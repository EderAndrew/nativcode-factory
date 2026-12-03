"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";

import {
  ACAO_DO_CONTATO,
  LIMITES_DO_CONTATO,
  TEXTOS_DO_CONTATO,
} from "../content/contato";
import { buttonVariants } from "./ui/button";

type Estado =
  "inicial" | "enviando" | "enviado" | "invalido" | "limite" | "falha";

const CAMPO =
  "mt-1 block w-full rounded-lg border border-control bg-surface px-3 py-2 text-[max(1rem,1em)] text-ink";

/**
 * Formulário de contato (spec 004; contracts/ui.md). Sem JavaScript, é um `<form>`
 * comum que o serviço responde com redirecionamento; com JavaScript, o envio é feito por
 * `fetch` e o resultado aparece na região de status. O destino nunca chega ao navegador.
 */
export function ContactForm() {
  const [estado, setEstado] = useState<Estado>("inicial");
  const status = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (estado === "enviado") status.current?.focus();
  }, [estado]);

  async function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (estado === "enviando") return;
    const form = evento.currentTarget;
    setEstado("enviando");
    try {
      const resposta = await fetch(ACAO_DO_CONTATO, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams(
          [...new FormData(form)].map(([nome, valor]) => [nome, String(valor)]),
        ),
      });
      const dados = (await resposta.json()) as { resultado?: string };
      if (dados.resultado === "enviado") {
        form.reset();
        setEstado("enviado");
      } else {
        setEstado("falha");
      }
    } catch {
      setEstado("falha");
    }
  }

  const textos = TEXTOS_DO_CONTATO;
  const resultado =
    estado === "enviado" ||
    estado === "invalido" ||
    estado === "limite" ||
    estado === "falha"
      ? textos.resultados[estado]
      : "";

  return (
    <form
      method="post"
      action={ACAO_DO_CONTATO}
      aria-labelledby="contato-titulo"
      onSubmit={aoEnviar}
      className="mt-10 w-full max-w-xl text-left"
    >
      <p className="text-sm text-muted">{textos.ajuda}</p>

      <div className="mt-5">
        <label htmlFor="contato-email" className="font-medium">
          {textos.rotulos.email}
        </label>
        <input
          id="contato-email"
          name="email"
          type="email"
          required
          maxLength={LIMITES_DO_CONTATO.email.max}
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          className={`${CAMPO} min-h-11`}
        />
      </div>

      <div className="mt-5">
        <label htmlFor="contato-titulo-campo" className="font-medium">
          {textos.rotulos.titulo}
        </label>
        <input
          id="contato-titulo-campo"
          name="titulo"
          type="text"
          required
          minLength={LIMITES_DO_CONTATO.titulo.min}
          maxLength={LIMITES_DO_CONTATO.titulo.max}
          className={`${CAMPO} min-h-11`}
        />
      </div>

      <div className="mt-5">
        <label htmlFor="contato-mensagem" className="font-medium">
          {textos.rotulos.mensagem}
        </label>
        <textarea
          id="contato-mensagem"
          name="mensagem"
          required
          rows={6}
          minLength={LIMITES_DO_CONTATO.mensagem.min}
          maxLength={LIMITES_DO_CONTATO.mensagem.max}
          className={`${CAMPO} resize-y`}
        />
      </div>

      {/* Campo isca (FR-012a): fora da tela e da árvore de acessibilidade; pessoas não o
          veem nem o alcançam pelo teclado. */}
      <div aria-hidden="true" className="isca">
        <label htmlFor="contato-site">Não preencha este campo</label>
        <input
          id="contato-site"
          name="site_web"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="mt-6 flex flex-col items-start gap-3">
        <button
          type="submit"
          disabled={estado === "enviando"}
          className={buttonVariants({ variant: "primary" })}
        >
          {estado === "enviando" ? textos.enviando : textos.botao}
        </button>
        <p className="text-sm text-muted">
          {textos.aviso}{" "}
          <a href="/privacidade/" className="text-ink underline">
            {textos.avisoLink}
          </a>
        </p>
        <p
          ref={status}
          role="status"
          tabIndex={-1}
          className="font-medium empty:hidden"
        >
          {resultado}
        </p>
      </div>
    </form>
  );
}
