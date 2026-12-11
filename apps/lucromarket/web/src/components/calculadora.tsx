"use client";

import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

import { simularLucro, simularPreco } from "../domain/calcular";
import { simularComparacao } from "../domain/comparar";
import { textoResumo } from "../domain/resumo";
import { deveEnviarSinal, temResultadoValido } from "../domain/sinal";
import { interpretarMargem } from "../domain/entrada";
import { CENARIO_VAZIO, ESTADO_INICIAL, ESTADO_LIMPO } from "../domain/exemplo";
import type {
  CampoCenario,
  EstadoPagina,
  IdCampo,
  IndiceCenario,
  Marketplace,
  Modo,
} from "../domain/tipos";
import {
  definicao,
  idCenario,
  type CampoNumericoId,
} from "./formulario/campos";
import {
  CartaoCustos,
  CartaoMarketplaceMargem,
  CartaoMarketplacePreco,
  CartaoTaxas,
  type Erros,
} from "./formulario/cartoes";
import { CartaoCenario, CartaoProduto } from "./formulario/cenario";
import type { EventosCampo } from "./formulario/campo-numerico";
import { mensagemCampo } from "./formulario/mensagens";
import { IconeDesfazer } from "./icones";
import { TrocaModo } from "./modo";
import {
  destaqueDo,
  fraseComparacao,
  LinhaClassificacao,
  PeCenario,
} from "./resultado/comparacao";
import { Copiar } from "./resultado/copiar";
import { NotaEstimativa } from "./resultado/nota";
import {
  fraseLucro,
  frasePreco,
  ResultadoLucroArea,
  ResultadoPrecoArea,
  useAnuncioResultado,
} from "./resultado/painel";
import { enviarSinal } from "../lib/sinal";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";

// Estado da calculadora (data-model.md, "Estado da página"; research §6). Só os textos
// digitados, o modo, o exemplo e os "tocados" vão para o estado; interpretação,
// resultados e mensagens são derivados a cada render.

export type Acao =
  | { tipo: "editar"; campo: IdCampo; texto: string }
  | { tipo: "sair"; campo: IdCampo }
  | { tipo: "trocarModo"; modo: Modo }
  | { tipo: "limpar" }
  | { tipo: "acrescentarCenario" }
  | { tipo: "removerCenario" }
  | { tipo: "sinalEnviado" };

const COMUNS = new Set<IdCampo>(["precoVenda", "custoProduto", "margem"]);

function separar(id: IdCampo): [CampoCenario | "marketplace", IndiceCenario] {
  const traco = id.lastIndexOf("-");
  return [
    id.slice(0, traco) as CampoCenario | "marketplace",
    Number(id.slice(traco + 1)) as IndiceCenario,
  ];
}

/** Texto atual de um campo (comum ou de um cenário). */
export function textoDe(estado: EstadoPagina, id: IdCampo): string {
  if (COMUNS.has(id)) return estado[id as "precoVenda"];
  const [campo, indice] = separar(id);
  return estado.cenarios[indice][campo];
}

function comTexto(
  estado: EstadoPagina,
  id: IdCampo,
  texto: string,
): EstadoPagina {
  if (COMUNS.has(id)) return { ...estado, [id]: texto };
  const [campo, indice] = separar(id);
  const cenarios = [...estado.cenarios] as EstadoPagina["cenarios"];
  cenarios[indice] = { ...cenarios[indice], [campo]: texto };
  return { ...estado, cenarios };
}

const ehNumerico = (id: IdCampo): id is CampoNumericoId =>
  !id.startsWith("marketplace-");

const mensagemDe = (id: IdCampo, texto: string) =>
  ehNumerico(id) ? mensagemCampo(id, texto) : null;

export function reducer(estado: EstadoPagina, acao: Acao): EstadoPagina {
  switch (acao.tipo) {
    case "editar": {
      // Um campo tocado continua mostrando a mensagem só se já mostrava uma e o texto
      // novo segue inválido; senão, o próximo erro espera o `blur` ou a pausa
      // (guia `validate-input-after-interaction`).
      const anterior = mensagemDe(acao.campo, textoDe(estado, acao.campo));
      const manter =
        estado.tocados.has(acao.campo) &&
        anterior !== null &&
        mensagemDe(acao.campo, acao.texto) !== null;
      const tocados = new Set(estado.tocados);
      if (!manter) tocados.delete(acao.campo);
      return {
        ...comTexto(estado, acao.campo, acao.texto),
        exemplo: false,
        tocados,
      };
    }
    case "sair": {
      if (estado.tocados.has(acao.campo)) return estado;
      const tocados = new Set(estado.tocados);
      tocados.add(acao.campo);
      return { ...estado, tocados };
    }
    case "trocarModo":
      return { ...estado, modo: acao.modo };
    case "acrescentarCenario":
    case "removerCenario": {
      // research §10: o 3º cenário entra vazio; remover descarta os valores e os
      // "tocados" dele (data-model.md, "Transições").
      const cenarios = [...estado.cenarios] as EstadoPagina["cenarios"];
      cenarios[2] = CENARIO_VAZIO;
      const tocados = new Set(
        [...estado.tocados].filter((id) => !id.endsWith("-2")),
      );
      return {
        ...estado,
        cenarios,
        tocados,
        terceiroAtivo: acao.tipo === "acrescentarCenario",
      };
    }
    case "sinalEnviado":
      return { ...estado, sinalEnviado: true };
    case "limpar":
      // User Story 6: tudo vazio, 2 cenários, sem exemplo; o modo e o sinal do
      // carregamento ficam (data-model.md, "Transições").
      return {
        ...ESTADO_LIMPO,
        tocados: new Set(),
        modo: estado.modo,
        sinalEnviado: estado.sinalEnviado,
      };
  }
}

/** Frase do anúncio do resultado no modo atual (research §8). */
function fraseDo(estado: EstadoPagina): string {
  switch (estado.modo) {
    case "preco":
      return frasePreco(simularPreco(estado));
    case "comparar":
      return fraseComparacao(simularComparacao(estado));
    case "lucro":
      return fraseLucro(simularLucro(estado));
  }
}

/**
 * Nome do campo no anúncio do erro: na comparação, com o número do cenário ("Comissão,
 * Cenário 2"), como o rótulo acessível (contracts/ui.md).
 */
function rotuloAnuncio(campo: CampoNumericoId, modo: Modo): string {
  const rotulo = definicao(campo).rotulo;
  const traco = campo.lastIndexOf("-");
  if (modo !== "comparar" || traco < 0) return rotulo;
  return `${rotulo}, Cenário ${Number(campo.slice(traco + 1)) + 1}`;
}

/** Espera para não falar por cima do campo que recebe o foco (research §6). */
const ATRASO_ANUNCIO_MS = 500;

/**
 * Uma região `aria-live="polite"` para os erros de campo (guia
 * `accessible-error-announcement`): cada erro é anunciado uma vez, pouco depois do `blur`
 * que o revelou, e a frase some quando o campo é corrigido.
 */
function useAnuncioErros() {
  const [texto, setTexto] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const anunciados = useRef(new Set<IdCampo>());
  const ultimo = useRef<IdCampo | null>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const anunciar = useCallback(
    (campo: CampoNumericoId, rotulo: string, mensagem: string) => {
      if (anunciados.current.has(campo)) return;
      anunciados.current.add(campo);
      ultimo.current = campo;
      clearTimeout(timer.current);
      setTexto("");
      timer.current = setTimeout(
        () => setTexto(`${rotulo}: ${mensagem}`),
        ATRASO_ANUNCIO_MS,
      );
    },
    [],
  );

  const esquecer = useCallback((campo: IdCampo) => {
    anunciados.current.delete(campo);
    if (ultimo.current !== campo) return;
    clearTimeout(timer.current);
    ultimo.current = null;
    setTexto("");
  }, []);

  /** Depois de "Limpar": nenhum erro pendente nem anunciado. */
  const zerar = useCallback(() => {
    anunciados.current.clear();
    clearTimeout(timer.current);
    ultimo.current = null;
    setTexto("");
  }, []);

  return { texto, anunciar, esquecer, zerar };
}

/** Enter num campo não envia nada (contracts/ui.md: `novalidate`, sem recarregar). */
const naoEnviar = (evento: FormEvent) => evento.preventDefault();

/** Todos os campos numéricos dos três modos; cada modo mostra só os seus. */
const CAMPOS: readonly CampoNumericoId[] = [
  "precoVenda",
  "margem",
  "custoProduto",
  ...([0, 1, 2] as const).flatMap((indice) =>
    (
      [
        "comissao",
        "tarifaFixa",
        "impostos",
        "frete",
        "embalagem",
        "publicidade",
        "outros",
      ] as const
    ).map((campo) => idCenario(campo, indice)),
  ),
];

/** Primeiro campo de cada modo: recebe o foco depois de "Limpar" (User Story 6). */
const PRIMEIRO_CAMPO: Record<Modo, string> = {
  lucro: idCenario("marketplace", 0),
  preco: idCenario("marketplace", 0),
  comparar: "precoVenda",
};

const ID_ACRESCENTAR = "acrescentar-cenario";

export function Calculadora() {
  const [estado, despachar] = useReducer(reducer, ESTADO_INICIAL);
  const resultadoValido = temResultadoValido(estado);

  // Sinal anônimo (FR-057; research §17): uma vez por carregamento, no primeiro render
  // com resultado válido fora do exemplo.
  useEffect(() => {
    if (
      deveEnviarSinal({
        resultadoValido,
        exemplo: estado.exemplo,
        sinalEnviado: estado.sinalEnviado,
      })
    ) {
      enviarSinal();
      despachar({ tipo: "sinalEnviado" });
    }
  }, [resultadoValido, estado.exemplo, estado.sinalEnviado]);
  const anuncio = useAnuncioErros();
  const cenario = estado.cenarios[0];

  const erros: Erros = Object.fromEntries(
    CAMPOS.map((id) => [
      id,
      estado.tocados.has(id) ? mensagemCampo(id, textoDe(estado, id)) : null,
    ]),
  );

  const eventos = {
    onDigitar: (id: CampoNumericoId, texto: string) => {
      despachar({ tipo: "editar", campo: id, texto });
      if (mensagemCampo(id, texto) === null) anuncio.esquecer(id);
    },
    onSair: (id: CampoNumericoId) => {
      despachar({ tipo: "sair", campo: id });
      const mensagem = mensagemCampo(id, textoDe(estado, id));
      if (mensagem)
        anuncio.anunciar(id, rotuloAnuncio(id, estado.modo), mensagem);
    },
    onPausa: (id: CampoNumericoId) => despachar({ tipo: "sair", campo: id }),
  };
  const onEscolher = (indice: IndiceCenario, valor: Marketplace) =>
    despachar({ tipo: "editar", campo: `marketplace-${indice}`, texto: valor });

  // Os três modos leem o mesmo estado: trocar de modo só muda o que aparece (research §6,
  // "Compartilhamento entre modos").
  const precoAtivo = estado.modo === "preco";
  const comparar = estado.modo === "comparar";
  const margem = interpretarMargem(estado.margem);
  const anuncioResultado = useAnuncioResultado(fraseDo(estado));

  // "Limpar" sem confirmação (User Story 6): o modo não muda, então o primeiro campo do
  // modo continua no DOM e recebe o foco já; o aviso "Simulação limpa" vem depois, para
  // não falar por cima do foco (research §8).
  const limpar = () => {
    despachar({ tipo: "limpar" });
    anuncio.zerar();
    anuncioResultado.avisar(
      "Simulação limpa",
      fraseDo(reducer(estado, { tipo: "limpar" })),
    );
    document.getElementById(PRIMEIRO_CAMPO[estado.modo])?.focus();
  };

  // research §10: ao acrescentar, o foco vai ao marketplace do novo cenário; ao remover,
  // ao "Acrescentar cenário". `flushSync` põe o elemento no DOM antes do `focus()`.
  const acrescentar = () => {
    flushSync(() => despachar({ tipo: "acrescentarCenario" }));
    document.getElementById(idCenario("marketplace", 2))?.focus();
  };
  const remover = () => {
    flushSync(() => despachar({ tipo: "removerCenario" }));
    for (const id of CAMPOS) if (id.endsWith("-2")) anuncio.esquecer(id);
    document.getElementById(ID_ACRESCENTAR)?.focus();
  };

  const selo = estado.exemplo ? (
    <p className="rounded-full border border-divisoria bg-cartao px-3 py-1 text-sm font-semibold text-texto-suave">
      Exemplo
    </p>
  ) : null;
  // "Copiar resultado" depois da nota (contracts/ui.md, ordem do documento); ausente sem
  // resultado válido (User Story 5, cenário 7).
  const resumo = textoResumo(estado);
  const copiar = resumo === null ? null : <Copiar texto={resumo} />;
  const status = (
    <p id="anuncio-resultado" role="status" className="sr-only">
      {anuncioResultado.texto}
    </p>
  );

  // Uma coluna no celular (formulário, depois resultado); a partir de 1024 px, duas
  // colunas (~ 7/12 e 5/12) com o resultado `sticky` (research §16). A ordem do DOM é a
  // ordem visual e a de foco nas duas disposições. Na comparação, uma coluna larga: o
  // cartão "Produto", a linha de classificação e os cenários lado a lado, cada um com o
  // resultado no próprio pé (research §10 e §16).
  return (
    <div
      className={cn(
        "grid gap-8",
        !comparar &&
          "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start",
      )}
    >
      <div className={cn("min-w-0", !comparar && "lg:col-span-2")}>
        <TrocaModo
          modo={estado.modo}
          onTrocar={(modo) => despachar({ tipo: "trocarModo", modo })}
        />
      </div>
      <section aria-labelledby="titulo-dados" className="grid min-w-0 gap-4">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
          <h2 id="titulo-dados" className="text-xl font-semibold">
            Dados da venda
          </h2>
          <Button
            variante="fantasma"
            className="text-texto-suave hover:text-texto"
            onClick={limpar}
          >
            <IconeDesfazer />
            Limpar
          </Button>
        </div>
        <noscript>
          <p className="rounded-cartao border border-campo bg-cartao p-4 font-semibold">
            A calculadora precisa de JavaScript ativado.
          </p>
        </noscript>
        <form
          noValidate
          onSubmit={naoEnviar}
          aria-labelledby="titulo-dados"
          className="grid gap-4"
        >
          {comparar ? (
            <CartaoProduto
              precoVenda={estado.precoVenda}
              custoProduto={estado.custoProduto}
              erros={erros}
              {...eventos}
            />
          ) : (
            <>
              {precoAtivo ? (
                <CartaoMarketplaceMargem
                  marketplace={cenario.marketplace}
                  margem={estado.margem}
                  erros={erros}
                  onEscolher={onEscolher}
                  {...eventos}
                />
              ) : (
                <CartaoMarketplacePreco
                  marketplace={cenario.marketplace}
                  precoVenda={estado.precoVenda}
                  erros={erros}
                  onEscolher={onEscolher}
                  {...eventos}
                />
              )}
              <CartaoTaxas cenario={cenario} erros={erros} {...eventos} />
              <CartaoCustos
                cenario={cenario}
                custoProduto={estado.custoProduto}
                erros={erros}
                {...eventos}
              />
            </>
          )}
        </form>
      </section>
      {comparar ? (
        <AreaComparacao
          estado={estado}
          erros={erros}
          eventos={eventos}
          onEscolher={onEscolher}
          onAcrescentar={acrescentar}
          onRemover={remover}
          selo={selo}
          copiar={copiar}
          status={status}
        />
      ) : (
        <section
          aria-labelledby="titulo-resultado"
          className="grid min-w-0 gap-4 lg:sticky lg:top-4"
        >
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
            <h2 id="titulo-resultado" className="text-xl font-semibold">
              Resultado da venda
            </h2>
            {selo}
          </div>
          {precoAtivo ? (
            <ResultadoPrecoArea
              simulacao={simularPreco(estado)}
              exemplo={estado.exemplo}
              margemZero={margem.tipo === "valido" && margem.valor === 0}
            />
          ) : (
            <ResultadoLucroArea
              simulacao={simularLucro(estado)}
              exemplo={estado.exemplo}
            />
          )}
          {copiar}
          {status}
        </section>
      )}
      <div id="anuncio-erros" aria-live="polite" className="sr-only">
        {anuncio.texto}
      </div>
    </div>
  );
}

/**
 * Área "Comparação" (contracts/ui.md, "Resultado: Comparar marketplaces"): a linha de
 * classificação acima dos cenários, um `<article>` por cenário com o resultado no pé,
 * "Acrescentar cenário" com 2 cenários e a nota de estimativa.
 */
function AreaComparacao({
  estado,
  erros,
  eventos,
  onEscolher,
  onAcrescentar,
  onRemover,
  selo,
  copiar,
  status,
}: {
  estado: EstadoPagina;
  erros: Erros;
  eventos: EventosCampo;
  onEscolher: (indice: IndiceCenario, valor: Marketplace) => void;
  onAcrescentar: () => void;
  onRemover: () => void;
  selo: ReactNode;
  copiar: ReactNode;
  status: ReactNode;
}) {
  const comparacao = simularComparacao(estado);
  return (
    <section aria-labelledby="titulo-resultado" className="grid min-w-0 gap-4">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <h2 id="titulo-resultado" className="text-xl font-semibold">
          Comparação
        </h2>
        {selo}
      </div>
      <LinhaClassificacao comparacao={comparacao} />
      {/* Uma coluna no celular, duas ou três no computador (research §10); `min()` evita
          rolagem horizontal abaixo de 18rem. */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(18rem,100%),1fr))] items-start gap-4">
        {comparacao.cenarios.map((resultado, indice) => {
          const i = indice as IndiceCenario;
          return (
            <CartaoCenario
              key={i}
              indice={i}
              cenario={estado.cenarios[i]}
              erros={erros}
              destaque={destaqueDo(comparacao, resultado.numero)}
              resultado={
                <PeCenario
                  cenario={resultado}
                  classificacao={comparacao.classificacao}
                />
              }
              onEscolher={onEscolher}
              onRemover={i === 2 ? onRemover : undefined}
              {...eventos}
            />
          );
        })}
      </div>
      {estado.terceiroAtivo ? null : (
        <div>
          <Button
            id={ID_ACRESCENTAR}
            variante="secundaria"
            onClick={onAcrescentar}
          >
            Acrescentar cenário
          </Button>
        </div>
      )}
      <NotaEstimativa exemplo={estado.exemplo} />
      {copiar}
      {status}
    </section>
  );
}
