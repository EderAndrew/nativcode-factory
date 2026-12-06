// Tipos do domínio do ReciboJá (data-model.md). Tudo vive só na memória da página.

/** Valor em centavos, de 1 a 99.999.999.999 (data-model.md, "Valor"). */
export type Centavos = bigint;

/** Tipos de erro por campo; mensagens em contracts/ui.md, "Erros e mensagens". */
export type TipoErro =
  | "obrigatorio"
  | "muito-longo"
  | "caractere-nao-suportado"
  | "valor-formato"
  | "valor-zero"
  | "valor-casas"
  | "valor-ambiguo"
  | "valor-limite"
  | "documento-tamanho"
  | "documento-digitos"
  | "data-invalida"
  | "data-futura"
  | "data-antiga"
  | "linhas-demais";

/**
 * Erro de um campo. `detalhe` completa a mensagem: o limite (`muito-longo`,
 * `linhas-demais`), o caractere (`caractere-nao-suportado`) ou o tipo de documento
 * (`documento-digitos`).
 */
export interface ErroCampo {
  readonly erro: TipoErro;
  readonly detalhe?: string;
}

/** Resultado da interpretação de um campo (data-model.md, `Campo<T>`). */
export type Campo<T> =
  | { readonly situacao: "vazio" }
  | { readonly situacao: "valido"; readonly valor: T }
  | ({ readonly situacao: "invalido" } & ErroCampo);

export interface DocumentoPessoa {
  readonly tipo: "cpf" | "cnpj";
  /** 11 dígitos (CPF) ou 12 alfanuméricos maiúsculos + 2 dígitos (CNPJ). */
  readonly normalizado: string;
  /** `000.000.000-00` ou `AA.AAA.AAA/AAAA-00`. */
  readonly formatado: string;
}

export const FORMAS_PAGAMENTO = [
  { codigo: "pix", rotulo: "Pix" },
  { codigo: "dinheiro", rotulo: "Dinheiro" },
  { codigo: "cartao-credito", rotulo: "Cartão de crédito" },
  { codigo: "cartao-debito", rotulo: "Cartão de débito" },
  { codigo: "transferencia", rotulo: "Transferência bancária" },
  { codigo: "boleto", rotulo: "Boleto bancário" },
  { codigo: "cheque", rotulo: "Cheque" },
  { codigo: "outros", rotulo: "Outros" },
] as const;

export type FormaPagamento = (typeof FORMAS_PAGAMENTO)[number]["codigo"];

export const UFS = [
  { sigla: "AC", nome: "Acre" },
  { sigla: "AL", nome: "Alagoas" },
  { sigla: "AP", nome: "Amapá" },
  { sigla: "AM", nome: "Amazonas" },
  { sigla: "BA", nome: "Bahia" },
  { sigla: "CE", nome: "Ceará" },
  { sigla: "DF", nome: "Distrito Federal" },
  { sigla: "ES", nome: "Espírito Santo" },
  { sigla: "GO", nome: "Goiás" },
  { sigla: "MA", nome: "Maranhão" },
  { sigla: "MT", nome: "Mato Grosso" },
  { sigla: "MS", nome: "Mato Grosso do Sul" },
  { sigla: "MG", nome: "Minas Gerais" },
  { sigla: "PA", nome: "Pará" },
  { sigla: "PB", nome: "Paraíba" },
  { sigla: "PR", nome: "Paraná" },
  { sigla: "PE", nome: "Pernambuco" },
  { sigla: "PI", nome: "Piauí" },
  { sigla: "RJ", nome: "Rio de Janeiro" },
  { sigla: "RN", nome: "Rio Grande do Norte" },
  { sigla: "RS", nome: "Rio Grande do Sul" },
  { sigla: "RO", nome: "Rondônia" },
  { sigla: "RR", nome: "Roraima" },
  { sigla: "SC", nome: "Santa Catarina" },
  { sigla: "SP", nome: "São Paulo" },
  { sigla: "SE", nome: "Sergipe" },
  { sigla: "TO", nome: "Tocantins" },
] as const;

export type UF = (typeof UFS)[number]["sigla"];

/** Logotipo já reencodado (research §4; data-model.md, "Logotipo"). */
export interface Logotipo {
  /** PNG reencodado, lado maior ≤ 1000 px. */
  readonly dataUrl: string;
  /** px do PNG. */
  readonly largura: number;
  /** px do PNG. */
  readonly altura: number;
  /** Nome do arquivo original, só para exibição no controle. */
  readonly nome: string;
}

/** Motivo da recusa de um logotipo (data-model.md; mensagens em contracts/ui.md). */
export type ErroLogotipo = "formato" | "tamanho" | "dimensoes" | "corrompido";

/** Formato e dimensões lidos da assinatura e do cabeçalho do arquivo (research §4). */
export interface ImagemIdentificada {
  readonly formato: "png" | "jpeg" | "webp";
  readonly largura: number;
  readonly altura: number;
}

/** Campos de texto do formulário (os que têm erro próprio). */
export type NomeCampo =
  | "emitenteNome"
  | "emitenteDocumento"
  | "pagadorNome"
  | "pagadorDocumento"
  | "valor"
  | "formaPagamento"
  | "formaOutros"
  | "descricao"
  | "data"
  | "cidade"
  | "uf"
  | "numero";

/** Texto bruto de cada campo, como digitado (data-model.md, `EstadoFormulario`). */
export interface EstadoFormulario {
  readonly emitenteNome: string;
  readonly emitenteDocumento: string;
  readonly pagadorNome: string;
  readonly pagadorDocumento: string;
  readonly valor: string;
  readonly formaPagamento: FormaPagamento | "";
  readonly formaOutros: string;
  readonly descricao: string;
  /** `AAAA-MM-DD`. */
  readonly data: string;
  readonly cidade: string;
  readonly uf: UF | "";
  readonly numero: string;
  readonly logotipo: Logotipo | null;
  /** Campos que o usuário editou e deixou (FR-083). */
  readonly tocados: ReadonlySet<NomeCampo>;
  /** `true` depois de pedir PDF ou impressão: mostra todos os erros. */
  readonly tentouGerar: boolean;
}

export interface Parte {
  readonly nome: string;
  readonly documento?: DocumentoPessoa;
}

/** Existe quando todos os obrigatórios são válidos (data-model.md, "Recibo"). */
export interface Recibo {
  readonly emitente: Parte;
  readonly pagador: Parte;
  readonly valor: Centavos;
  readonly forma: { readonly codigo: FormaPagamento; readonly rotulo: string };
  /** Com as quebras de linha digitadas. */
  readonly descricao: string;
  /** `AAAA-MM-DD`. */
  readonly data: string;
  readonly local: { readonly cidade: string; readonly uf: UF };
  readonly numero?: string;
  readonly logotipo?: Logotipo;
}

/** Itens do documento que podem vir de dado de exemplo. */
export type ItemDocumento =
  "emitente" | "pagador" | "valor" | "descricao" | "forma" | "local" | "data";

export interface ParteDocumento {
  readonly nome: string;
  /** "CPF 000.000.000-00" ou "CNPJ AA.AAA.AAA/AAAA-00"; ausente se vazio. */
  readonly documento?: string;
}

export interface TrechoDeclaracao {
  readonly texto: string;
  readonly item?: ItemDocumento;
}

/**
 * Documento pronto para exibir: textos finais de cada bloco de contracts/documento.md,
 * usados pela prévia, pela impressão e pelo PDF (research §6).
 */
export interface ReciboDocumento {
  /** Algum item usa dado de exemplo. */
  readonly exemplo: boolean;
  readonly cabecalho: {
    /** Nome do emitente em caixa alta. */
    readonly emitente: string;
    /** "Nº 001"; ausente se vazio. */
    readonly numero?: string;
    readonly logotipo?: Logotipo;
  };
  readonly titulo: "Recibo de pagamento";
  /** "Curitiba, PR · 4 de dezembro de 2026". */
  readonly localData: string;
  readonly valor: { readonly formatado: string; readonly extenso: string };
  readonly partes: {
    readonly recebidoDe: ParteDocumento;
    readonly emitente: ParteDocumento;
  };
  readonly declaracao: string;
  /**
   * A declaração em trechos, na ordem: juntos, são exatamente `declaracao`. Os trechos
   * que vêm de um dado levam o item, para a prévia marcar o que é exemplo.
   */
  readonly declaracaoTrechos: readonly TrechoDeclaracao[];
  /** Descrição como digitada, com quebras de linha. */
  readonly referente: string;
  /** "Forma de pagamento: Pix". */
  readonly forma: string;
  readonly assinatura: { readonly nome: string };
  readonly campos: Readonly<Record<ItemDocumento, "preenchido" | "exemplo">>;
}

/** Estado da geração do PDF (data-model.md, `EstadoGeracao`). */
export type EstadoGeracao = "ocioso" | "gerando" | "concluido" | "falhou";
