import { aceitarCor } from "./cor";
import { formatarTelefone, lerEmail, lerTelefone } from "./contato";
import { lerData, lerValidade } from "./datas";
import { formatarDocumento, lerDocumento } from "./documento";
import { lerLogotipoDataUrl } from "./imagem";
import {
  dinheiroCanonico,
  dinheiroParaEntrada,
  lerDinheiro,
  lerDinheiroCanonico,
  lerPercentual,
  lerPercentualCanonico,
  lerQuantidade,
  lerQuantidadeCanonica,
  percentualCanonico,
  percentualParaEntrada,
  quantidadeCanonica,
  quantidadeParaEntrada,
} from "./numeros";
import { itemVazio, MAXIMO_ITENS } from "./orcamento";
import { LIMITES_TEXTO, lerTexto, type LimiteTexto } from "./texto";
import type {
  ErroCampo,
  EstadoFormulario,
  ItemBruto,
  Leitura,
  Logotipo,
  ParteBruta,
  TipoDesconto,
} from "./tipos";

// Arquivo do orçamento (contracts/arquivo.md; research §12, §23; FR-050 a FR-054;
// E26–E29). JSON canônico e determinístico; ao abrir, o estado é construído campo a
// campo a partir de uma lista conhecida de chaves, com as mesmas regras do formulário.

export const FORMATO_ARQUIVO = "orcapro.orcamento";
export const VERSAO_ARQUIVO = 1;
/** 4 MB (NFR-020), conferido antes de ler o arquivo e de novo antes de interpretar. */
export const TAMANHO_MAXIMO_ARQUIVO = 4 * 1024 * 1024;

export const MENSAGEM_ARQUIVO_INVALIDO =
  "Não foi possível abrir este arquivo. Ele não é um orçamento do OrçaPro ou está danificado.";
export const MENSAGEM_VERSAO_FUTURA =
  "Este arquivo foi salvo por uma versão mais nova do OrçaPro. Recarregue a página e tente de novo.";

// ---------------------------------------------------------------------------
// Estado → objeto canônico

/** Marca de valor inválido no modo tolerante (nunca aparece num texto válido). */
const INVALIDO = "\u0000";

type Valor =
  string | number | boolean | null | Valor[] | { [chave: string]: Valor };

/**
 * Converte o estado no objeto do arquivo. No modo estrito, campo preenchido com formato
 * inválido vira erro (FR-034). No tolerante (comparação de alterações), ele entra como
 * o texto bruto marcado, e o logotipo como impressão digital.
 */
export function objetoCanonico(
  estado: EstadoFormulario,
  tolerante: boolean,
  logotipo: (l: Logotipo) => string = (l) => l.dataUrl,
): { readonly objeto: Valor; readonly erros: ErroCampo[] } {
  const erros: ErroCampo[] = [];

  function ler<T>(
    campo: string,
    bruto: string,
    leitura: Leitura<T>,
    canonico: (v: T) => Valor,
    vazio: Valor = "",
  ): Valor {
    if (leitura.situacao === "valido") return canonico(leitura.valor);
    if (leitura.situacao === "vazio") return vazio;
    if (!tolerante) erros.push({ campo, tipo: leitura.erro });
    return `${INVALIDO}${bruto}`;
  }
  const texto = (campo: string, bruto: string, limite: LimiteTexto) =>
    ler(campo, bruto, lerTexto(bruto, limite), (v) => v);

  const parte = (
    grupo: string,
    p: ParteBruta & { readonly nomeFantasia?: string },
  ) => {
    const o: { [chave: string]: Valor } = {
      nome: texto(`${grupo}.nome`, p.nome, LIMITES_TEXTO.nome),
    };
    if (p.nomeFantasia !== undefined) {
      o.nomeFantasia = texto(
        `${grupo}.nomeFantasia`,
        p.nomeFantasia,
        LIMITES_TEXTO.nomeFantasia,
      );
    }
    o.documento = ler(
      `${grupo}.documento`,
      p.documento,
      lerDocumento(p.documento),
      formatarDocumento,
    );
    o.telefone = ler(
      `${grupo}.telefone`,
      p.telefone,
      lerTelefone(p.telefone),
      formatarTelefone,
    );
    o.email = ler(`${grupo}.email`, p.email, lerEmail(p.email), (v) => v);
    o.endereco = texto(`${grupo}.endereco`, p.endereco, LIMITES_TEXTO.endereco);
    return o;
  };

  const fornecedor = parte("fornecedor", estado.fornecedor);
  const cliente = parte("cliente", estado.cliente);

  const id = estado.identificacao;
  const emissao = lerData(id.emissao);
  const validade = lerValidade(id.validadeDias);
  if (!tolerante && emissao.situacao === "vazio") {
    erros.push({ campo: "identificacao.emissao", tipo: "obrigatorio" });
  }
  const identificacao = {
    numero: texto("identificacao.numero", id.numero, LIMITES_TEXTO.numero),
    titulo: texto("identificacao.titulo", id.titulo, LIMITES_TEXTO.titulo),
    emissao: ler("identificacao.emissao", id.emissao, emissao, (v) => v),
    validadeDias: ler(
      "identificacao.validadeDias",
      id.validadeDias,
      validade,
      (v) => v,
    ),
  };
  if (!tolerante && validade.situacao === "vazio") {
    erros.push({ campo: "identificacao.validadeDias", tipo: "obrigatorio" });
  }

  const preenchidos = estado.itens.filter((i) => !itemVazio(i));
  if (!tolerante && preenchidos.length > MAXIMO_ITENS) {
    erros.push({
      campo: "itens",
      tipo: "limite",
      detalhe: String(MAXIMO_ITENS),
    });
  }
  const itens = preenchidos.map((i) => {
    const p = `itens.${i.id}`;
    return {
      descricao: texto(`${p}.descricao`, i.descricao, LIMITES_TEXTO.descricao),
      unidade: texto(`${p}.unidade`, i.unidade, LIMITES_TEXTO.unidade),
      quantidade: ler(
        `${p}.quantidade`,
        i.quantidade,
        lerQuantidade(i.quantidade),
        quantidadeCanonica,
      ),
      valorUnitario: ler(
        `${p}.valorUnitario`,
        i.valorUnitario,
        lerDinheiro(i.valorUnitario),
        dinheiroCanonico,
      ),
    };
  });

  const a = estado.ajustes;
  const valorDesconto =
    a.descontoTipo === "percentual"
      ? ler(
          "ajustes.descontoPercentual",
          a.descontoPercentual,
          lerPercentual(a.descontoPercentual),
          percentualCanonico,
        )
      : a.descontoTipo === "fixo"
        ? ler(
            "ajustes.descontoFixo",
            a.descontoFixo,
            lerDinheiro(a.descontoFixo),
            dinheiroCanonico,
          )
        : "";
  const ajustes = {
    desconto: { tipo: a.descontoTipo, valor: valorDesconto },
    despesas: {
      descricao: texto(
        "ajustes.despesasDescricao",
        a.despesasDescricao,
        LIMITES_TEXTO.despesasDescricao,
      ),
      valor: ler(
        "ajustes.despesasValor",
        a.despesasValor,
        lerDinheiro(a.despesasValor),
        dinheiroCanonico,
        "0.00",
      ),
    },
  };

  const c = estado.condicoes;
  const condicoes = {
    pagamento: texto(
      "condicoes.pagamento",
      c.pagamento,
      LIMITES_TEXTO.condicao,
    ),
    prazo: texto("condicoes.prazo", c.prazo, LIMITES_TEXTO.condicao),
    garantia: texto("condicoes.garantia", c.garantia, LIMITES_TEXTO.condicao),
    observacoes: texto(
      "condicoes.observacoes",
      c.observacoes,
      LIMITES_TEXTO.observacoes,
    ),
  };

  const pers = estado.personalizacao;
  const personalizacao = {
    cor: ler("personalizacao.cor", pers.cor, aceitarCor(pers.cor), (v) => v),
    assinaturaFornecedor: pers.assinaturaFornecedor,
    aceiteCliente: pers.aceiteCliente,
    logotipo: pers.logotipo ? logotipo(pers.logotipo) : null,
  };

  return {
    objeto: {
      formato: FORMATO_ARQUIVO,
      versao: VERSAO_ARQUIVO,
      orcamento: {
        fornecedor,
        cliente,
        identificacao,
        itens,
        ajustes,
        condicoes,
        personalizacao,
      },
    },
    erros,
  };
}

/** JSON canônico do orçamento (rascunho permitido); campo inválido impede salvar. */
export function serializarOrcamento(
  estado: EstadoFormulario,
):
  | { readonly ok: true; readonly json: string }
  | { readonly ok: false; readonly erros: readonly ErroCampo[] } {
  const { objeto, erros } = objetoCanonico(estado, false);
  if (erros.length > 0) return { ok: false, erros };
  return { ok: true, json: `${JSON.stringify(objeto, null, 2)}\n` };
}

// ---------------------------------------------------------------------------
// Arquivo → estado

export type ErroArquivo =
  "grande" | "json" | "formato" | "versaoFutura" | "campo" | "logotipo";

export type ResultadoArquivo =
  | { readonly ok: true; readonly estado: EstadoFormulario }
  | {
      readonly ok: false;
      readonly erro: ErroArquivo;
      /** Mensagem única de FR-053 (ou a da versão futura, E26); sem eco do conteúdo. */
      readonly mensagem: string;
      /** Caminho do campo recusado, só para os testes. */
      readonly detalhe?: string;
    };

/** Recusa de um campo, com o caminho (nunca o valor). */
class CampoInvalido extends Error {
  constructor(readonly caminho: string) {
    super(caminho);
  }
}

type Objeto = Readonly<Record<string, unknown>>;

const ehObjeto = (v: unknown): v is Objeto =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Valor próprio (nunca herdado do protótipo) de uma chave conhecida. */
function proprio(o: Objeto, chave: string, caminho: string): unknown {
  if (!Object.hasOwn(o, chave)) throw new CampoInvalido(`${caminho}.${chave}`);
  return o[chave];
}

function objeto(o: Objeto, chave: string, caminho: string): Objeto {
  const v = proprio(o, chave, caminho);
  if (!ehObjeto(v)) throw new CampoInvalido(`${caminho}.${chave}`);
  return v;
}

function cadeia(o: Objeto, chave: string, caminho: string): string {
  const v = proprio(o, chave, caminho);
  if (typeof v !== "string") throw new CampoInvalido(`${caminho}.${chave}`);
  return v;
}

function booleano(o: Objeto, chave: string, caminho: string): boolean {
  const v = proprio(o, chave, caminho);
  if (typeof v !== "boolean") throw new CampoInvalido(`${caminho}.${chave}`);
  return v;
}

/** Texto canônico: vazio ou já limpo, dentro dos limites e com caracteres suportados. */
function texto(
  o: Objeto,
  chave: string,
  caminho: string,
  limite: LimiteTexto,
): string {
  const v = cadeia(o, chave, caminho);
  if (v === "") return v;
  const l = lerTexto(v, limite);
  if (l.situacao !== "valido" || l.valor !== v)
    throw new CampoInvalido(`${caminho}.${chave}`);
  return v;
}

/** Vazio ou um valor que a leitura do formulário aceita e reescreve igual. */
function canonico<T>(
  o: Objeto,
  chave: string,
  caminho: string,
  leitura: (t: string) => Leitura<T>,
  formatar: (v: T) => string,
): string {
  const v = cadeia(o, chave, caminho);
  if (v === "") return v;
  const l = leitura(v);
  if (l.situacao !== "valido" || formatar(l.valor) !== v) {
    throw new CampoInvalido(`${caminho}.${chave}`);
  }
  return v;
}

/** Número canônico ("3500.00", "2.5", "7.25") convertido para o texto do formulário. */
function numero(
  o: Objeto,
  chave: string,
  caminho: string,
  ler: (t: string) => bigint | null,
  paraEntrada: (v: bigint) => string,
  vazioPermitido = true,
): string {
  const v = cadeia(o, chave, caminho);
  if (v === "" && vazioPermitido) return "";
  const n = ler(v);
  if (n === null) throw new CampoInvalido(`${caminho}.${chave}`);
  return paraEntrada(n);
}

function lerParte(o: Objeto, grupo: string): ParteBruta {
  const p = objeto(o, grupo, "orcamento");
  const c = `orcamento.${grupo}`;
  return {
    nome: texto(p, "nome", c, LIMITES_TEXTO.nome),
    documento: canonico(p, "documento", c, lerDocumento, formatarDocumento),
    telefone: canonico(p, "telefone", c, lerTelefone, formatarTelefone),
    email: canonico(p, "email", c, lerEmail, (v) => v),
    endereco: texto(p, "endereco", c, LIMITES_TEXTO.endereco),
  };
}

const TIPOS_DESCONTO: readonly TipoDesconto[] = [
  "nenhum",
  "percentual",
  "fixo",
];

function lerOrcamento(o: Objeto, novoId: () => string): EstadoFormulario {
  const f = objeto(o, "fornecedor", "orcamento");
  const parteFornecedor = lerParte(o, "fornecedor");
  const fornecedor = {
    nome: parteFornecedor.nome,
    nomeFantasia: texto(
      f,
      "nomeFantasia",
      "orcamento.fornecedor",
      LIMITES_TEXTO.nomeFantasia,
    ),
    documento: parteFornecedor.documento,
    telefone: parteFornecedor.telefone,
    email: parteFornecedor.email,
    endereco: parteFornecedor.endereco,
  };
  const cliente = lerParte(o, "cliente");

  const id = objeto(o, "identificacao", "orcamento");
  const cId = "orcamento.identificacao";
  const emissao = cadeia(id, "emissao", cId);
  const data = lerData(emissao);
  if (data.situacao !== "valido" || data.valor !== emissao) {
    throw new CampoInvalido(`${cId}.emissao`);
  }
  const dias = proprio(id, "validadeDias", cId);
  if (
    typeof dias !== "number" ||
    !Number.isInteger(dias) ||
    dias < 1 ||
    dias > 365
  ) {
    throw new CampoInvalido(`${cId}.validadeDias`);
  }
  const identificacao = {
    numero: texto(id, "numero", cId, LIMITES_TEXTO.numero),
    titulo: texto(id, "titulo", cId, LIMITES_TEXTO.titulo),
    emissao,
    validadeDias: String(dias),
  };

  const lista = proprio(o, "itens", "orcamento");
  if (!Array.isArray(lista) || lista.length > MAXIMO_ITENS) {
    throw new CampoInvalido("orcamento.itens");
  }
  const itens: ItemBruto[] = [];
  lista.forEach((bruto: unknown, i) => {
    const c = `orcamento.itens.${i}`;
    if (!ehObjeto(bruto)) throw new CampoInvalido(c);
    const item: ItemBruto = {
      id: novoId(),
      descricao: texto(bruto, "descricao", c, LIMITES_TEXTO.descricao),
      unidade: texto(bruto, "unidade", c, LIMITES_TEXTO.unidade),
      quantidade: numero(
        bruto,
        "quantidade",
        c,
        lerQuantidadeCanonica,
        quantidadeParaEntrada,
      ),
      valorUnitario: numero(
        bruto,
        "valorUnitario",
        c,
        lerDinheiroCanonico,
        dinheiroParaEntrada,
      ),
    };
    if (!itemVazio(item)) itens.push(item);
  });

  const a = objeto(o, "ajustes", "orcamento");
  const desconto = objeto(a, "desconto", "orcamento.ajustes");
  const cDesc = "orcamento.ajustes.desconto";
  const tipo = cadeia(desconto, "tipo", cDesc) as TipoDesconto;
  if (!TIPOS_DESCONTO.includes(tipo)) throw new CampoInvalido(`${cDesc}.tipo`);
  let descontoPercentual = "";
  let descontoFixo = "";
  if (tipo === "percentual") {
    descontoPercentual = numero(
      desconto,
      "valor",
      cDesc,
      lerPercentualCanonico,
      percentualParaEntrada,
    );
  } else if (tipo === "fixo") {
    descontoFixo = numero(
      desconto,
      "valor",
      cDesc,
      lerDinheiroCanonico,
      dinheiroParaEntrada,
    );
  } else if (cadeia(desconto, "valor", cDesc) !== "") {
    throw new CampoInvalido(`${cDesc}.valor`);
  }
  const despesas = objeto(a, "despesas", "orcamento.ajustes");
  const cDesp = "orcamento.ajustes.despesas";
  const despesasValor = numero(
    despesas,
    "valor",
    cDesp,
    lerDinheiroCanonico,
    dinheiroParaEntrada,
    false,
  );
  const ajustes = {
    descontoTipo: tipo,
    descontoPercentual,
    descontoFixo,
    despesasDescricao: texto(
      despesas,
      "descricao",
      cDesp,
      LIMITES_TEXTO.despesasDescricao,
    ),
    // Despesas zeradas voltam como campo vazio, como no formulário novo.
    despesasValor: despesasValor === "0,00" ? "" : despesasValor,
  };

  const cond = objeto(o, "condicoes", "orcamento");
  const cCond = "orcamento.condicoes";
  const condicoes = {
    pagamento: texto(cond, "pagamento", cCond, LIMITES_TEXTO.condicao),
    prazo: texto(cond, "prazo", cCond, LIMITES_TEXTO.condicao),
    garantia: texto(cond, "garantia", cCond, LIMITES_TEXTO.condicao),
    observacoes: texto(cond, "observacoes", cCond, LIMITES_TEXTO.observacoes),
  };

  const pers = objeto(o, "personalizacao", "orcamento");
  const cPers = "orcamento.personalizacao";
  const cor = aceitarCor(cadeia(pers, "cor", cPers));
  if (cor.situacao !== "valido") throw new CampoInvalido(`${cPers}.cor`);
  const logotipoBruto = proprio(pers, "logotipo", cPers);
  if (logotipoBruto !== null && typeof logotipoBruto !== "string") {
    throw new CampoInvalido(`${cPers}.logotipo`);
  }
  const personalizacao = {
    logotipo: null as Logotipo | null,
    cor: cor.valor,
    assinaturaFornecedor: booleano(pers, "assinaturaFornecedor", cPers),
    aceiteCliente: booleano(pers, "aceiteCliente", cPers),
  };

  // O logotipo é verificado por último (ordem de contracts/arquivo.md, passo 6).
  if (typeof logotipoBruto === "string") {
    const logotipo = lerLogotipoDataUrl(logotipoBruto);
    if (!logotipo) throw new LogotipoInvalido();
    personalizacao.logotipo = logotipo;
  }

  return {
    fornecedor,
    cliente,
    identificacao,
    itens,
    ajustes,
    condicoes,
    personalizacao,
  };
}

class LogotipoInvalido extends Error {}

const recusa = (erro: ErroArquivo, detalhe?: string): ResultadoArquivo => ({
  ok: false,
  erro,
  mensagem:
    erro === "versaoFutura"
      ? MENSAGEM_VERSAO_FUTURA
      : MENSAGEM_ARQUIVO_INVALIDO,
  ...(detalhe === undefined ? {} : { detalhe }),
});

/**
 * Lê o texto de um arquivo do orçamento na ordem de verificação de contracts/arquivo.md
 * e recusa o arquivo inteiro na primeira falha. `novoId` gera os ids dos itens.
 */
export function lerArquivoOrcamento(
  texto: string,
  novoId: () => string,
): ResultadoArquivo {
  if (
    texto.length > TAMANHO_MAXIMO_ARQUIVO ||
    new TextEncoder().encode(texto).length > TAMANHO_MAXIMO_ARQUIVO
  ) {
    return recusa("grande");
  }
  let raiz: unknown;
  try {
    raiz = JSON.parse(texto);
  } catch {
    return recusa("json");
  }
  if (
    !ehObjeto(raiz) ||
    !Object.hasOwn(raiz, "formato") ||
    raiz.formato !== FORMATO_ARQUIVO
  ) {
    return recusa("formato");
  }
  const versao = Object.hasOwn(raiz, "versao") ? raiz.versao : undefined;
  if (typeof versao !== "number" || !Number.isInteger(versao) || versao < 1) {
    return recusa("formato");
  }
  if (versao > VERSAO_ARQUIVO) return recusa("versaoFutura");

  try {
    if (!Object.hasOwn(raiz, "orcamento") || !ehObjeto(raiz.orcamento)) {
      throw new CampoInvalido("orcamento");
    }
    return { ok: true, estado: lerOrcamento(raiz.orcamento, novoId) };
  } catch (e) {
    if (e instanceof CampoInvalido) return recusa("campo", e.caminho);
    if (e instanceof LogotipoInvalido) return recusa("logotipo");
    throw e;
  }
}
