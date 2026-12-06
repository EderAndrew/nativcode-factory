"use client";

import {
  useCallback,
  useEffect,
  useReducer,
  useState,
  useSyncExternalStore,
  type FocusEvent,
} from "react";

import { hojeLocal } from "../domain/data";
import {
  errosDoFormulario,
  montarRecibo,
  nomeDoArquivo,
  validarRecibo,
} from "../domain/recibo";
import type { NomeCampo } from "../domain/tipos";
import { Acoes, BarraAcoes, useGeracaoPdf } from "./acoes";
import { ID_CAMPO, ORDEM_CAMPOS, type PropsBloco } from "./formulario/campo";
import { criarEstado, formularioEfetivo, reduzir } from "./formulario/estado";
import { mensagemDeErro } from "./formulario/mensagens";
import { BlocoPagamento } from "./formulario/pagamento";
import { BlocoPartes } from "./formulario/partes";
import { BlocoPersonalizacao } from "./formulario/personalizacao";
import { Previa } from "./previa/previa";

// Gerador: estado do formulário e as duas colunas (contracts/ui.md, "Layout"). Nada é
// guardado nem enviado: o estado vive só na memória da página (NFR-016).

// "Hoje" só existe no navegador: o HTML estático não sabe a data (research §9).
const semInscricao = () => () => {};
const hojeNoNavegador = () => hojeLocal(new Date());
const hojeNoServidor = () => "";

const ID_PREVIA = "previa";
const CONTROLES = "input, select, textarea";

/** A prévia aparece na janela (qualquer parte dela)? Decide a barra fixa (US5). */
function usePreviaVisivel(): boolean {
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    const previa = document.getElementById(ID_PREVIA);
    if (!previa) return;
    const observador = new IntersectionObserver(([entrada]) =>
      setVisivel(entrada?.isIntersecting ?? false),
    );
    observador.observe(previa);
    return () => observador.disconnect();
  }, []);
  return visivel;
}

/** Leva à prévia e põe o foco nela (contracts/ui.md, "Layout"). */
function verPrevia(): void {
  const previa = document.getElementById(ID_PREVIA);
  if (!previa) return;
  previa.scrollIntoView({ block: "start" });
  previa.focus({ preventScroll: true });
}

export function Gerador() {
  const [estado, despachar] = useReducer(reduzir, undefined, criarEstado);
  const hoje = useSyncExternalStore(
    semInscricao,
    hojeNoNavegador,
    hojeNoServidor,
  );
  const [anuncio, setAnuncio] = useState("");
  const previaVisivel = usePreviaVisivel();
  const [campoEmFoco, setCampoEmFoco] = useState(false);

  const formulario = formularioEfetivo(estado, hoje);
  const erros = errosDoFormulario(formulario, hoje);

  const anunciar = useCallback((mensagem: string) => {
    // Esvazia antes, para repetir a mesma mensagem ser anunciada de novo.
    setAnuncio("");
    requestAnimationFrame(() => setAnuncio(mensagem));
  }, []);

  const bloco: PropsBloco = {
    valor: (campo) => {
      const v = formulario[campo];
      return typeof v === "string" ? v : "";
    },
    erro: (campo) => {
      const e = erros[campo];
      const visivel = formulario.tentouGerar || formulario.tocados.has(campo);
      return e && visivel ? mensagemDeErro(campo, e) : undefined;
    },
    alterar: (campo, valor) =>
      despachar({ tipo: "alterar", campo, valor, hoje }),
    sair: (campo) => despachar({ tipo: "sair", campo }),
  };

  function preparar() {
    const resultado = validarRecibo(formulario, hoje);
    if ("erros" in resultado) {
      despachar({ tipo: "tentarGerar" });
      const invalidos = ORDEM_CAMPOS.filter(
        (c: NomeCampo) => resultado.erros[c],
      );
      const n = invalidos.length;
      anunciar(
        `Corrija ${n} ${n === 1 ? "campo" : "campos"} para gerar o recibo.`,
      );
      const primeiro = invalidos[0];
      if (primeiro) document.getElementById(ID_CAMPO[primeiro])?.focus();
      return null;
    }
    return {
      documento: montarRecibo(formulario, hoje),
      nomeArquivo: nomeDoArquivo(formulario.data),
    };
  }

  const geracao = useGeracaoPdf({ preparar, anunciar });

  /** Imprime só com dados válidos; com erros, mostra-os como "Baixar PDF". */
  function imprimir() {
    if (preparar()) window.print();
  }

  // Foco num campo do formulário esconde a barra fixa (teclado virtual, campo e
  // mensagem nunca cobertos).
  const focoEntrou = (e: FocusEvent<HTMLFormElement>) =>
    setCampoEmFoco(e.target.matches(CONTROLES));
  const focoSaiu = (e: FocusEvent<HTMLFormElement>) => {
    const destino = e.relatedTarget;
    setCampoEmFoco(
      destino instanceof Element &&
        e.currentTarget.contains(destino) &&
        destino.matches(CONTROLES),
    );
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 pb-24 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:items-start lg:pb-0">
      <form
        noValidate
        aria-label="Dados do recibo"
        className="grid grid-cols-[minmax(0,1fr)] gap-10 rounded-xl border border-borda bg-cartao p-5 sm:p-8"
        onSubmit={(e) => e.preventDefault()}
        onFocus={focoEntrou}
        onBlur={focoSaiu}
      >
        <p className="text-sm text-texto-suave">
          Todos os campos são obrigatórios, exceto os marcados como opcionais.
        </p>
        <BlocoPartes {...bloco} />
        <BlocoPagamento {...bloco} hoje={hoje} verPrevia={verPrevia} />
        <BlocoPersonalizacao
          {...bloco}
          logotipo={formulario.logotipo}
          alterarLogotipo={(logotipo) =>
            despachar({ tipo: "logotipo", logotipo })
          }
        />
      </form>

      <Previa documento={hoje ? montarRecibo(formulario, hoje) : null}>
        <Acoes {...geracao} imprimir={imprimir} />
      </Previa>

      <BarraAcoes
        {...geracao}
        visivel={!previaVisivel && !campoEmFoco}
        verPrevia={verPrevia}
      />

      <p id="anuncio" role="status" className="sr-only">
        {anuncio}
      </p>
    </div>
  );
}
