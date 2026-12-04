"use client";

import {
  type FormEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ACAO_DO_CONTATO,
  LIMITES_DO_CONTATO,
  textoDoContador,
  TEXTOS_DO_CONTATO,
} from "../content/contato";
import { buttonVariants } from "./ui/button";

type Estado =
  "inicial" | "enviando" | "enviado" | "invalido" | "limite" | "falha";
type Campo = "email" | "titulo" | "mensagem";
type Controle = HTMLInputElement | HTMLTextAreaElement;

const CAMPOS: readonly Campo[] = ["email", "titulo", "mensagem"];
const COM_CONTADOR = ["titulo", "mensagem"] as const;
type CampoComContador = (typeof COM_CONTADOR)[number];

/** Tempo máximo de espera pelo serviço (NFR-005; contracts/ui.md). */
const TEMPO_LIMITE_MS = 10_000;
/** O contador aparece nos últimos 20% do limite e é anunciado ao cruzar 90% (research §13). */
const MOSTRAR_CONTADOR = 0.8;
const ANUNCIAR_CONTADOR = 0.9;

const IDS: Record<Campo, string> = {
  email: "contato-email",
  titulo: "contato-titulo-campo",
  mensagem: "contato-mensagem",
};

const CAMPO =
  "campo-contato mt-1 block w-full rounded-lg border border-control bg-surface px-3 py-2 text-[max(1rem,1em)] text-ink";

/**
 * Mensagem de erro do campo pelas regras de data-model.md ("Mensagem de contato"):
 * espaços nas pontas não contam e só espaços valem como vazio. "" = válido.
 */
function erroDoCampo(el: Controle, campo: Campo): string {
  const erros = TEXTOS_DO_CONTATO.erros;
  const valor = el.value.trim();
  const tamanho = [...valor].length;
  switch (campo) {
    case "email":
      if (valor === "") return erros.emailVazio;
      return el.validity.typeMismatch || el.validity.tooLong
        ? erros.emailInvalido
        : "";
    case "titulo":
      return tamanho < LIMITES_DO_CONTATO.titulo.min ? erros.titulo : "";
    case "mensagem":
      return tamanho < LIMITES_DO_CONTATO.mensagem.min ? erros.mensagem : "";
  }
}

/** Erro do campo apontado pelo serviço quando a regra local não o vê (ex.: e-mail sem domínio completo). */
const ERRO_DO_SERVIDOR: Record<Campo, string> = {
  email: TEXTOS_DO_CONTATO.erros.emailInvalido,
  titulo: TEXTOS_DO_CONTATO.erros.titulo,
  mensagem: TEXTOS_DO_CONTATO.erros.mensagem,
};

function corresponde(el: Element, seletor: string): boolean {
  try {
    return el.matches(seletor);
  } catch {
    return false; // navegador sem `:user-invalid`
  }
}

/**
 * Formulário de contato (spec 004; contracts/ui.md). Sem JavaScript, é um `<form>`
 * comum com a validação nativa do navegador, e o serviço responde com redirecionamento.
 * Com JavaScript, `novalidate` desliga os balões nativos e a validação usa a API de
 * restrições (`setCustomValidity`) com os textos do contrato; o erro aparece junto do
 * campo no mesmo momento de `:user-invalid`, com `aria-invalid`/`aria-describedby`
 * sincronizados e um único anúncio por região polite (guias `accessible-error-announcement`,
 * `required-field-feedback`, `validate-input-after-interaction`). O envio é feito por
 * `fetch`, abortado em 10 s, e o texto fica nos campos em qualquer resultado que não
 * seja "enviado". O destino nunca chega ao navegador.
 */
export function ContactForm() {
  const [estado, setEstado] = useState<Estado>("inicial");
  const [validacaoPropria, setValidacaoPropria] = useState(false);
  const [erros, setErros] = useState<Record<Campo, string>>({
    email: "",
    titulo: "",
    mensagem: "",
  });
  const [tamanhos, setTamanhos] = useState<Record<CampoComContador, number>>({
    titulo: 0,
    mensagem: 0,
  });
  const [anuncio, setAnuncio] = useState("");

  const refEmail = useRef<HTMLInputElement>(null);
  const refTitulo = useRef<HTMLInputElement>(null);
  const refMensagem = useRef<HTMLTextAreaElement>(null);
  const refs: Record<Campo, RefObject<Controle | null>> = {
    email: refEmail,
    titulo: refTitulo,
    mensagem: refMensagem,
  };
  const status = useRef<HTMLParagraphElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  // Estado que muda entre renderizações sem precisar redesenhar.
  const enviando = useRef(false);
  const forcados = useRef(new Set<Campo>()); // após tentativa de envio
  const doServidor = useRef(new Set<Campo>()); // apontados pelo serviço
  const anunciados = useRef(new Set<Campo>());
  const anunciadoPor = useRef<Campo | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const focoPendente = useRef<Campo | "status" | "botao" | null>(null);
  // Ponteiro pressionado no botão: o erro de saída do campo espera o fim do clique, senão
  // ele empurra o botão entre o `pointerdown` e o `pointerup` e o clique se perde.
  const pressionando = useRef(false);
  const adiados = useRef(new Set<Campo>());

  // Só com JavaScript: desliga os balões nativos (contracts/ui.md, nota de `novalidate`).
  useEffect(() => setValidacaoPropria(true), []);
  useEffect(() => () => clearTimeout(temporizador.current), []);

  // Fim do clique (enviado ou não): mostra os erros que esperavam. O `click`, e com ele o
  // envio, acontece antes deste `setTimeout`.
  useEffect(() => {
    const soltar = () => {
      if (!pressionando.current) return;
      setTimeout(() => {
        pressionando.current = false;
        for (const campo of adiados.current) sincronizar(campo, true);
        adiados.current.clear();
      });
    };
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    return () => {
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
    };
  });

  // Foco depois de redesenhar (o botão volta a ficar ativo só aqui).
  useEffect(() => {
    const alvo = focoPendente.current;
    if (alvo === null || estado === "enviando") return;
    focoPendente.current = null;
    if (alvo === "status") status.current?.focus();
    else if (alvo === "botao") botao.current?.focus();
    else refs[alvo].current?.focus();
  });

  /** Anuncia um texto na região polite um instante depois (não fala por cima do próximo campo). */
  function anunciar(texto: string, campo: Campo) {
    clearTimeout(temporizador.current);
    setAnuncio("");
    anunciadoPor.current = campo;
    temporizador.current = setTimeout(() => setAnuncio(texto), 500);
  }

  /**
   * Atualiza a validade do campo e mostra o erro quando `:user-invalid` casa (o
   * navegador já considera que houve interação) ou depois de uma tentativa de envio.
   */
  function sincronizar(campo: Campo, comAnuncio = false): string {
    const el = refs[campo].current;
    if (!el) return "";
    const local = erroDoCampo(el, campo);
    const mensagem =
      local || (doServidor.current.has(campo) ? ERRO_DO_SERVIDOR[campo] : "");
    el.setCustomValidity(mensagem);
    const mostrar =
      mensagem !== "" &&
      (corresponde(el, ":user-invalid") || forcados.current.has(campo));
    if (mensagem === "") forcados.current.delete(campo);
    if (mostrar) {
      if (comAnuncio && !anunciados.current.has(campo)) {
        anunciados.current.add(campo);
        anunciar(`${TEXTOS_DO_CONTATO.rotulos[campo]}: ${mensagem}`, campo);
      }
    } else {
      anunciados.current.delete(campo);
      if (anunciadoPor.current === campo) {
        clearTimeout(temporizador.current);
        setAnuncio("");
      }
    }
    setErros((atuais) =>
      atuais[campo] === (mostrar ? mensagem : "")
        ? atuais
        : { ...atuais, [campo]: mostrar ? mensagem : "" },
    );
    return mensagem;
  }

  function aoDigitar(campo: Campo) {
    doServidor.current.delete(campo);
    sincronizar(campo);
    if (campo === "titulo" || campo === "mensagem") {
      const el = refs[campo].current;
      if (!el) return;
      // Unidades UTF-16, como `maxlength`: "limite atingido" coincide com o bloqueio do navegador.
      const novo = el.value.length;
      const max = LIMITES_DO_CONTATO[campo].max;
      const antes = tamanhos[campo];
      if (novo >= max && antes < max) anunciar(textoDoContador(0), campo);
      else if (
        novo >= max * ANUNCIAR_CONTADOR &&
        antes < max * ANUNCIAR_CONTADOR
      )
        anunciar(textoDoContador(max - novo), campo);
      setTamanhos((atuais) => ({ ...atuais, [campo]: novo }));
    }
  }

  function limpar() {
    forcados.current.clear();
    doServidor.current.clear();
    anunciados.current.clear();
    clearTimeout(temporizador.current);
    setAnuncio("");
    for (const campo of CAMPOS) refs[campo].current?.setCustomValidity("");
    setErros({ email: "", titulo: "", mensagem: "" });
    setTamanhos({ titulo: 0, mensagem: 0 });
  }

  async function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando.current) return;
    const form = evento.currentTarget;

    // Tentativa de envio: todos os campos passam a mostrar o próprio erro.
    let primeiro: Campo | null = null;
    for (const campo of CAMPOS) {
      forcados.current.add(campo);
      // Com o foco indo ao campo, o erro é lido por ele: nada de anúncio extra.
      anunciados.current.add(campo);
      if (sincronizar(campo) !== "" && primeiro === null) primeiro = campo;
    }
    if (primeiro !== null) {
      setEstado("inicial");
      refs[primeiro].current?.focus();
      return;
    }

    enviando.current = true;
    setEstado("enviando");
    const controle = new AbortController();
    const prazo = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
    let resultado: Estado = "falha";
    let campos: Campo[] = [];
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
        signal: controle.signal,
      });
      const dados = (await resposta.json()) as {
        resultado?: unknown;
        campos?: unknown;
      };
      if (
        dados.resultado === "enviado" ||
        dados.resultado === "invalido" ||
        dados.resultado === "limite"
      ) {
        resultado = dados.resultado;
      }
      if (Array.isArray(dados.campos)) {
        campos = CAMPOS.filter((c) => (dados.campos as unknown[]).includes(c));
      }
    } catch {
      resultado = "falha"; // rede, tempo-limite ou resposta que não é JSON
    } finally {
      clearTimeout(prazo);
      enviando.current = false;
    }

    if (resultado === "enviado") {
      form.reset();
      limpar();
      focoPendente.current = "status";
    } else if (resultado === "invalido") {
      for (const campo of campos) doServidor.current.add(campo);
      for (const campo of CAMPOS) sincronizar(campo);
      focoPendente.current = campos[0] ?? "botao";
    } else {
      focoPendente.current = "botao";
    }
    setEstado(resultado);
  }

  const textos = TEXTOS_DO_CONTATO;
  const resultado =
    estado === "enviado" ||
    estado === "invalido" ||
    estado === "limite" ||
    estado === "falha"
      ? textos.resultados[estado]
      : "";

  const contador = (campo: CampoComContador) => {
    const max = LIMITES_DO_CONTATO[campo].max;
    return tamanhos[campo] >= max * MOSTRAR_CONTADOR
      ? textoDoContador(max - tamanhos[campo])
      : "";
  };

  /** Propriedades de acessibilidade de um campo: erro e contador descritos só quando visíveis. */
  const acessivel = (campo: Campo) => {
    const ids = [
      (campo === "titulo" || campo === "mensagem") && contador(campo)
        ? `${IDS[campo]}-contador`
        : "",
      erros[campo] ? `${IDS[campo]}-erro` : "",
    ].filter(Boolean);
    return {
      id: IDS[campo],
      "aria-invalid": erros[campo] !== "",
      "aria-describedby": ids.length > 0 ? ids.join(" ") : undefined,
      onInput: () => aoDigitar(campo),
      onBlur: () => {
        if (pressionando.current) adiados.current.add(campo);
        else sincronizar(campo, true);
      },
    };
  };

  const erro = (campo: Campo) =>
    erros[campo] ? (
      <p
        id={`${IDS[campo]}-erro`}
        className="mt-1 text-sm font-medium text-erro"
      >
        {erros[campo]}
      </p>
    ) : null;

  const contadorVisivel = (campo: CampoComContador) =>
    contador(campo) ? (
      <p id={`${IDS[campo]}-contador`} className="mt-1 text-sm text-muted">
        {contador(campo)}
      </p>
    ) : null;

  return (
    <form
      method="post"
      action={ACAO_DO_CONTATO}
      aria-labelledby="contato-titulo"
      aria-busy={estado === "enviando" || undefined}
      noValidate={validacaoPropria}
      onSubmit={aoEnviar}
      className="mt-10 w-full max-w-xl text-left"
    >
      <p className="text-sm text-muted">{textos.ajuda}</p>

      <div className="mt-5">
        <label htmlFor={IDS.email} className="font-medium">
          {textos.rotulos.email}
        </label>
        <input
          ref={refEmail}
          name="email"
          type="email"
          required
          maxLength={LIMITES_DO_CONTATO.email.max}
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          className={`${CAMPO} min-h-11`}
          {...acessivel("email")}
        />
        {erro("email")}
      </div>

      <div className="mt-5">
        <label htmlFor={IDS.titulo} className="font-medium">
          {textos.rotulos.titulo}
        </label>
        <input
          ref={refTitulo}
          name="titulo"
          type="text"
          required
          minLength={LIMITES_DO_CONTATO.titulo.min}
          maxLength={LIMITES_DO_CONTATO.titulo.max}
          className={`${CAMPO} min-h-11`}
          {...acessivel("titulo")}
        />
        {contadorVisivel("titulo")}
        {erro("titulo")}
      </div>

      <div className="mt-5">
        <label htmlFor={IDS.mensagem} className="font-medium">
          {textos.rotulos.mensagem}
        </label>
        <textarea
          ref={refMensagem}
          name="mensagem"
          required
          rows={6}
          minLength={LIMITES_DO_CONTATO.mensagem.min}
          maxLength={LIMITES_DO_CONTATO.mensagem.max}
          className={`${CAMPO} resize-y`}
          {...acessivel("mensagem")}
        />
        {contadorVisivel("mensagem")}
        {erro("mensagem")}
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
          ref={botao}
          onPointerDown={() => {
            pressionando.current = true;
          }}
          type="submit"
          disabled={estado === "enviando"}
          className={buttonVariants({ variant: "primary" })}
        >
          {estado === "enviando" ? textos.enviando : textos.botao}
        </button>
        <p className="text-sm text-muted">
          {textos.aviso}{" "}
          {/* Alvo de toque de 44 px (NFR-007 da 003), ainda dentro da frase. */}
          <a
            href="/privacidade/"
            className="inline-flex min-h-11 items-center text-ink underline"
          >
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

      {/* Uma região polite para anunciar o erro de um campo ao sair dele e o contador ao
          se aproximar do limite (guia `accessible-error-announcement`). */}
      <div aria-live="polite" className="visually-hidden">
        {anuncio}
      </div>
    </form>
  );
}
