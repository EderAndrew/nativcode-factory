import { aceitarCor, COR_PADRAO } from "./cor";
import { lerEmail, lerTelefone, formatarTelefone } from "./contato";
import { resumir, totalItem } from "./contas";
import { lerData, lerValidade, vencimento } from "./datas";
import { formatarDocumento, lerDocumento } from "./documento";
import { ORCAMENTO_EXEMPLO } from "./exemplo";
import { lerDinheiro, lerPercentual, lerQuantidade } from "./numeros";
import { LIMITES_TEXTO, lerTexto, type LimiteTexto } from "./texto";
import type {
  DescontoValores,
  ErroCampo,
  EstadoFormulario,
  ItemBruto,
  ItemDocumento,
  Leitura,
  OrcamentoDocumento,
  ParteBruta,
  ParteDocumento,
} from "./tipos";

// Montagem do orçamento (data-model.md OrcamentoDocumento; contracts/dominio.md; E1, E2,
// E12, E14). Uma única interpretação do estado bruto serve à prévia (tolerante: o que
// é inválido some) e às saídas (estrita: qualquer erro impede gerar).

/** research §21 (E9). */
export const MAXIMO_ITENS = 100;
export const VALIDADE_PADRAO = "15";
export const UNIDADE_PADRAO = "un";
export const QUANTIDADE_PADRAO = "1";

export function novoItem(id: string): ItemBruto {
  return {
    id,
    descricao: "",
    unidade: UNIDADE_PADRAO,
    quantidade: QUANTIDADE_PADRAO,
    valorUnitario: "",
  };
}

/** Estado inicial de data-model.md; `emissao` é o "hoje" local definido depois da hidratação. */
export function estadoInicial(
  emissao: string,
  novoId: () => string,
): EstadoFormulario {
  const parte = {
    nome: "",
    documento: "",
    telefone: "",
    email: "",
    endereco: "",
  };
  return {
    fornecedor: { ...parte, nomeFantasia: "" },
    cliente: parte,
    identificacao: {
      numero: "",
      titulo: "",
      emissao,
      validadeDias: VALIDADE_PADRAO,
    },
    itens: [novoItem(novoId())],
    ajustes: {
      descontoTipo: "nenhum",
      descontoPercentual: "",
      descontoFixo: "",
      despesasDescricao: "",
      despesasValor: "",
    },
    condicoes: { pagamento: "", prazo: "", garantia: "", observacoes: "" },
    personalizacao: {
      logotipo: null,
      cor: COR_PADRAO,
      assinaturaFornecedor: false,
      aceiteCliente: false,
    },
  };
}

const vazio = (t: string) => t.trim() === "";

/** Item com descrição, quantidade e valor em branco (unidade e quantidade padrão contam como branco). */
export function itemVazio(item: ItemBruto): boolean {
  const unidade = item.unidade.trim();
  const quantidade = item.quantidade.trim();
  return (
    vazio(item.descricao) &&
    vazio(item.valorUnitario) &&
    (unidade === "" || unidade === UNIDADE_PADRAO) &&
    (quantidade === "" || quantidade === QUANTIDADE_PADRAO)
  );
}

/** Nenhuma alteração desde o estado inicial de `hoje`: a prévia mostra o exemplo. */
export function formularioInicial(
  estado: EstadoFormulario,
  hoje: string,
): boolean {
  const {
    fornecedor,
    cliente,
    identificacao,
    ajustes,
    condicoes,
    personalizacao,
  } = estado;
  const textos = [
    ...Object.values(fornecedor),
    ...Object.values(cliente),
    identificacao.numero,
    identificacao.titulo,
    ajustes.descontoPercentual,
    ajustes.descontoFixo,
    ajustes.despesasDescricao,
    ajustes.despesasValor,
    ...Object.values(condicoes),
  ];
  return (
    textos.every(vazio) &&
    identificacao.emissao === hoje &&
    identificacao.validadeDias.trim() === VALIDADE_PADRAO &&
    ajustes.descontoTipo === "nenhum" &&
    personalizacao.logotipo === null &&
    personalizacao.cor === COR_PADRAO &&
    !personalizacao.assinaturaFornecedor &&
    !personalizacao.aceiteCliente &&
    estado.itens.length === 1 &&
    estado.itens.every(itemVazio)
  );
}

// ---------------------------------------------------------------------------
// Interpretação

/** Junta os erros e devolve o valor válido (ou `null`) de cada leitura. */
class Coletor {
  readonly erros: ErroCampo[] = [];

  /** Valor válido; `null` se vazio ou inválido (o erro fica registrado). */
  valor<T>(campo: string, leitura: Leitura<T>, obrigatorio = false): T | null {
    if (leitura.situacao === "valido") return leitura.valor;
    if (leitura.situacao === "invalido") {
      this.erros.push(
        leitura.detalhe === undefined
          ? { campo, tipo: leitura.erro }
          : { campo, tipo: leitura.erro, detalhe: leitura.detalhe },
      );
    } else if (obrigatorio) {
      this.erros.push({ campo, tipo: "obrigatorio" });
    }
    return null;
  }

  texto(
    campo: string,
    bruto: string,
    limite: LimiteTexto,
    obrigatorio = false,
  ): string {
    return this.valor(campo, lerTexto(bruto, limite), obrigatorio) ?? "";
  }
}

function parte(
  c: Coletor,
  grupo: string,
  bruto: ParteBruta & { readonly nomeFantasia?: string },
): ParteDocumento {
  const nome = c.texto(`${grupo}.nome`, bruto.nome, LIMITES_TEXTO.nome, true);
  const nomeFantasia =
    bruto.nomeFantasia === undefined
      ? ""
      : c.texto(
          `${grupo}.nomeFantasia`,
          bruto.nomeFantasia,
          LIMITES_TEXTO.nomeFantasia,
        );
  const documento = c.valor(
    `${grupo}.documento`,
    lerDocumento(bruto.documento),
  );
  const telefone = c.valor(`${grupo}.telefone`, lerTelefone(bruto.telefone));
  const email = c.valor(`${grupo}.email`, lerEmail(bruto.email)) ?? "";
  const endereco = c.texto(
    `${grupo}.endereco`,
    bruto.endereco,
    LIMITES_TEXTO.endereco,
  );
  return {
    nome,
    nomeFantasia,
    documento: documento
      ? `${documento.tipo.toUpperCase()} ${formatarDocumento(documento)}`
      : "",
    telefone: telefone ? formatarTelefone(telefone) : "",
    email,
    endereco,
  };
}

interface Interpretacao {
  /** Documento com o que é válido; o inválido fica vazio ou de fora. */
  readonly documento: OrcamentoDocumento;
  readonly erros: readonly ErroCampo[];
}

function interpretar(estado: EstadoFormulario): Interpretacao {
  const c = new Coletor();
  const fornecedor = parte(c, "fornecedor", estado.fornecedor);
  const cliente = parte(c, "cliente", estado.cliente);

  const id = estado.identificacao;
  const numero = c.texto(
    "identificacao.numero",
    id.numero,
    LIMITES_TEXTO.numero,
  );
  const titulo = c.texto(
    "identificacao.titulo",
    id.titulo,
    LIMITES_TEXTO.titulo,
  );
  const emissao = c.valor("identificacao.emissao", lerData(id.emissao), true);
  const validade = c.valor(
    "identificacao.validadeDias",
    lerValidade(id.validadeDias),
    true,
  );

  // Itens: os vazios são ignorados (E2); um item só entra com os três campos válidos.
  const preenchidos = estado.itens.filter((i) => !itemVazio(i));
  const itens: ItemDocumento[] = [];
  let itensValidos = preenchidos.length > 0;
  if (preenchidos.length === 0)
    c.erros.push({ campo: "itens", tipo: "semItens" });
  if (preenchidos.length > MAXIMO_ITENS) {
    c.erros.push({
      campo: "itens",
      tipo: "limite",
      detalhe: String(MAXIMO_ITENS),
    });
    itensValidos = false;
  }
  for (const item of preenchidos) {
    const p = `itens.${item.id}`;
    const antes = c.erros.length;
    const descricao = c.texto(
      `${p}.descricao`,
      item.descricao,
      LIMITES_TEXTO.descricao,
      true,
    );
    const unidade = c.texto(
      `${p}.unidade`,
      item.unidade,
      LIMITES_TEXTO.unidade,
    );
    const quantidade = c.valor(
      `${p}.quantidade`,
      lerQuantidade(item.quantidade),
      true,
    );
    const valorUnitario = c.valor(
      `${p}.valorUnitario`,
      lerDinheiro(item.valorUnitario),
      true,
    );
    if (c.erros.length > antes) itensValidos = false;
    if (descricao !== "" && quantidade !== null && valorUnitario !== null) {
      itens.push({
        descricao,
        unidade,
        quantidade,
        valorUnitario,
        total: totalItem(quantidade, valorUnitario),
      });
    }
  }

  // Ajustes: só o tipo de desconto escolhido conta (E12); vazio = sem desconto.
  const a = estado.ajustes;
  const errosAntesDosAjustes = c.erros.length;
  let desconto: DescontoValores = { tipo: "nenhum" };
  if (a.descontoTipo === "percentual") {
    const percentual = c.valor(
      "ajustes.descontoPercentual",
      lerPercentual(a.descontoPercentual),
    );
    if (percentual !== null) desconto = { tipo: "percentual", percentual };
  } else if (a.descontoTipo === "fixo") {
    const valor = c.valor("ajustes.descontoFixo", lerDinheiro(a.descontoFixo));
    if (valor !== null) desconto = { tipo: "fixo", valor };
  }
  const despesasDescricao = c.texto(
    "ajustes.despesasDescricao",
    a.despesasDescricao,
    LIMITES_TEXTO.despesasDescricao,
  );
  const despesas =
    c.valor("ajustes.despesasValor", lerDinheiro(a.despesasValor)) ?? 0n;
  const ajustesValidos = c.erros.length === errosAntesDosAjustes;

  const { resumo, erro } = resumir(itens, { desconto, despesas });
  if (itensValidos && ajustesValidos && erro === "descontoMaiorQueSubtotal") {
    c.erros.push({
      campo: "ajustes.descontoFixo",
      tipo: "descontoMaiorQueSubtotal",
      detalhe: String(resumo.subtotal),
    });
  } else if (itensValidos && ajustesValidos && erro === "totalAcimaDoLimite") {
    c.erros.push({ campo: "resumo.total", tipo: "totalAcimaDoLimite" });
  }

  const cond = estado.condicoes;
  const condicoes = {
    pagamento: c.texto(
      "condicoes.pagamento",
      cond.pagamento,
      LIMITES_TEXTO.condicao,
    ),
    prazo: c.texto("condicoes.prazo", cond.prazo, LIMITES_TEXTO.condicao),
    garantia: c.texto(
      "condicoes.garantia",
      cond.garantia,
      LIMITES_TEXTO.condicao,
    ),
    observacoes: c.texto(
      "condicoes.observacoes",
      cond.observacoes,
      LIMITES_TEXTO.observacoes,
    ),
  };

  const pers = estado.personalizacao;
  const cor = c.valor("personalizacao.cor", aceitarCor(pers.cor)) ?? COR_PADRAO;

  const documento: OrcamentoDocumento = {
    fornecedor,
    cliente: { ...cliente, nomeFantasia: "" },
    identificacao: {
      numero,
      titulo,
      emissao: emissao ?? "",
      validadeDias: validade ?? 0,
      vencimento:
        emissao !== null && validade !== null
          ? vencimento(emissao, validade)
          : "",
    },
    itens,
    resumo,
    despesasDescricao:
      resumo.despesas > 0n ? despesasDescricao || "Despesas adicionais" : "",
    condicoes,
    logotipo: pers.logotipo,
    cor,
    assinaturaFornecedor: pers.assinaturaFornecedor,
    aceiteCliente: pers.aceiteCliente,
    exemplo: false,
  };
  return { documento, erros: c.erros };
}

/** Documento para PDF, impressão e salvamento; qualquer erro impede montar. */
export function montarOrcamento(
  estado: EstadoFormulario,
):
  | { readonly documento: OrcamentoDocumento }
  | { readonly erros: readonly ErroCampo[] } {
  const { documento, erros } = interpretar(estado);
  return erros.length > 0 ? { erros } : { documento };
}

/**
 * Documento da prévia: o exemplo marcado enquanto nada foi alterado; depois, só os
 * dados reais válidos (nunca misturados ao exemplo).
 */
export function documentoDaPrevia(
  estado: EstadoFormulario,
  hoje: string,
): OrcamentoDocumento {
  if (formularioInicial(estado, hoje)) {
    const { documento } = interpretar({
      ...ORCAMENTO_EXEMPLO,
      identificacao: { ...ORCAMENTO_EXEMPLO.identificacao, emissao: hoje },
    });
    return { ...documento, exemplo: true };
  }
  return interpretar(estado).documento;
}

/**
 * `orcamento-<número>.<extensão>` com o número reduzido a `[A-Za-z0-9_-]` (até 40
 * caracteres), ou `orcamento-<emissão>` sem número, ou `orcamento` sem os dois.
 */
export function nomeArquivo(
  identificacao: { readonly numero: string; readonly emissao: string },
  extensao: "pdf" | "json",
): string {
  const numero = identificacao.numero
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
  const emissao = lerData(identificacao.emissao);
  const sufixo = numero || (emissao.situacao === "valido" ? emissao.valor : "");
  return sufixo ? `orcamento-${sufixo}.${extensao}` : `orcamento.${extensao}`;
}
