// Tipos do domínio (data-model.md). Números em frações exatas de `bigint` (research §3).

/** Fração sempre reduzida, com denominador positivo. */
export type Fracao = { readonly n: bigint; readonly d: bigint };

/** Códigos de erro de entrada, na ordem de verificação (contracts/dominio.md). */
export type CodigoErro =
  | "negativo"
  | "milhar"
  | "separadores"
  | "nao-numerico"
  | "incompleto"
  | "casas"
  | "minimo"
  | "maximo";

/** Resultado de `interpretar` (data-model.md, "Campo"). */
export type Interpretado =
  | { readonly estado: "vazio" }
  | { readonly estado: "valido"; readonly valor: Fracao }
  | { readonly estado: "invalido"; readonly erro: CodigoErro };

/** Campos de texto da calculadora (data-model.md, "EstadoCalculadora"). */
export type CampoId =
  | "precoRolo"
  | "pesoRolo"
  | "consumo"
  | "horas"
  | "minutos"
  | "potencia"
  | "tarifa"
  | "valorImpressora"
  | "vidaUtil"
  | "maoDeObra"
  | "embalagem"
  | "outros"
  | "margem"
  | "taxas";

/** O que falta num componente incompleto; `tempo` representa horas e minutos juntos. */
export type Falta = Exclude<CampoId, "horas" | "minutos"> | "tempo";

/** Entradas do cálculo: cada campo já interpretado e a opção de desgaste. */
export type EntradasInterpretadas = {
  readonly campos: Readonly<Record<CampoId, Interpretado>>;
  readonly desgasteAtivo: boolean;
};

/**
 * Componente do custo (data-model.md, "Componente"). O material com dados faltando usa
 * `nao-considerado`/`vazio` só internamente: ele bloqueia o custo total, e a interface
 * mostra a orientação de preenchimento, nunca "não considerado".
 */
export type Componente = {
  readonly id: "material" | "energia" | "desgaste" | "adicionais";
  readonly estado: "considerado" | "nao-considerado" | "invalido";
  readonly motivo?: "vazio" | "incompleto" | "desabilitado";
  readonly faltam?: readonly Falta[];
  readonly exato?: Fracao;
  readonly centavos?: bigint;
  readonly kwh?: Fracao;
  readonly kwhCentesimos?: bigint;
  readonly participacao?: number;
};

export type MotivoSemPreco =
  | "custo-indisponivel"
  | "custo-zero"
  | "margem-vazia"
  | "percentuais-invalidos"
  | "soma-100"
  | "preco-acima-limite";

/** Resultado do cálculo (data-model.md, "Resultado"); derivado, nunca guardado. */
export type Resultado = {
  readonly componentes: readonly Componente[];
  readonly custo:
    | { readonly tipo: "ok"; readonly centavos: bigint }
    | {
        readonly tipo: "bloqueado";
        readonly motivo: "faltam-dados-material" | "campos-invalidos";
      };
  readonly venda:
    | {
        readonly tipo: "ok";
        readonly preco: bigint;
        readonly taxas: bigint;
        readonly lucro: bigint;
        /** Centésimos de ponto percentual (3001 = 30,01%). */
        readonly margemEfetiva: bigint;
        readonly semLucro: boolean;
      }
    | { readonly tipo: "sem-preco"; readonly motivo: MotivoSemPreco };
  /** Tempo total em horas quando informado e válido (> 0); senão `null`. */
  readonly tempoHoras: Fracao | null;
};
