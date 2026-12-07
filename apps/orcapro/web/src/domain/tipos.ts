// Tipos do domínio do OrçaPro (data-model.md). Valores monetários em centavos,
// quantidades em milésimos e percentuais em centésimos de ponto, sempre `bigint`
// (research §6). Datas como texto `AAAA-MM-DD`.

/** Centavos de real. */
export type Centavos = bigint;
/** Milésimos de unidade (quantidade com até 3 casas). */
export type Milesimos = bigint;
/** Centésimos de ponto percentual (0 a 10000 = 0% a 100%). */
export type Centesimos = bigint;

// ---------------------------------------------------------------------------
// Erros e leitura de campos

/** Tipos de erro por campo; a interface os traduz nas mensagens de contracts/ui.md. */
export type TipoErro =
  | "obrigatorio"
  | "formato"
  | "limite"
  | "caractere"
  | "documento"
  | "faixa"
  | "contraste"
  | "descontoMaiorQueSubtotal"
  | "totalAcimaDoLimite"
  | "semItens";

/** Resultado da leitura de um campo de texto bruto. */
export type Leitura<T> =
  | { readonly situacao: "vazio" }
  | { readonly situacao: "valido"; readonly valor: T }
  | {
      readonly situacao: "invalido";
      readonly erro: TipoErro;
      /** Complemento para a mensagem (limite, caractere recusado etc.). */
      readonly detalhe?: string;
    };

/**
 * Erro de um campo do formulário. `campo` é o caminho do campo: `fornecedor.nome`,
 * `itens.<id>.quantidade`, `ajustes.descontoFixo`, `itens` (sem itens), `resumo.total`.
 */
export interface ErroCampo {
  readonly campo: string;
  readonly tipo: TipoErro;
  readonly detalhe?: string;
}

// ---------------------------------------------------------------------------
// Estado bruto (o que a pessoa digitou)

export interface Logotipo {
  /** `data:image/png;base64,…`, PNG reencodado com até 800 px no lado maior. */
  readonly dataUrl: string;
  readonly largura: number;
  readonly altura: number;
}

export interface ParteBruta {
  readonly nome: string;
  readonly documento: string;
  readonly telefone: string;
  readonly email: string;
  readonly endereco: string;
}

export interface FornecedorBruto extends ParteBruta {
  readonly nomeFantasia: string;
}

export interface ItemBruto {
  /** `crypto.randomUUID()`; estável na reordenação, nunca salvo no arquivo. */
  readonly id: string;
  readonly descricao: string;
  readonly unidade: string;
  readonly quantidade: string;
  readonly valorUnitario: string;
}

export type TipoDesconto = "nenhum" | "percentual" | "fixo";

export interface EstadoFormulario {
  readonly fornecedor: FornecedorBruto;
  readonly cliente: ParteBruta;
  readonly identificacao: {
    readonly numero: string;
    readonly titulo: string;
    /** `AAAA-MM-DD`. */
    readonly emissao: string;
    readonly validadeDias: string;
  };
  readonly itens: readonly ItemBruto[];
  readonly ajustes: {
    readonly descontoTipo: TipoDesconto;
    /** Os valores de cada tipo ficam guardados ao trocar o tipo (E12). */
    readonly descontoPercentual: string;
    readonly descontoFixo: string;
    readonly despesasDescricao: string;
    readonly despesasValor: string;
  };
  readonly condicoes: {
    readonly pagamento: string;
    readonly prazo: string;
    readonly garantia: string;
    readonly observacoes: string;
  };
  readonly personalizacao: {
    readonly logotipo: Logotipo | null;
    /** `#RRGGBB` aceito pela regra de contraste (research §15). */
    readonly cor: string;
    readonly assinaturaFornecedor: boolean;
    readonly aceiteCliente: boolean;
  };
}

/** Remoção com desfazer (data-model.md Removido). */
export type Removido = {
  readonly item: ItemBruto;
  readonly posicao: number;
} | null;

/** Estado da geração do PDF (data-model.md EstadoGeracao; E31–E33). */
export type EstadoGeracao =
  | { readonly fase: "ocioso" }
  | { readonly fase: "gerando"; readonly tentativa: number }
  | { readonly fase: "concluido"; readonly tentativa: number }
  | { readonly fase: "falhou"; readonly tentativa: number };

// ---------------------------------------------------------------------------
// Valores interpretados

export interface Documento {
  readonly tipo: "cpf" | "cnpj";
  /** Só dígitos (e letras, no CNPJ alfanumérico), em maiúsculas. */
  readonly numero: string;
}

export type DescontoValores =
  | { readonly tipo: "nenhum" }
  | { readonly tipo: "percentual"; readonly percentual: Centesimos }
  | { readonly tipo: "fixo"; readonly valor: Centavos };

export interface AjustesValores {
  readonly desconto: DescontoValores;
  readonly despesas: Centavos;
}

export interface Resumo {
  readonly subtotal: Centavos;
  readonly desconto: Centavos;
  /** Percentual escolhido, para o rótulo "Desconto (5%)"; `null` sem percentual. */
  readonly descontoPercentual: Centesimos | null;
  readonly despesas: Centavos;
  /** Nunca negativo. */
  readonly total: Centavos;
}

// ---------------------------------------------------------------------------
// Orçamento montado (só o que vai para as saídas, com textos finais)

/** Parte no documento; opcional ausente = `""`. */
export interface ParteDocumento {
  readonly nome: string;
  /** Só no fornecedor; `""` no cliente. */
  readonly nomeFantasia: string;
  /** "CPF 000.000.000-00" ou "CNPJ 00.000.000/0000-00". */
  readonly documento: string;
  /** "(11) 99999-1234". */
  readonly telefone: string;
  readonly email: string;
  /** Linhas separadas por `\n`. */
  readonly endereco: string;
}

export interface ItemDocumento {
  readonly descricao: string;
  readonly unidade: string;
  readonly quantidade: Milesimos;
  readonly valorUnitario: Centavos;
  readonly total: Centavos;
}

export interface OrcamentoDocumento {
  readonly fornecedor: ParteDocumento;
  readonly cliente: ParteDocumento;
  readonly identificacao: {
    readonly numero: string;
    readonly titulo: string;
    /** `AAAA-MM-DD`; `""` só numa prévia parcial com data inválida. */
    readonly emissao: string;
    /** 0 só numa prévia parcial com validade inválida. */
    readonly validadeDias: number;
    readonly vencimento: string;
  };
  readonly itens: readonly ItemDocumento[];
  readonly resumo: Resumo;
  /** Rótulo da linha de despesas ("Despesas adicionais" sem descrição); `""` sem despesas. */
  readonly despesasDescricao: string;
  readonly condicoes: {
    readonly pagamento: string;
    readonly prazo: string;
    readonly garantia: string;
    readonly observacoes: string;
  };
  readonly logotipo: Logotipo | null;
  readonly cor: string;
  readonly assinaturaFornecedor: boolean;
  readonly aceiteCliente: boolean;
  /** Orçamento de exemplo da prévia: nunca vai para PDF, impressão ou arquivo. */
  readonly exemplo: boolean;
}

// ---------------------------------------------------------------------------
// Páginas (contracts/documento.md). Medidas em mm; texto com linha de base em `y`.

export type Peso = "regular" | "semibold";

interface ElementoBase {
  /** Bloco a que o elemento pertence: `cabecalho`, `item-3`, `resumo`, `rodape`… */
  readonly grupo: string;
}

export interface ElementoTexto extends ElementoBase {
  readonly tipo: "texto";
  readonly texto: string;
  /** Borda esquerda do texto (já resolvido o alinhamento). */
  readonly x: number;
  /** Linha de base. */
  readonly y: number;
  /** Largura medida pelas métricas da fonte do PDF. */
  readonly largura: number;
  /** Tamanho em pontos. */
  readonly tamanho: number;
  readonly peso: Peso;
  readonly cor: string;
  readonly alinhamento: "esquerda" | "direita";
  /** Espaçamento entre letras, em mm. */
  readonly espacamento: number;
}

export interface ElementoLinha extends ElementoBase {
  readonly tipo: "linha";
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly espessura: number;
  readonly cor: string;
}

export interface ElementoRetangulo extends ElementoBase {
  readonly tipo: "retangulo";
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
  readonly cor: string;
}

export interface ElementoImagem extends ElementoBase {
  readonly tipo: "imagem";
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
  readonly dataUrl: string;
}

export type Elemento =
  ElementoTexto | ElementoLinha | ElementoRetangulo | ElementoImagem;

export interface Pagina {
  readonly numero: number;
  readonly total: number;
  readonly elementos: readonly Elemento[];
}
