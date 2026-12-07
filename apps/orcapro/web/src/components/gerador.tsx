"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";

import { hoje as hojeLocal } from "../domain/datas";
import {
  estadoInicial,
  montarOrcamento,
  nomeArquivo,
} from "../domain/orcamento";
import type {
  EstadoFormulario,
  ErroCampo,
  FornecedorBruto,
  ItemBruto,
} from "../domain/tipos";
import { mensagemDeErro, reviseCampos } from "../lib/mensagens";
import { Acoes, useGeracaoPdf } from "./acoes";
import {
  IconeCalendario,
  IconeDocumento,
  IconeLista,
  IconePredio,
  IconeUsuario,
} from "./icones";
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
import { Item, ListaUnidades } from "./secoes/item";
import { CamposParte } from "./secoes/parte";
import { Secao } from "./secoes/secao";

// Gerador (T037; research §9; data-model.md EstadoFormulario, ItemBruto.id): o
// orçamento bruto num `useReducer`, os campos "tocados", as seções abertas e a região
// de anúncios. Nada é guardado nem enviado: o estado vive só na memória da página.

// "Hoje" só existe no navegador: o HTML estático não sabe a data. Enquanto a pessoa não
// muda a emissão, ela acompanha o "hoje" local (definido depois da hidratação).
const semInscricao = () => () => {};
const hojeNoNavegador = () => hojeLocal();
const hojeNoServidor = () => "";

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
}

type CampoParte = keyof FornecedorBruto;
type CampoIdentificacao = keyof EstadoFormulario["identificacao"];
type CampoItem = Exclude<keyof ItemBruto, "id">;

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
  | { readonly tipo: "sair"; readonly caminho: string }
  | {
      readonly tipo: "secao";
      readonly secao: IdSecao;
      readonly aberta: boolean;
    }
  | { readonly tipo: "tentarGerar"; readonly abrir: readonly IdSecao[] };

function criarEstado(): EstadoTela {
  return {
    formulario: estadoInicial("", () => ID_ITEM_INICIAL),
    emissaoEditada: false,
    editados: new Set(),
    tocados: new Set(),
    tentouGerar: false,
    abertas: new Set(SECOES.slice(0, 4)),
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

  const f = formulario;
  const erroItens = erroVisivel("itens");
  const erroTotal = erroVisivel("resumo.total");
  return (
    <ContextoFormulario value={contexto}>
      <div className="grid gap-6 lg:grid-cols-[7fr_5fr] lg:items-start">
        <div
          role="group"
          aria-labelledby="seu-orcamento"
          className="grid gap-3"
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
          >
            <ListaUnidades />
            <ol aria-label="Itens do orçamento" className="grid gap-4">
              {f.itens.map((item, i) => (
                <li key={item.id}>
                  <Item
                    item={item}
                    numero={i + 1}
                    alterar={(campo, valor) =>
                      despachar({ tipo: "item", id: item.id, campo, valor })
                    }
                  />
                </li>
              ))}
            </ol>
            {erroItens ? (
              <p
                id="erro-itens"
                tabIndex={-1}
                className="text-sm font-medium text-erro"
              >
                {erroItens}
              </p>
            ) : null}
            {erroTotal ? (
              <p
                id={idDoCampo("resumo.total")}
                tabIndex={-1}
                className="text-sm font-medium text-erro"
              >
                {erroTotal}
              </p>
            ) : null}
          </Secao>
        </div>

        <section
          id="previa"
          aria-labelledby="previa-titulo"
          tabIndex={-1}
          className="grid gap-4 rounded-xl border border-borda bg-cartao p-4 lg:sticky lg:top-4"
        >
          <h2
            id="previa-titulo"
            className="flex items-center gap-2 font-semibold"
          >
            <IconeDocumento className="size-5 text-primaria" />
            Pré-visualização
          </h2>
          <Acoes {...geracao} />
        </section>
      </div>
      <p id="anuncio" ref={regiao} role="status" className="sr-only" />
    </ContextoFormulario>
  );
}
