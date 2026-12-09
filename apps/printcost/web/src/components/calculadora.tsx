"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from "react";

import { calcular, interpretarEntradas, type Textos } from "../domain/calcular";
import {
  CAMPOS_CONFIGURACAO,
  lerConfiguracoes,
  serializarConfiguracoes,
  type Configuracoes,
} from "../domain/configuracoes";
import { CAMPOS, interpretar, REGRAS } from "../domain/entrada";
import { EXEMPLO_C1 } from "../domain/exemplo";
import { moeda, percentualCurto } from "../domain/formatar";
import { arredondar } from "../domain/fracao";
import { deveEnviarSinal } from "../domain/sinal";
import type { CampoId, Interpretado } from "../domain/tipos";
import {
  armazenamentoDisponivel,
  gravar,
  lerGuardado,
  remover,
} from "../lib/armazenamento";
import { enviarSinal } from "../lib/sinal";
import { Acoes } from "./acoes";
import { AvisoExemplo } from "./aviso-exemplo";
import { Painel } from "./resultado/painel";
import { SecaoAvancados } from "./secoes/avancados";
import { DEFINICOES } from "./secoes/campos";
import { SecaoImpressao } from "./secoes/impressao";
import { SecaoMaterial } from "./secoes/material";
import { SecaoPrecificacao } from "./secoes/precificacao";
import { MENSAGEM_TEMPO_ZERO, mensagemCampo } from "./secoes/mensagens";

// Estado da calculadora (data-model.md, "EstadoCalculadora"; research §5). Só o texto de
// cada campo, o "tocado", a opção de desgaste e os controles de "lembrar" vão para o
// estado; a interpretação, o resultado e as mensagens são derivados a cada render.

type Estado = {
  readonly textos: Textos;
  readonly tocados: Readonly<Record<CampoId, boolean>>;
  readonly desgasteAtivo: boolean;
  readonly lembrar: boolean;
  readonly armazenamentoDisponivel: boolean;
  /** Exemplo ativo: aviso visível e nenhuma gravação (FR-016). */
  readonly exemplo: boolean;
  /** Conta as cargas do exemplo (cada uma abre "03 Custos avançados"). */
  readonly cargasExemplo: number;
  /** Conta as reposições das configurações lembradas (o painel não as anuncia). */
  readonly restauracao: number;
  /** O sinal de cálculo já saiu neste carregamento (FR-025; no máximo uma vez). */
  readonly sinalEnviado: boolean;
};

type Acao =
  | { tipo: "digitar"; campo: CampoId; texto: string }
  | { tipo: "tocar"; campo: CampoId }
  | { tipo: "desgaste"; ativo: boolean }
  | { tipo: "repor"; configuracoes: Configuracoes }
  | { tipo: "lembrar"; ativo: boolean }
  | { tipo: "indisponivel" }
  | { tipo: "nova-impressao" }
  | { tipo: "exemplo" }
  | { tipo: "sair-exemplo"; configuracoes: Configuracoes | null }
  | { tipo: "restaurar-tudo" }
  | { tipo: "sinal-enviado" };

/** Dados da impressão: limpos por "Nova impressão" e nunca guardados (FR-014). */
const CAMPOS_IMPRESSAO = [
  "consumo",
  "horas",
  "minutos",
  "maoDeObra",
  "embalagem",
  "outros",
  "margem",
  "taxas",
] as const satisfies readonly CampoId[];

const todos = <T,>(valor: T) =>
  Object.fromEntries(CAMPOS.map((c) => [c, valor])) as Record<CampoId, T>;

const INICIAL: Estado = {
  textos: todos(""),
  tocados: todos(false),
  desgasteAtivo: false,
  lembrar: false,
  armazenamentoDisponivel: true,
  exemplo: false,
  cargasExemplo: 0,
  restauracao: 0,
  sinalEnviado: false,
};

const mensagemDoTexto = (campo: CampoId, texto: string) =>
  mensagemCampo(campo, interpretar(texto, REGRAS[campo]));

function reducer(estado: Estado, acao: Acao): Estado {
  switch (acao.tipo) {
    case "digitar": {
      // Corrigido, o campo volta a esperar o `blur` ou a pausa para um novo erro.
      const tocado =
        estado.tocados[acao.campo] &&
        mensagemDoTexto(acao.campo, acao.texto) !== null;
      return {
        ...estado,
        textos: { ...estado.textos, [acao.campo]: acao.texto },
        tocados: { ...estado.tocados, [acao.campo]: tocado },
      };
    }
    case "tocar":
      return estado.tocados[acao.campo]
        ? estado
        : { ...estado, tocados: { ...estado.tocados, [acao.campo]: true } };
    case "desgaste":
      // Só a opção muda: os textos do desgaste ficam guardados (Cenário C12).
      return { ...estado, desgasteAtivo: acao.ativo };
    case "repor":
      // Configurações lembradas, já validadas; sem "tocados", logo sem mensagens.
      return {
        ...estado,
        textos: { ...estado.textos, ...acao.configuracoes.campos },
        desgasteAtivo: acao.configuracoes.desgaste,
        lembrar: true,
        restauracao: estado.restauracao + 1,
      };
    case "lembrar":
      return { ...estado, lembrar: acao.ativo };
    case "indisponivel":
      return { ...estado, lembrar: false, armazenamentoDisponivel: false };
    case "nova-impressao": {
      const limpos = Object.fromEntries(CAMPOS_IMPRESSAO.map((c) => [c, ""]));
      return {
        ...estado,
        textos: { ...estado.textos, ...limpos },
        tocados: todos(false),
      };
    }
    case "exemplo":
      // Substitui os valores na tela, sem "tocados" (logo sem mensagens).
      return {
        ...estado,
        textos: { ...EXEMPLO_C1.textos },
        tocados: todos(false),
        desgasteAtivo: EXEMPLO_C1.desgasteAtivo,
        exemplo: true,
        cargasExemplo: estado.cargasExemplo + 1,
      };
    case "sair-exemplo":
      // O exemplo sai por inteiro: configurações lembradas (ou vazias), impressão vazia
      // (data-model.md, transições).
      return {
        ...estado,
        textos: { ...todos(""), ...acao.configuracoes?.campos },
        tocados: todos(false),
        desgasteAtivo: acao.configuracoes?.desgaste ?? false,
        exemplo: false,
      };
    case "restaurar-tudo":
      return {
        ...INICIAL,
        armazenamentoDisponivel: estado.armazenamentoDisponivel,
        cargasExemplo: estado.cargasExemplo,
        restauracao: estado.restauracao,
        sinalEnviado: estado.sinalEnviado,
      };
    case "sinal-enviado":
      return { ...estado, sinalEnviado: true };
  }
}

/**
 * Configurações lembradas (research §11; data-model.md, "Configuracoes"). Lê logo após a
 * hidratação, antes da pintura (`useLayoutEffect`): o HTML exportado já mostrou os campos
 * vazios; conteúdo inválido apaga a chave sem mensagem (US4, cenário 6). Com a opção
 * marcada, grava a cada alteração válida de uma configuração; um texto inválido mantém
 * o último válido. Desmarcar e "Restaurar tudo" removem a chave (por `esquecer`).
 */
function useConfiguracoesLembradas(
  estado: Estado,
  despachar: (acao: Acao) => void,
) {
  const gravado = useRef<Configuracoes | null>(null);
  const ultimoTexto = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (!armazenamentoDisponivel()) {
      despachar({ tipo: "indisponivel" });
      return;
    }
    const bruto = lerGuardado();
    if (bruto === null) return;
    const configuracoes = lerConfiguracoes(bruto);
    if (configuracoes === null) {
      remover();
      return;
    }
    gravado.current = configuracoes;
    ultimoTexto.current = bruto;
    despachar({ tipo: "repor", configuracoes });
  }, [despachar]);

  const { textos, desgasteAtivo, lembrar } = estado;
  // Com o exemplo ativo nada é gravado (FR-016; data-model.md, "Configuracoes").
  const ativo = lembrar && estado.armazenamentoDisponivel && !estado.exemplo;
  // Os seis textos e o desgaste, numa chave estável para a dependência do efeito.
  const atuais = JSON.stringify([
    ...CAMPOS_CONFIGURACAO.map((c) => textos[c]),
    desgasteAtivo,
  ]);

  useEffect(() => {
    if (!ativo) return;
    const lidos = JSON.parse(atuais) as [...string[], boolean];
    const campos = Object.fromEntries(
      CAMPOS_CONFIGURACAO.map((c, i) => [c, lidos[i]]),
    ) as Configuracoes["campos"];
    const texto = serializarConfiguracoes(
      { campos, desgaste: lidos[CAMPOS_CONFIGURACAO.length] === true },
      gravado.current,
    );
    if (texto === ultimoTexto.current) return;
    if (!gravar(texto)) {
      despachar({ tipo: "indisponivel" });
      return;
    }
    gravado.current = lerConfiguracoes(texto);
    ultimoTexto.current = texto;
  }, [ativo, atuais, despachar]);

  const esquecer = useCallback(() => {
    remover();
    gravado.current = null;
    ultimoTexto.current = null;
  }, []);

  /** Configurações guardadas agora, já validadas; `null` sem chave ou inválidas. */
  const lidas = useCallback((): Configuracoes | null => {
    if (!armazenamentoDisponivel()) return null;
    return lerConfiguracoes(lerGuardado());
  }, []);

  return { esquecer, lidas };
}

/**
 * Tempo informado, válido e igual a zero, com energia ou desgaste em uso: só então o
 * tempo bloqueia o custo (spec, "Dependências dos resultados").
 */
function tempoZeroEmUso(
  textos: Textos,
  campos: Readonly<Record<CampoId, Interpretado>>,
  desgasteAtivo: boolean,
): boolean {
  const { horas: h, minutos: m } = campos;
  if (h.estado === "invalido" || m.estado === "invalido") return false;
  if (h.estado === "vazio" && m.estado === "vazio") return false;
  const zero = (i: Interpretado) =>
    i.estado === "vazio" || (i.estado === "valido" && i.valor.n === 0n);
  const emUso =
    textos.potencia.trim() !== "" ||
    textos.tarifa.trim() !== "" ||
    desgasteAtivo;
  return zero(h) && zero(m) && emUso;
}

/** Percentual em centésimos de ponto (30,5% → 3050n); `null` se vazio ou inválido. */
function centesimos(i: Interpretado): bigint | null {
  return i.estado === "valido" ? arredondar(i.valor, 2) : null;
}

/** contracts/ui.md, "soma ≥ 100": mensagem em 04, independente do custo. */
function mensagemSoma(
  campos: Readonly<Record<CampoId, Interpretado>>,
): string | null {
  const m = centesimos(campos.margem);
  const t =
    centesimos(campos.taxas) ?? (campos.taxas.estado === "vazio" ? 0n : null);
  if (m === null || t === null || m + t < 10000n) return null;
  return `Margem e taxas somadas precisam ficar abaixo de 100%. Hoje somam ${percentualCurto(m + t)}.`;
}

/** Espera para não falar por cima do campo que recebe o foco (research §5). */
const ATRASO_ANUNCIO_MS = 500;

/**
 * Uma região `aria-live="polite"` para os erros de campo (guia
 * `accessible-error-announcement`): cada erro é anunciado uma vez, 500 ms depois do
 * `blur` que o revelou, e a frase some quando o campo é corrigido.
 */
function useAnuncioErros() {
  const [texto, setTexto] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const anunciados = useRef(new Set<CampoId>());
  const ultimo = useRef<CampoId | null>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const anunciar = useCallback((campo: CampoId, mensagem: string) => {
    if (anunciados.current.has(campo)) return;
    anunciados.current.add(campo);
    ultimo.current = campo;
    clearTimeout(timer.current);
    setTexto("");
    timer.current = setTimeout(
      () => setTexto(`${DEFINICOES[campo].rotulo}: ${mensagem}`),
      ATRASO_ANUNCIO_MS,
    );
  }, []);

  const esquecer = useCallback((campo: CampoId) => {
    anunciados.current.delete(campo);
    if (ultimo.current !== campo) return;
    clearTimeout(timer.current);
    ultimo.current = null;
    setTexto("");
  }, []);

  /** "Nova impressão" e "Restaurar tudo" removem as mensagens (FR-014). */
  const limpar = useCallback(() => {
    anunciados.current.clear();
    ultimo.current = null;
    clearTimeout(timer.current);
    setTexto("");
  }, []);

  return { texto, anunciar, esquecer, limpar };
}

export function Calculadora() {
  const [estado, despachar] = useReducer(reducer, INICIAL);
  const anuncio = useAnuncioErros();
  const { esquecer, lidas } = useConfiguracoesLembradas(estado, despachar);
  const { textos, tocados, desgasteAtivo } = estado;

  const campos = interpretarEntradas(textos);
  const resultado = calcular({ campos, desgasteAtivo });
  const tempoZero = tempoZeroEmUso(textos, campos, desgasteAtivo);

  // Primeiro custo total > 0 com dados da própria pessoa: um sinal por carregamento,
  // nunca com o exemplo ativo (FR-025; research §17).
  const enviar = deveEnviarSinal(resultado, estado);
  useEffect(() => {
    if (!enviar) return;
    enviarSinal();
    despachar({ tipo: "sinal-enviado" });
  }, [enviar]);
  const tempoZeroVisivel = tempoZero && (tocados.horas || tocados.minutos);
  const soma = mensagemSoma(campos);
  const somaVisivel = soma && (tocados.margem || tocados.taxas) ? soma : null;
  const taxasCentesimos = centesimos(campos.taxas);
  const resumoTaxas =
    taxasCentesimos === null
      ? null
      : `Taxas: ${percentualCurto(taxasCentesimos)}`;
  const adicionais = resultado.componentes.find((c) => c.id === "adicionais");
  const resumoAdicionais =
    adicionais?.estado === "considerado" && (adicionais.centavos ?? 0n) > 0n
      ? `Adicionais ${moeda(adicionais.centavos ?? 0n)}`
      : null;
  const erros = Object.fromEntries(
    CAMPOS.map((c) => [c, tocados[c] ? mensagemCampo(c, campos[c]) : null]),
  ) as Record<CampoId, string | null>;

  /**
   * "Nova impressão" (e "Sair do exemplo", mesmo efeito): limpa a peça e volta o foco a
   * "Material consumido"; com o exemplo ativo, repõe as configurações guardadas.
   */
  const novaImpressao = () => {
    if (estado.exemplo)
      despachar({ tipo: "sair-exemplo", configuracoes: lidas() });
    else despachar({ tipo: "nova-impressao" });
    anuncio.limpar();
    document.getElementById("consumo")?.focus();
  };

  const eventos = {
    onDigitar: (campo: CampoId, texto: string) => {
      despachar({ tipo: "digitar", campo, texto });
      if (mensagemDoTexto(campo, texto) === null) anuncio.esquecer(campo);
    },
    onSair: (campo: CampoId) => {
      despachar({ tipo: "tocar", campo });
      const mensagem =
        mensagemCampo(campo, campos[campo]) ??
        ((campo === "horas" || campo === "minutos") && tempoZero
          ? MENSAGEM_TEMPO_ZERO
          : null) ??
        (campo === "margem" || campo === "taxas" ? soma : null);
      if (mensagem) anuncio.anunciar(campo, mensagem);
    },
    onPausa: (campo: CampoId) => despachar({ tipo: "tocar", campo }),
  };

  // Uma coluna no celular (formulário, depois resultado); a partir de 1024 px, grade de
  // duas colunas (~ 3/5 e 2/5) com o resultado `sticky` (research §16, UX-001). A ordem
  // do DOM é a ordem visual e a de foco nas duas disposições (guia `css-layout`).
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
      <section
        id="calculadora"
        aria-labelledby="titulo-impressao"
        className="grid min-w-0 gap-4"
      >
        <h2 id="titulo-impressao" className="text-xl font-semibold">
          Sua impressão
        </h2>
        {estado.exemplo ? <AvisoExemplo onSair={novaImpressao} /> : null}
        <Acoes
          lembrar={estado.lembrar}
          armazenamentoDisponivel={estado.armazenamentoDisponivel}
          onNovaImpressao={novaImpressao}
          onExemplo={() => {
            anuncio.limpar();
            despachar({ tipo: "exemplo" });
          }}
          onLembrar={(ativo) => {
            if (!ativo) esquecer();
            despachar({ tipo: "lembrar", ativo });
          }}
          onRestaurarTudo={() => {
            esquecer();
            anuncio.limpar();
            despachar({ tipo: "restaurar-tudo" });
          }}
        />
        <SecaoMaterial textos={textos} erros={erros} {...eventos} />
        <SecaoImpressao
          textos={textos}
          erros={erros}
          tempoZero={tempoZeroVisivel}
          {...eventos}
        />
        <SecaoAvancados
          textos={textos}
          erros={erros}
          desgasteAtivo={desgasteAtivo}
          cargasExemplo={estado.cargasExemplo}
          onDesgaste={(ativo) => despachar({ tipo: "desgaste", ativo })}
          resumoAdicionais={resumoAdicionais}
          {...eventos}
        />
        <SecaoPrecificacao
          textos={textos}
          erros={erros}
          resumoTaxas={resumoTaxas}
          mensagemSoma={somaVisivel}
          {...eventos}
        />
      </section>
      <Painel
        resultado={resultado}
        entradas={{ campos, desgasteAtivo }}
        restauracao={estado.restauracao}
      />
      <div id="anuncio-erros" aria-live="polite" className="sr-only">
        {anuncio.texto}
      </div>
    </div>
  );
}
