"use client";

import { useCallback, useReducer, useState, useSyncExternalStore } from "react";

import { hojeLocal } from "../domain/data";
import {
  errosDoFormulario,
  montarRecibo,
  nomeDoArquivo,
  validarRecibo,
} from "../domain/recibo";
import type { NomeCampo } from "../domain/tipos";
import { Acoes } from "./acoes";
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

export function Gerador() {
  const [estado, despachar] = useReducer(reduzir, undefined, criarEstado);
  const hoje = useSyncExternalStore(
    semInscricao,
    hojeNoNavegador,
    hojeNoServidor,
  );
  const [anuncio, setAnuncio] = useState("");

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

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:items-start">
      <form
        noValidate
        aria-label="Dados do recibo"
        className="grid gap-10 rounded-xl border border-borda bg-cartao p-5 sm:p-8"
        onSubmit={(e) => e.preventDefault()}
      >
        <p className="text-sm text-texto-suave">
          Todos os campos são obrigatórios, exceto os marcados como opcionais.
        </p>
        <BlocoPartes {...bloco} />
        <BlocoPagamento {...bloco} hoje={hoje} />
        <BlocoPersonalizacao {...bloco} />
      </form>

      <Previa documento={hoje ? montarRecibo(formulario, hoje) : null}>
        <Acoes preparar={preparar} anunciar={anunciar} />
      </Previa>

      <p role="status" className="sr-only">
        {anuncio}
      </p>
    </div>
  );
}
