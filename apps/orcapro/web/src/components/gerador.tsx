"use client";

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent,
} from "react";
import { flushSync } from "react-dom";

import { serializarOrcamento } from "../domain/arquivo";
import { CORES_SUGERIDAS } from "../domain/cor";
import { hoje as hojeLocal } from "../domain/datas";
import {
  estadoInicial,
  itemVazio,
  MAXIMO_ITENS,
  montarOrcamento,
  nomeArquivo,
  novoItem,
} from "../domain/orcamento";
import { impressaoDigital } from "../domain/salvamento";
import type {
  EstadoFormulario,
  ErroCampo,
  FornecedorBruto,
  ItemBruto,
  OrcamentoDocumento,
} from "../domain/tipos";
import { baixar } from "../lib/baixar";
import { mensagemDeErro, reviseCampos } from "../lib/mensagens";
import { avisarAoSair } from "../lib/saida";
import { Acoes, BarraAcoes, useGeracaoPdf } from "./acoes";
import {
  BarraOrcamento,
  type Retorno,
  type SituacaoOrcamento,
} from "./barra-orcamento";
import { useConfirmacao } from "./confirmar";
import {
  IconeAperto,
  IconeCalendario,
  IconeLista,
  IconePaleta,
  IconePercentual,
  IconePredio,
  IconeUsuario,
} from "./icones";
import { CamposAjustes, resumoAjustes } from "./secoes/ajustes";
import { CamposCondicoes, resumoCondicoes } from "./secoes/condicoes";
import {
  CamposIdentificacao,
  resumoIdentificacao,
} from "./secoes/identificacao";
import {
  ContextoFormulario,
  idDoCampo,
  secaoDoCampo,
  SECOES,
  type Formulario,
  type IdSecao,
} from "./secoes/contexto";
import {
  ID_ADICIONAR_ITEM,
  ID_DESFAZER_REMOCAO,
  ID_LISTA_ITENS,
  ListaItens,
  resumoItens,
  type Removido,
} from "./secoes/lista-itens";
import { PreviaReservada } from "./previa/cabecalho";
import { CamposParte } from "./secoes/parte";
import type {
  AlterarPersonalizacao,
  Personalizacao,
} from "./secoes/personalizacao";
import { Secao } from "./secoes/secao";

// Gerador (T037; research §9; data-model.md EstadoFormulario, ItemBruto.id): o
// orçamento bruto num `useReducer`, os campos "tocados", as seções abertas e a região
// de anúncios. Nada é guardado nem enviado: o estado vive só na memória da página.

// "Hoje" só existe no navegador: o HTML estático não sabe a data. Enquanto a pessoa não
// muda a emissão, ela acompanha o "hoje" local (definido depois da hidratação).
const semInscricao = () => () => {};
const hojeNoNavegador = () => hojeLocal();
const hojeNoServidor = () => "";

/**
 * Prévia em chunk à parte (research §22). O HTML estático e a hidratação mostram a
 * reserva do mesmo tamanho; logo depois, o chunk carrega e a prévia aparece (sem
 * deslocar nada). Renderizar a prévia "preguiçosa" no servidor faria o HTML estático
 * trazê-la num trecho revelado depois, em lote, por script: uma corrida com a
 * hidratação.
 */
const Previa = lazy(() => import("./previa/previa"));
/** Seção 7 (logotipo, cor e assinaturas) também em chunk à parte, pelo mesmo motivo. */
const CamposPersonalizacao = lazy(() => import("./secoes/personalizacao"));
/** Folhas de impressão (US9): chunk à parte, carregado no pedido. */
const Impressao = lazy(() => import("./previa/impressao"));
const semServidor = () => true;
const noServidor = () => false;

/** O item inicial tem `id` fixo: o HTML estático e a hidratação precisam coincidir. */
const ID_ITEM_INICIAL = "inicial";

interface EstadoTela {
  readonly formulario: EstadoFormulario;
  /** A pessoa mudou a data de emissão (deixa de acompanhar o "hoje"). */
  readonly emissaoEditada: boolean;
  /** Campos editados desde a abertura (o erro só aparece depois de editar e sair). */
  readonly editados: ReadonlySet<string>;
  /** Campos editados que já perderam o foco: o erro deles fica visível. */
  readonly tocados: ReadonlySet<string>;
  /** Houve pedido de PDF: todos os erros ficam visíveis. */
  readonly tentouGerar: boolean;
  /** Seções abertas; 1 a 4 na abertura (FR-010). */
  readonly abertas: ReadonlySet<IdSecao>;
  /** Último item removido com dados, até a próxima mudança da lista (FR-018). */
  readonly removido: Removido | null;
  /**
   * Impressão digital do último salvamento ou abertura (data-model.md Referencia);
   * `null` é o estado inicial, calculado com o "hoje" do navegador.
   */
  readonly referencia: string | null;
}

type CampoParte = keyof FornecedorBruto;
type CampoIdentificacao = keyof EstadoFormulario["identificacao"];
type CampoItem = Exclude<keyof ItemBruto, "id">;
type CampoAjuste = keyof EstadoFormulario["ajustes"];
type CampoCondicao = keyof EstadoFormulario["condicoes"];

type Acao =
  | {
      readonly tipo: "parte";
      readonly grupo: "fornecedor" | "cliente";
      readonly campo: CampoParte;
      readonly valor: string;
    }
  | {
      readonly tipo: "identificacao";
      readonly campo: CampoIdentificacao;
      readonly valor: string;
    }
  | {
      readonly tipo: "item";
      readonly id: string;
      readonly campo: CampoItem;
      readonly valor: string;
    }
  | {
      readonly tipo: "ajustes";
      readonly campo: CampoAjuste;
      readonly valor: string;
    }
  | {
      readonly tipo: "condicoes";
      readonly campo: CampoCondicao;
      readonly valor: string;
    }
  | {
      readonly tipo: "personalizacao";
      readonly campo: keyof Personalizacao;
      readonly valor: Personalizacao[keyof Personalizacao];
    }
  | { readonly tipo: "adicionar"; readonly id: string }
  | { readonly tipo: "duplicar"; readonly id: string; readonly novoId: string }
  | { readonly tipo: "remover"; readonly id: string }
  | { readonly tipo: "desfazer" }
  | { readonly tipo: "mover"; readonly id: string; readonly sentido: -1 | 1 }
  | { readonly tipo: "sair"; readonly caminho: string }
  | {
      readonly tipo: "secao";
      readonly secao: IdSecao;
      readonly aberta: boolean;
    }
  | { readonly tipo: "tentarGerar"; readonly abrir: readonly IdSecao[] }
  | {
      /** Campos com formato inválido que impediram o salvamento (FR-034). */
      readonly tipo: "revelar";
      readonly campos: readonly string[];
      readonly abrir: readonly IdSecao[];
    }
  | { readonly tipo: "salvo"; readonly referencia: string }
  | { readonly tipo: "aberto"; readonly formulario: EstadoFormulario }
  | { readonly tipo: "novo" };

function criarEstado(): EstadoTela {
  return {
    formulario: estadoInicial("", () => ID_ITEM_INICIAL),
    emissaoEditada: false,
    editados: new Set(),
    tocados: new Set(),
    tentouGerar: false,
    abertas: new Set(SECOES.slice(0, 4)),
    removido: null,
    referencia: null,
  };
}

/** Cópia da lista com `item` na posição `i`. */
const inserir = <T,>(lista: readonly T[], i: number, item: T): T[] => [
  ...lista.slice(0, i),
  item,
  ...lista.slice(i),
];
/** Cópia da lista sem a posição `i`. */
const semPosicao = <T,>(lista: readonly T[], i: number): T[] => [
  ...lista.slice(0, i),
  ...lista.slice(i + 1),
];

/** Nova lista de itens: toda mudança da lista descarta o aviso de desfazer. */
function comItens(
  estado: EstadoTela,
  itens: readonly ItemBruto[],
  removido: Removido | null = null,
): EstadoTela {
  return {
    ...estado,
    formulario: { ...estado.formulario, itens },
    removido,
  };
}

const com = <T,>(conjunto: ReadonlySet<T>, valor: T) =>
  conjunto.has(valor) ? conjunto : new Set(conjunto).add(valor);

function editar(
  estado: EstadoTela,
  caminho: string,
  formulario: EstadoFormulario,
): EstadoTela {
  return { ...estado, formulario, editados: com(estado.editados, caminho) };
}

function reduzir(estado: EstadoTela, acao: Acao): EstadoTela {
  const f = estado.formulario;
  switch (acao.tipo) {
    case "parte": {
      const parte =
        acao.grupo === "fornecedor"
          ? { ...f.fornecedor, [acao.campo]: acao.valor }
          : { ...f.cliente, [acao.campo]: acao.valor };
      return editar(estado, `${acao.grupo}.${acao.campo}`, {
        ...f,
        [acao.grupo]: parte,
      });
    }
    case "identificacao": {
      const proximo = editar(estado, `identificacao.${acao.campo}`, {
        ...f,
        identificacao: { ...f.identificacao, [acao.campo]: acao.valor },
      });
      return acao.campo === "emissao"
        ? { ...proximo, emissaoEditada: true }
        : proximo;
    }
    case "item":
      return editar(estado, `itens.${acao.id}.${acao.campo}`, {
        ...f,
        itens: f.itens.map((i) =>
          i.id === acao.id ? { ...i, [acao.campo]: acao.valor } : i,
        ),
      });
    case "ajustes":
      return editar(estado, `ajustes.${acao.campo}`, {
        ...f,
        ajustes: { ...f.ajustes, [acao.campo]: acao.valor },
      });
    case "condicoes":
      return editar(estado, `condicoes.${acao.campo}`, {
        ...f,
        condicoes: { ...f.condicoes, [acao.campo]: acao.valor },
      });
    case "personalizacao":
      return editar(estado, `personalizacao.${acao.campo}`, {
        ...f,
        personalizacao: { ...f.personalizacao, [acao.campo]: acao.valor },
      });
    case "adicionar":
      if (f.itens.length >= MAXIMO_ITENS) return estado;
      return comItens(estado, [...f.itens, novoItem(acao.id)]);
    case "duplicar": {
      const i = f.itens.findIndex((it) => it.id === acao.id);
      const original = f.itens[i];
      if (!original || f.itens.length >= MAXIMO_ITENS) return estado;
      return comItens(
        estado,
        inserir(f.itens, i + 1, { ...original, id: acao.novoId }),
      );
    }
    case "remover": {
      const i = f.itens.findIndex((it) => it.id === acao.id);
      const item = f.itens[i];
      if (!item) return estado;
      return comItens(
        estado,
        semPosicao(f.itens, i),
        itemVazio(item) ? null : { item, posicao: i },
      );
    }
    case "desfazer": {
      const r = estado.removido;
      if (!r || f.itens.length >= MAXIMO_ITENS) return estado;
      const posicao = Math.min(r.posicao, f.itens.length);
      return comItens(estado, inserir(f.itens, posicao, r.item));
    }
    case "mover": {
      const i = f.itens.findIndex((it) => it.id === acao.id);
      const destino = i + acao.sentido;
      const item = f.itens[i];
      if (!item || destino < 0 || destino >= f.itens.length) return estado;
      return comItens(estado, inserir(semPosicao(f.itens, i), destino, item));
    }
    case "sair":
      return estado.editados.has(acao.caminho)
        ? { ...estado, tocados: com(estado.tocados, acao.caminho) }
        : estado;
    case "secao": {
      const abertas = new Set(estado.abertas);
      if (acao.aberta) abertas.add(acao.secao);
      else abertas.delete(acao.secao);
      return { ...estado, abertas };
    }
    case "tentarGerar": {
      const abertas = new Set(estado.abertas);
      for (const s of acao.abrir) abertas.add(s);
      return { ...estado, tentouGerar: true, abertas };
    }
    case "revelar": {
      const abertas = new Set(estado.abertas);
      for (const s of acao.abrir) abertas.add(s);
      const editados = new Set(estado.editados);
      const tocados = new Set(estado.tocados);
      for (const c of acao.campos) {
        editados.add(c);
        tocados.add(c);
      }
      return { ...estado, abertas, editados, tocados };
    }
    case "salvo":
      return { ...estado, referencia: acao.referencia };
    case "aberto":
      // O arquivo substitui o orçamento inteiro: a emissão é a do arquivo, os erros só
      // aparecem depois de editar (como num orçamento digitado) e o aviso de desfazer
      // some. A referência passa a ser o orçamento aberto (FR-060).
      return {
        ...estado,
        formulario: acao.formulario,
        emissaoEditada: true,
        editados: new Set(),
        tocados: new Set(),
        tentouGerar: false,
        removido: null,
        referencia: impressaoDigital(acao.formulario),
      };
    case "novo":
      return criarEstado();
  }
}

/** O formulário com a emissão no "hoje" enquanto a pessoa não a mudou. */
function formularioEfetivo(estado: EstadoTela, hoje: string): EstadoFormulario {
  if (estado.emissaoEditada) return estado.formulario;
  const f = estado.formulario;
  return { ...f, identificacao: { ...f.identificacao, emissao: hoje } };
}

/** Um erro por campo, na ordem do formulário (a mesma do domínio). */
function errosPorCampo(f: EstadoFormulario): ReadonlyMap<string, ErroCampo> {
  const r = montarOrcamento(f);
  const mapa = new Map<string, ErroCampo>();
  if ("erros" in r)
    for (const e of r.erros) if (!mapa.has(e.campo)) mapa.set(e.campo, e);
  return mapa;
}

/** Elemento que recebe o foco para um erro: "sem itens" vai à descrição do primeiro. */
function alvoDoErro(campo: string, f: EstadoFormulario): string {
  if (campo === "itens") {
    const primeiro = f.itens[0];
    return primeiro
      ? idDoCampo(`itens.${primeiro.id}.descricao`)
      : "erro-itens";
  }
  return idDoCampo(campo);
}

/**
 * Foca o elemento. Logo depois de a seção abrir, o conteúdo do `<details>` pode ainda
 * estar com `content-visibility: hidden` (início da animação de abertura) e recusar o
 * foco: nesse caso, tenta de novo nos quadros seguintes.
 */
function focar(elemento: HTMLElement | null, tentativas = 5): void {
  if (!elemento) return;
  elemento.focus();
  if (document.activeElement !== elemento && tentativas > 1) {
    requestAnimationFrame(() => focar(elemento, tentativas - 1));
  }
}

/** O usuário pediu menos movimento (NFR-011). */
const movimentoReduzido = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Aplica a reordenação numa transição de visualização (guia `dynamic-sort`): escopada à
 * lista onde houver, senão no documento, senão sem animação. Com movimento reduzido,
 * nem inicia a transição.
 */
function comTransicao(lista: HTMLElement | null, atualizar: () => void): void {
  type ComTransicao = { startViewTransition?: (f: () => void) => unknown };
  const escopo = lista as (HTMLElement & ComTransicao) | null;
  const documento = document as Document & ComTransicao;
  if (movimentoReduzido()) atualizar();
  else if (escopo?.startViewTransition) escopo.startViewTransition(atualizar);
  else if (documento.startViewTransition)
    documento.startViewTransition(atualizar);
  else atualizar();
}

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

/** Resumo de uma parte fechada: "nome fantasia ou nome · e-mail" (FR-009). */
function resumoParte(p: {
  nome: string;
  email: string;
  nomeFantasia?: string;
}) {
  return [(p.nomeFantasia ?? "").trim() || p.nome.trim(), p.email.trim()]
    .filter(Boolean)
    .join(" · ");
}

/** Resumo da seção 7 fechada: "Com logotipo · cor laranja" (FR-009). */
function resumoPersonalizacao(p: Personalizacao): string {
  const sugerida = CORES_SUGERIDAS.find((c) => c.hex === p.cor);
  const cor = sugerida
    ? sugerida.nome.replace(" (padrão)", "").toLowerCase()
    : "personalizada";
  return [
    p.logotipo ? "Com logotipo" : "Sem logotipo",
    `cor ${cor}`,
    p.assinaturaFornecedor ? "assinatura do fornecedor" : "",
    p.aceiteCliente ? "aceite do cliente" : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

export function Gerador() {
  const [estado, despachar] = useReducer(reduzir, undefined, criarEstado);
  const hoje = useSyncExternalStore(
    semInscricao,
    hojeNoNavegador,
    hojeNoServidor,
  );
  const formulario = useMemo(
    () => formularioEfetivo(estado, hoje),
    [estado, hoje],
  );
  const erros = useMemo(() => errosPorCampo(formulario), [formulario]);

  // Alterações não salvas (FR-060 a FR-062): o orçamento difere da referência? O estado
  // inicial conta como salvo; baixar o PDF não muda a referência (FR-061).
  const referenciaInicial = useMemo(
    () => impressaoDigital(formularioEfetivo(criarEstado(), hoje)),
    [hoje],
  );
  const referencia = estado.referencia ?? referenciaInicial;
  const impressaoAtual = useMemo(
    () => impressaoDigital(formulario),
    [formulario],
  );
  const alterado = impressaoAtual !== referencia;
  useEffect(() => (alterado ? avisarAoSair() : undefined), [alterado]);
  const situacao: SituacaoOrcamento = alterado
    ? "alterado"
    : estado.referencia === null
      ? "exemplo"
      : "salvo";
  const hidratado = useSyncExternalStore(semInscricao, semServidor, noServidor);

  // Região de anúncios (uma por página). Esvazia antes, para repetir a mesma frase.
  const regiao = useRef<HTMLParagraphElement>(null);
  const erroPendente = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const ultimoAnuncio = useRef(0);
  const anunciar = useCallback((mensagem: string) => {
    clearTimeout(erroPendente.current);
    ultimoAnuncio.current = performance.now();
    const r = regiao.current;
    if (!r) return;
    r.textContent = "";
    requestAnimationFrame(() => {
      r.textContent = mensagem;
    });
  }, []);

  const visivel = (campo: string) =>
    estado.tentouGerar || estado.tocados.has(campo);
  const erroVisivel = (caminho: string) => {
    const e = erros.get(caminho);
    return e && visivel(caminho) ? mensagemDeErro(e) : undefined;
  };

  /** Mostra o erro do campo que perdeu o foco e o anuncia. */
  function revelar(caminho: string) {
    despachar({ tipo: "sair", caminho });
    // Erro que aparece ao sair do campo: anunciado um instante depois, para não falar
    // por cima do próximo campo (guia `accessible-error-announcement`). Se um anúncio
    // geral acabou de sair (o resumo do pedido de PDF), ele prevalece.
    const e = erros.get(caminho);
    if (!e || !estado.editados.has(caminho)) return;
    if (performance.now() - ultimoAnuncio.current < 1000) return;
    const rotulo =
      document.querySelector(`label[for="${idDoCampo(caminho)}"]`)
        ?.textContent ?? "";
    clearTimeout(erroPendente.current);
    erroPendente.current = setTimeout(() => {
      const r = regiao.current;
      if (r) r.textContent = `${rotulo}: ${mensagemDeErro(e)}`;
    }, 500);
  }

  // Um toque em outro controle tira o foco do campo no `pointerdown`; se o erro
  // aparecesse ali, o controle tocado poderia descer antes do `click` e o toque se
  // perderia (visto no celular, em 320 px). Com o ponteiro pressionado, o erro espera o
  // fim do toque.
  const ponteiroPressionado = useRef(false);
  const saidasPendentes = useRef<(() => void)[]>([]);
  useEffect(() => {
    const pressionar = () => {
      ponteiroPressionado.current = true;
    };
    const soltar = () => {
      // Depois do `click` do mesmo toque, que vem logo após o `pointerup`.
      setTimeout(() => {
        ponteiroPressionado.current = false;
        const pendentes = saidasPendentes.current;
        saidasPendentes.current = [];
        for (const executar of pendentes) executar();
      }, 0);
    };
    document.addEventListener("pointerdown", pressionar, true);
    document.addEventListener("pointerup", soltar, true);
    document.addEventListener("pointercancel", soltar, true);
    return () => {
      document.removeEventListener("pointerdown", pressionar, true);
      document.removeEventListener("pointerup", soltar, true);
      document.removeEventListener("pointercancel", soltar, true);
    };
  }, []);

  const contexto: Formulario = {
    erro: erroVisivel,
    sair: (caminho) => {
      if (ponteiroPressionado.current) {
        saidasPendentes.current.push(() => revelar(caminho));
      } else {
        revelar(caminho);
      }
    },
    anunciar,
  };

  function preparar() {
    const r = montarOrcamento(formulario);
    if ("documento" in r) {
      return {
        documento: r.documento,
        nomeArquivo: nomeArquivo(r.documento.identificacao, "pdf"),
      };
    }
    const campos = [...new Set(r.erros.map((e) => e.campo))];
    const abrir = [...new Set(campos.map(secaoDoCampo))];
    // A seção com o primeiro erro abre antes de o foco ir ao campo (FR-033).
    flushSync(() => despachar({ tipo: "tentarGerar", abrir }));
    const primeiro = campos[0];
    if (primeiro)
      focar(document.getElementById(alvoDoErro(primeiro, formulario)));
    anunciar(`${reviseCampos(campos.length)} antes de gerar o orçamento.`);
    return null;
  }

  const geracao = useGeracaoPdf({ preparar, anunciar });

  // Imprimir (T063; FR-048): a mesma validação do PDF; válido, as folhas entram no DOM e
  // `window.print()` vem depois que elas ficam prontas. Não marca salvamento (FR-061).
  const [impressao, setImpressao] = useState<OrcamentoDocumento | null>(null);
  function imprimir() {
    const pronto = preparar();
    if (pronto) setImpressao(pronto.documento);
  }

  // Arquivo do orçamento (T058; research §12; contracts/arquivo.md). O retorno em linha
  // vale para o orçamento em que foi dado: some na próxima alteração.
  const { confirmar, dialogo } = useConfirmacao();
  const [retorno, setRetorno] = useState<{
    readonly retorno: Retorno;
    readonly impressao: string;
  } | null>(null);
  const alteradoAtual = useRef(alterado);
  const impressaoMaisRecente = useRef(impressaoAtual);
  useLayoutEffect(() => {
    alteradoAtual.current = alterado;
    impressaoMaisRecente.current = impressaoAtual;
  });

  function salvar() {
    const r = serializarOrcamento(formulario);
    if (!r.ok) {
      // Só os campos preenchidos com formato inválido impedem o rascunho (FR-034).
      const campos = [...new Set(r.erros.map((e) => e.campo))];
      const abrir = [...new Set(campos.map(secaoDoCampo))];
      flushSync(() => despachar({ tipo: "revelar", campos, abrir }));
      const primeiro = campos[0];
      if (primeiro)
        focar(document.getElementById(alvoDoErro(primeiro, formulario)));
      setRetorno(null);
      anunciar(`${reviseCampos(campos.length)} antes de salvar o orçamento.`);
      return;
    }
    baixar(
      new Blob([r.json], { type: "application/json" }),
      nomeArquivo(formulario.identificacao, "json"),
    );
    despachar({ tipo: "salvo", referencia: impressaoAtual });
    // O navegador não confirma a gravação: a mensagem não diz "salvo no disco" (FR-063).
    const mensagem =
      "Arquivo do orçamento gerado. Confira a pasta de downloads.";
    setRetorno({
      retorno: { tipo: "sucesso", mensagem },
      impressao: impressaoAtual,
    });
    anunciar(mensagem);
  }

  async function abrir(arquivo: File) {
    // A leitura fica num chunk à parte, carregado só aqui (research §22).
    const { lerArquivo } = await import("../lib/ler-arquivo");
    const r = await lerArquivo(arquivo);
    if (!r.ok) {
      // A tela não muda (FR-053): só o aviso em linha e o anúncio.
      setRetorno({
        retorno: { tipo: "erro", mensagem: r.mensagem },
        impressao: impressaoMaisRecente.current,
      });
      anunciar(r.mensagem);
      return;
    }
    if (alteradoAtual.current && !(await confirmar("substituir"))) {
      return;
    }
    despachar({ tipo: "aberto", formulario: r.estado });
    const mensagem = "Orçamento aberto.";
    setRetorno({
      retorno: { tipo: "sucesso", mensagem },
      impressao: impressaoDigital(r.estado),
    });
    anunciar(mensagem);
  }

  async function novo() {
    if (alteradoAtual.current && !(await confirmar("novo"))) {
      return;
    }
    flushSync(() => despachar({ tipo: "novo" }));
    setRetorno(null);
    // Foco no início do formulário (FR-055).
    focar(document.getElementById(idDoCampo("fornecedor.nome")));
  }

  // Barra fixa do celular (US5): some com a prévia na janela e com um campo em foco
  // (teclado virtual aberto; campo e mensagem nunca cobertos).
  const previaVisivel = usePreviaVisivel();
  const [campoEmFoco, setCampoEmFoco] = useState(false);
  const focoEntrou = (e: FocusEvent<HTMLDivElement>) =>
    setCampoEmFoco(e.target.matches(CONTROLES));
  const focoSaiu = (e: FocusEvent<HTMLDivElement>) => {
    const destino = e.relatedTarget;
    setCampoEmFoco(
      destino instanceof Element &&
        e.currentTarget.contains(destino) &&
        destino.matches(CONTROLES),
    );
  };

  // Lista de itens (T045; contracts/ui.md, "Itens"): cada ação aplica a mudança de uma
  // vez (`flushSync`), põe o foco no lugar previsto e faz um único anúncio. A lista mais
  // recente fica num ref: a reordenação animada roda depois do clique.
  const itensAtuais = useRef(estado.formulario.itens);
  useLayoutEffect(() => {
    itensAtuais.current = estado.formulario.itens;
  });
  const posicaoDe = (id: string) =>
    itensAtuais.current.findIndex((i) => i.id === id);
  const descricaoDe = (id: string) =>
    document.getElementById(idDoCampo(`itens.${id}.descricao`));

  function adicionarItem() {
    const id = crypto.randomUUID();
    flushSync(() => despachar({ tipo: "adicionar", id }));
    const i = posicaoDe(id);
    if (i < 0) return;
    focar(descricaoDe(id));
    anunciar(`Item ${i + 1} adicionado.`);
  }

  function duplicarItem(id: string) {
    const i = posicaoDe(id);
    const novoId = crypto.randomUUID();
    flushSync(() => despachar({ tipo: "duplicar", id, novoId }));
    if (posicaoDe(novoId) < 0) return;
    focar(descricaoDe(novoId));
    anunciar(`Item ${i + 1} duplicado.`);
  }

  function removerItem(id: string) {
    const i = posicaoDe(id);
    if (i < 0) return;
    flushSync(() => despachar({ tipo: "remover", id }));
    // Com aviso, o foco vai ao "Desfazer"; sem (item vazio), ao vizinho.
    const restantes = itensAtuais.current;
    const vizinho = restantes[i] ?? restantes[i - 1];
    focar(
      document.getElementById(ID_DESFAZER_REMOCAO) ??
        (vizinho
          ? descricaoDe(vizinho.id)
          : document.getElementById(ID_ADICIONAR_ITEM)),
    );
    anunciar(`Item ${i + 1} removido.`);
  }

  function desfazerRemocao() {
    const r = estado.removido;
    if (!r) return;
    flushSync(() => despachar({ tipo: "desfazer" }));
    if (posicaoDe(r.item.id) < 0) return;
    focar(descricaoDe(r.item.id));
    anunciar("Item restaurado.");
  }

  function moverItem(id: string, sentido: -1 | 1) {
    // O foco fica no controle usado (o botão ou o botão do menu), que acompanha o item:
    // se o React o tirar do documento ao mover o nó, volta para ele.
    const usado =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    comTransicao(document.getElementById(ID_LISTA_ITENS), () => {
      const i = posicaoDe(id);
      const destino = i + sentido;
      if (i < 0 || destino < 0 || destino >= itensAtuais.current.length) return;
      flushSync(() => despachar({ tipo: "mover", id, sentido }));
      if (usado?.isConnected && document.activeElement !== usado) usado.focus();
      anunciar(`Item ${i + 1} movido para a posição ${destino + 1}.`);
    });
  }

  /** Campos com erro visível em cada seção (aviso "Revise N campo(s)", FR-009). */
  const errosNaSecao = (secao: IdSecao) =>
    [...erros.keys()].filter((c) => secaoDoCampo(c) === secao && visivel(c))
      .length;
  const propsSecao = (secao: IdSecao) => ({
    id: `secao-${secao}`,
    erros: errosNaSecao(secao),
    aberta: estado.abertas.has(secao),
    alternar: (aberta: boolean) => despachar({ tipo: "secao", secao, aberta }),
  });

  const alterarPersonalizacao: AlterarPersonalizacao = useCallback(
    (campo, valor) => despachar({ tipo: "personalizacao", campo, valor }),
    [],
  );

  const f = formulario;
  const erroItens = erroVisivel("itens");
  const erroTotal = erroVisivel("resumo.total");
  return (
    <ContextoFormulario value={contexto}>
      <BarraOrcamento
        situacao={situacao}
        retorno={
          retorno && retorno.impressao === impressaoAtual
            ? retorno.retorno
            : null
        }
        novo={() => void novo()}
        abrir={(arquivo) => void abrir(arquivo)}
        salvar={salvar}
      />
      <div className="grid gap-6 lg:grid-cols-[7fr_5fr] lg:items-start">
        <div
          role="group"
          aria-labelledby="seu-orcamento"
          className="grid gap-3"
          onFocus={focoEntrou}
          onBlur={focoSaiu}
        >
          <Secao
            {...propsSecao("fornecedor")}
            nome="Dados do fornecedor"
            icone={<IconePredio />}
            resumo={resumoParte(f.fornecedor)}
          >
            <CamposParte
              grupo="fornecedor"
              dados={f.fornecedor}
              alterar={(campo, valor) =>
                despachar({ tipo: "parte", grupo: "fornecedor", campo, valor })
              }
            />
          </Secao>
          <Secao
            {...propsSecao("cliente")}
            nome="Dados do cliente"
            icone={<IconeUsuario />}
            resumo={resumoParte(f.cliente)}
          >
            <CamposParte
              grupo="cliente"
              dados={f.cliente}
              alterar={(campo, valor) =>
                despachar({ tipo: "parte", grupo: "cliente", campo, valor })
              }
            />
          </Secao>
          <Secao
            {...propsSecao("identificacao")}
            nome="Identificação do orçamento"
            icone={<IconeCalendario />}
            resumo={resumoIdentificacao(f.identificacao)}
          >
            <CamposIdentificacao
              dados={f.identificacao}
              alterar={(campo, valor) =>
                despachar({ tipo: "identificacao", campo, valor })
              }
            />
          </Secao>
          <Secao
            {...propsSecao("itens")}
            nome="Produtos e serviços"
            icone={<IconeLista />}
            resumo={resumoItens(f.itens)}
          >
            <ListaItens
              itens={f.itens}
              removido={estado.removido}
              alterar={(id, campo, valor) =>
                despachar({ tipo: "item", id, campo, valor })
              }
              adicionar={adicionarItem}
              duplicar={duplicarItem}
              remover={removerItem}
              mover={moverItem}
              desfazer={desfazerRemocao}
            />
            {erroItens ? (
              <p
                id="erro-itens"
                tabIndex={-1}
                className="text-sm font-medium text-erro"
              >
                {erroItens}
              </p>
            ) : null}
          </Secao>
          <Secao
            {...propsSecao("ajustes")}
            nome="Descontos e despesas adicionais"
            icone={<IconePercentual />}
            resumo={resumoAjustes(f)}
          >
            <CamposAjustes
              formulario={f}
              alterar={(campo, valor) =>
                despachar({ tipo: "ajustes", campo, valor })
              }
              erroTotal={erroTotal}
            />
          </Secao>
          <Secao
            {...propsSecao("condicoes")}
            nome="Condições comerciais"
            icone={<IconeAperto />}
            resumo={resumoCondicoes(f.condicoes)}
          >
            <CamposCondicoes
              dados={f.condicoes}
              alterar={(campo, valor) =>
                despachar({ tipo: "condicoes", campo, valor })
              }
            />
          </Secao>
          <Secao
            {...propsSecao("personalizacao")}
            nome="Personalização"
            icone={<IconePaleta />}
            resumo={resumoPersonalizacao(f.personalizacao)}
          >
            {hidratado ? (
              <Suspense fallback={null}>
                <CamposPersonalizacao
                  dados={f.personalizacao}
                  alterar={alterarPersonalizacao}
                />
              </Suspense>
            ) : null}
          </Secao>
        </div>

        <section
          id={ID_PREVIA}
          aria-labelledby="previa-titulo"
          tabIndex={-1}
          className="previa grid gap-4 rounded-xl border border-borda bg-cartao p-4"
        >
          {hidratado ? (
            <Suspense fallback={<PreviaReservada />}>
              <Previa formulario={formulario} hoje={hoje} />
            </Suspense>
          ) : (
            <PreviaReservada />
          )}
          <Acoes {...geracao} imprimir={imprimir} />
        </section>
      </div>
      <BarraAcoes
        {...geracao}
        visivel={!previaVisivel && !campoEmFoco}
        verPrevia={verPrevia}
      />
      {dialogo}
      {impressao ? (
        <Suspense fallback={null}>
          <Impressao documento={impressao} limpar={setImpressao} />
        </Suspense>
      ) : null}
      <p id="anuncio" ref={regiao} role="status" className="sr-only" />
    </ContextoFormulario>
  );
}
