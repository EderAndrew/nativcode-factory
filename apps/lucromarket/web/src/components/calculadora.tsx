"use client";

import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { simularLucro, simularPreco } from "../domain/calcular";
import { interpretarMargem } from "../domain/entrada";
import { ESTADO_INICIAL, ESTADO_LIMPO } from "../domain/exemplo";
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
import { mensagemCampo } from "./formulario/mensagens";
import { IconeDesfazer } from "./icones";
import { TrocaModo } from "./modo";
import {
  fraseLucro,
  frasePreco,
  ResultadoLucroArea,
  ResultadoPrecoArea,
  useAnuncioResultado,
} from "./resultado/painel";
import { Button } from "./ui/button";

// Estado da calculadora (data-model.md, "Estado da página"; research §6). Só os textos
// digitados, o modo, o exemplo e os "tocados" vão para o estado; interpretação,
// resultados e mensagens são derivados a cada render.

export type Acao =
  | { tipo: "editar"; campo: IdCampo; texto: string }
  | { tipo: "sair"; campo: IdCampo }
  | { tipo: "trocarModo"; modo: Modo }
  | { tipo: "limpar" };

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
  return estado.modo === "preco"
    ? frasePreco(simularPreco(estado))
    : fraseLucro(simularLucro(estado));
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

  const anunciar = useCallback((campo: CampoNumericoId, mensagem: string) => {
    if (anunciados.current.has(campo)) return;
    anunciados.current.add(campo);
    ultimo.current = campo;
    clearTimeout(timer.current);
    setTexto("");
    timer.current = setTimeout(
      () => setTexto(`${definicao(campo).rotulo}: ${mensagem}`),
      ATRASO_ANUNCIO_MS,
    );
  }, []);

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

/** Campos numéricos dos modos "lucro" e "preco"; cada modo mostra só os seus. */
const CAMPOS: readonly CampoNumericoId[] = [
  "precoVenda",
  "margem",
  "custoProduto",
  "comissao-0",
  "tarifaFixa-0",
  "impostos-0",
  "frete-0",
  "embalagem-0",
  "publicidade-0",
  "outros-0",
];

export function Calculadora() {
  const [estado, despachar] = useReducer(reducer, ESTADO_INICIAL);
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
      if (mensagem) anuncio.anunciar(id, mensagem);
    },
    onPausa: (id: CampoNumericoId) => despachar({ tipo: "sair", campo: id }),
  };
  const onEscolher = (indice: IndiceCenario, valor: Marketplace) =>
    despachar({ tipo: "editar", campo: `marketplace-${indice}`, texto: valor });

  // Os três modos leem o mesmo estado: trocar de modo só muda o que aparece (research §6,
  // "Compartilhamento entre modos").
  const precoAtivo = estado.modo === "preco";
  const area = precoAtivo
    ? ({ modo: "preco", simulacao: simularPreco(estado) } as const)
    : ({ modo: "lucro", simulacao: simularLucro(estado) } as const);
  const margem = interpretarMargem(estado.margem);
  const anuncioResultado = useAnuncioResultado(
    area.modo === "preco"
      ? frasePreco(area.simulacao)
      : fraseLucro(area.simulacao),
  );

  // "Limpar" sem confirmação (User Story 6): o modo não muda, então o seletor de
  // marketplace, primeiro campo dos dois modos, continua no DOM e recebe o foco já; o
  // aviso "Simulação limpa" vem depois, para não falar por cima do foco (research §8).
  const limpar = () => {
    despachar({ tipo: "limpar" });
    anuncio.zerar();
    anuncioResultado.avisar(
      "Simulação limpa",
      fraseDo(reducer(estado, { tipo: "limpar" })),
    );
    document.getElementById(idCenario("marketplace", 0))?.focus();
  };

  // Uma coluna no celular (formulário, depois resultado); a partir de 1024 px, duas
  // colunas (~ 7/12 e 5/12) com o resultado `sticky` (research §16). A ordem do DOM é a
  // ordem visual e a de foco nas duas disposições.
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
      <div className="min-w-0 lg:col-span-2">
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
        </form>
      </section>
      <section
        aria-labelledby="titulo-resultado"
        className="grid min-w-0 gap-4 lg:sticky lg:top-4"
      >
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
          <h2 id="titulo-resultado" className="text-xl font-semibold">
            Resultado da venda
          </h2>
          {estado.exemplo ? (
            <p className="rounded-full border border-divisoria bg-cartao px-3 py-1 text-sm font-semibold text-texto-suave">
              Exemplo
            </p>
          ) : null}
        </div>
        {area.modo === "preco" ? (
          <ResultadoPrecoArea
            simulacao={area.simulacao}
            exemplo={estado.exemplo}
            margemZero={margem.tipo === "valido" && margem.valor === 0}
          />
        ) : (
          <ResultadoLucroArea
            simulacao={area.simulacao}
            exemplo={estado.exemplo}
          />
        )}
        <p id="anuncio-resultado" role="status" className="sr-only">
          {anuncioResultado.texto}
        </p>
      </section>
      <div id="anuncio-erros" aria-live="polite" className="sr-only">
        {anuncio.texto}
      </div>
    </div>
  );
}
