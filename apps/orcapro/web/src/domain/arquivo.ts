import { aceitarCor } from "./cor";
import { formatarTelefone, lerEmail, lerTelefone } from "./contato";
import { lerData, lerValidade } from "./datas";
import { formatarDocumento, lerDocumento } from "./documento";
import {
  dinheiroCanonico,
  lerDinheiro,
  lerPercentual,
  lerQuantidade,
  percentualCanonico,
  quantidadeCanonica,
} from "./numeros";
import { itemVazio, MAXIMO_ITENS } from "./orcamento";
import { LIMITES_TEXTO, lerTexto, type LimiteTexto } from "./texto";
import type {
  ErroCampo,
  EstadoFormulario,
  Leitura,
  Logotipo,
  ParteBruta,
} from "./tipos";

// Arquivo do orçamento (contracts/arquivo.md; research §12, §23; FR-050 a FR-054):
// formato, limites e serialização. JSON canônico e determinístico. A leitura de um
// arquivo aberto fica em abrir-arquivo.ts, fora do JS inicial (research §22).

export const FORMATO_ARQUIVO = "orcapro.orcamento";
export const VERSAO_ARQUIVO = 1;
/** 4 MB (NFR-020), conferido antes de ler o arquivo e de novo antes de interpretar. */
export const TAMANHO_MAXIMO_ARQUIVO = 4 * 1024 * 1024;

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
