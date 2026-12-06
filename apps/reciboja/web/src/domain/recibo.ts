import { dataPorExtenso, interpretarData } from "./data";
import { interpretarDocumento } from "./documento";
import { valorPorExtenso } from "./extenso";
import { interpretarTexto } from "./texto";
import {
  FORMAS_PAGAMENTO,
  UFS,
  type Campo,
  type Centavos,
  type DocumentoPessoa,
  type ErroCampo,
  type EstadoFormulario,
  type FormaPagamento,
  type ItemDocumento,
  type NomeCampo,
  type ParteDocumento,
  type Recibo,
  type ReciboDocumento,
  type TrechoDeclaracao,
  type UF,
} from "./tipos";
import { formatarValor, interpretarValor } from "./valor";

// Validação e montagem do recibo (contracts/dominio.md, contracts/documento.md).
// `montarRecibo` é o único modelo usado pela prévia, pela impressão e pelo PDF.

/** Limites de research §8 (data-model.md, `EstadoFormulario`). */
export const LIMITES = {
  nome: 120,
  documento: 18,
  formaOutros: 40,
  descricao: 300,
  descricaoLinhas: 6,
  cidade: 60,
  numero: 20,
} as const;

/** Estado inicial (FR-064, FR-068): textos vazios, `data` = hoje, sem logotipo. */
export function estadoInicial(hoje: string): EstadoFormulario {
  return {
    emitenteNome: "",
    emitenteDocumento: "",
    pagadorNome: "",
    pagadorDocumento: "",
    valor: "",
    formaPagamento: "",
    formaOutros: "",
    descricao: "",
    data: hoje,
    cidade: "",
    uf: "",
    numero: "",
    logotipo: null,
    tocados: new Set(),
    tentouGerar: false,
  };
}

/** Campos que são dados do recibo (data-model.md, `EstadoFormulario`). */
const CAMPOS_DE_DADOS = [
  "emitenteNome",
  "emitenteDocumento",
  "pagadorNome",
  "pagadorDocumento",
  "valor",
  "formaPagamento",
  "formaOutros",
  "descricao",
  "data",
  "cidade",
  "uf",
  "numero",
  "logotipo",
] as const satisfies readonly (keyof EstadoFormulario)[];

/**
 * O formulário está no estado inicial (FR-068)? Compara só os dados: textos, data e
 * logotipo. Erros à mostra (`tocados`, `tentouGerar`) não são dados.
 */
export function noEstadoInicial(
  formulario: EstadoFormulario,
  hoje: string,
): boolean {
  const inicial = estadoInicial(hoje);
  return CAMPOS_DE_DADOS.every((campo) => formulario[campo] === inicial[campo]);
}

function escolha<T extends string>(
  texto: string,
  opcoes: readonly T[],
): Campo<T> {
  if (texto === "") return { situacao: "vazio" };
  return (opcoes as readonly string[]).includes(texto)
    ? { situacao: "valido", valor: texto as T }
    : { situacao: "vazio" }; // valor fora da lista: tratado como não escolhido
}

const CODIGOS_FORMA = FORMAS_PAGAMENTO.map((f) => f.codigo);
const SIGLAS_UF = UFS.map((u) => u.sigla);

/** Interpretação de cada campo, sem decidir o que é obrigatório. */
export interface CamposInterpretados {
  readonly emitenteNome: Campo<string>;
  readonly emitenteDocumento: Campo<DocumentoPessoa>;
  readonly pagadorNome: Campo<string>;
  readonly pagadorDocumento: Campo<DocumentoPessoa>;
  readonly valor: Campo<Centavos>;
  readonly formaPagamento: Campo<FormaPagamento>;
  readonly formaOutros: Campo<string>;
  readonly descricao: Campo<string>;
  readonly data: Campo<string>;
  readonly cidade: Campo<string>;
  readonly uf: Campo<UF>;
  readonly numero: Campo<string>;
}

export function interpretarCampos(
  estado: EstadoFormulario,
  hoje: string,
): CamposInterpretados {
  return {
    emitenteNome: interpretarTexto(estado.emitenteNome, LIMITES.nome),
    emitenteDocumento: interpretarDocumento(estado.emitenteDocumento),
    pagadorNome: interpretarTexto(estado.pagadorNome, LIMITES.nome),
    pagadorDocumento: interpretarDocumento(estado.pagadorDocumento),
    valor: interpretarValor(estado.valor),
    formaPagamento: escolha(estado.formaPagamento, CODIGOS_FORMA),
    formaOutros: interpretarTexto(estado.formaOutros, LIMITES.formaOutros),
    descricao: interpretarTexto(estado.descricao, LIMITES.descricao, {
      multilinha: true,
      maxLinhas: LIMITES.descricaoLinhas,
    }),
    data: interpretarData(estado.data, hoje),
    cidade: interpretarTexto(estado.cidade, LIMITES.cidade),
    uf: escolha(estado.uf, SIGLAS_UF),
    numero: interpretarTexto(estado.numero, LIMITES.numero),
  };
}

const OBRIGATORIOS: readonly NomeCampo[] = [
  "emitenteNome",
  "pagadorNome",
  "valor",
  "formaPagamento",
  "descricao",
  "data",
  "cidade",
  "uf",
];

/** Erro de cada campo, na ordem da página; vazio quando tudo está válido. */
export function errosDoFormulario(
  estado: EstadoFormulario,
  hoje: string,
): Partial<Record<NomeCampo, ErroCampo>> {
  const campos = interpretarCampos(estado, hoje);
  const obrigatorios = new Set<NomeCampo>(OBRIGATORIOS);
  const outros =
    campos.formaPagamento.situacao === "valido" &&
    campos.formaPagamento.valor === "outros";
  if (outros) obrigatorios.add("formaOutros");

  const erros: Partial<Record<NomeCampo, ErroCampo>> = {};
  for (const nome of Object.keys(campos) as NomeCampo[]) {
    if (nome === "formaOutros" && !outros) continue;
    const campo = campos[nome];
    if (campo.situacao === "invalido") {
      erros[nome] =
        campo.detalhe === undefined
          ? { erro: campo.erro }
          : { erro: campo.erro, detalhe: campo.detalhe };
    } else if (campo.situacao === "vazio" && obrigatorios.has(nome)) {
      erros[nome] = { erro: "obrigatorio" };
    }
  }
  return erros;
}

function valido<T>(campo: Campo<T>): T | undefined {
  return campo.situacao === "valido" ? campo.valor : undefined;
}

function rotuloForma(
  codigo: FormaPagamento,
  outros: string | undefined,
): string {
  if (codigo === "outros") return outros ?? "";
  return FORMAS_PAGAMENTO.find((f) => f.codigo === codigo)?.rotulo ?? "";
}

export function validarRecibo(
  estado: EstadoFormulario,
  hoje: string,
):
  | { readonly recibo: Recibo }
  | { readonly erros: Partial<Record<NomeCampo, ErroCampo>> } {
  const erros = errosDoFormulario(estado, hoje);
  if (Object.keys(erros).length > 0) return { erros };

  const c = interpretarCampos(estado, hoje);
  // Sem erros, todos os obrigatórios são válidos.
  const forma = valido(c.formaPagamento) as FormaPagamento;
  const emitenteDocumento = valido(c.emitenteDocumento);
  const pagadorDocumento = valido(c.pagadorDocumento);
  const numero = valido(c.numero);
  return {
    recibo: {
      emitente: {
        nome: valido(c.emitenteNome) ?? "",
        ...(emitenteDocumento && { documento: emitenteDocumento }),
      },
      pagador: {
        nome: valido(c.pagadorNome) ?? "",
        ...(pagadorDocumento && { documento: pagadorDocumento }),
      },
      valor: valido(c.valor) as Centavos,
      forma: {
        codigo: forma,
        rotulo: rotuloForma(forma, valido(c.formaOutros)),
      },
      descricao: valido(c.descricao) ?? "",
      data: valido(c.data) ?? "",
      local: { cidade: valido(c.cidade) ?? "", uf: valido(c.uf) as UF },
      ...(numero !== undefined && { numero }),
      ...(estado.logotipo && { logotipo: estado.logotipo }),
    },
  };
}

/** Dados de exemplo da prévia (contracts/documento.md, "Dados de exemplo"). */
export const EXEMPLOS = {
  emitente: "Estúdio Horizonte",
  pagador: "Mariana Costa",
  valor: 85_000n as Centavos,
  descricao: "Criação de identidade visual para lançamento de marca.",
  forma: "Pix",
  cidade: "Curitiba",
  uf: "PR",
} as const;

function parte(
  nome: string,
  documento: DocumentoPessoa | undefined,
): ParteDocumento {
  if (!documento) return { nome };
  const prefixo = documento.tipo === "cpf" ? "CPF" : "CNPJ";
  return { nome, documento: `${prefixo} ${documento.formatado}` };
}

export function montarRecibo(
  estado: EstadoFormulario,
  hoje: string,
): ReciboDocumento {
  const c = interpretarCampos(estado, hoje);

  const emitente = valido(c.emitenteNome);
  const pagador = valido(c.pagadorNome);
  const valor = valido(c.valor);
  const descricao = valido(c.descricao);
  const codigoForma = valido(c.formaPagamento);
  const outros = valido(c.formaOutros);
  const forma =
    codigoForma && (codigoForma !== "outros" || outros)
      ? rotuloForma(codigoForma, outros)
      : undefined;
  const cidade = valido(c.cidade);
  const uf = valido(c.uf);
  const data = valido(c.data);
  const numero = valido(c.numero);

  const campos: Record<ItemDocumento, "preenchido" | "exemplo"> = {
    emitente: emitente ? "preenchido" : "exemplo",
    pagador: pagador ? "preenchido" : "exemplo",
    valor: valor ? "preenchido" : "exemplo",
    descricao: descricao ? "preenchido" : "exemplo",
    forma: forma ? "preenchido" : "exemplo",
    local: cidade && uf ? "preenchido" : "exemplo",
    data: data ? "preenchido" : "exemplo",
  };

  const nomeEmitente = emitente ?? EXEMPLOS.emitente;
  const nomePagador = pagador ?? EXEMPLOS.pagador;
  const centavos = valor ?? EXEMPLOS.valor;
  const textoDescricao = descricao ?? EXEMPLOS.descricao;
  const local =
    cidade && uf ? `${cidade}, ${uf}` : `${EXEMPLOS.cidade}, ${EXEMPLOS.uf}`;
  const formatado = formatarValor(centavos);
  // Na declaração, a descrição fica numa linha e sem ponto final duplicado.
  const descricaoNaFrase = textoDescricao
    .replace(/\s*\n\s*/g, " ")
    .replace(/\.+$/, "");
  const declaracaoTrechos: TrechoDeclaracao[] = [
    { texto: "Recebi de " },
    { texto: nomePagador, item: "pagador" },
    { texto: " a importância de " },
    { texto: formatado, item: "valor" },
    { texto: " (" },
    { texto: valorPorExtenso(centavos, "minuscula"), item: "valor" },
    { texto: "), referente a " },
    { texto: descricaoNaFrase, item: "descricao" },
    { texto: "." },
  ];

  return {
    exemplo: Object.values(campos).includes("exemplo"),
    cabecalho: {
      emitente: nomeEmitente.toLocaleUpperCase("pt-BR"),
      ...(numero !== undefined && { numero: `Nº ${numero}` }),
      ...(estado.logotipo && { logotipo: estado.logotipo }),
    },
    titulo: "Recibo de pagamento",
    localData: `${local} · ${dataPorExtenso(data ?? hoje)}`,
    valor: { formatado, extenso: valorPorExtenso(centavos) },
    partes: {
      recebidoDe: parte(nomePagador, valido(c.pagadorDocumento)),
      emitente: parte(nomeEmitente, valido(c.emitenteDocumento)),
    },
    declaracao: declaracaoTrechos.map((t) => t.texto).join(""),
    declaracaoTrechos,
    referente: textoDescricao,
    forma: `Forma de pagamento: ${forma ?? EXEMPLOS.forma}`,
    assinatura: { nome: nomeEmitente },
    campos,
  };
}

/** `recibo-AAAA-MM-DD.pdf`, com a data do recibo e nenhum dado pessoal (FR-057). */
export function nomeDoArquivo(data: string): string {
  return `recibo-${data}.pdf`;
}
