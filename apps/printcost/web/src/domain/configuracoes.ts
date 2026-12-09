import { interpretar, REGRAS } from "./entrada";
import type { CampoId } from "./tipos";

// Configurações lembradas (data-model.md, "Configuracoes"; research §11 e §22). O conteúdo
// lido do armazenamento é não confiável: lista fechada de chaves, cada texto validado com
// as mesmas regras do formulário, objeto novo construído campo a campo.

export const CAMPOS_CONFIGURACAO = [
  "precoRolo",
  "pesoRolo",
  "potencia",
  "tarifa",
  "valorImpressora",
  "vidaUtil",
] as const satisfies readonly CampoId[];

export type CampoConfiguracao = (typeof CAMPOS_CONFIGURACAO)[number];

export type Configuracoes = {
  readonly campos: Readonly<Record<CampoConfiguracao, string>>;
  readonly desgaste: boolean;
};

const VERSAO = 1;
const TAMANHO_MAXIMO = 2048;

function objeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const aceito = (campo: CampoConfiguracao, texto: string): boolean =>
  interpretar(texto, REGRAS[campo]).estado !== "invalido";

/** Configurações válidas, ou `null` para descartar a chave. Nunca lança. */
export function lerConfiguracoes(bruto: string | null): Configuracoes | null {
  if (bruto === null) return null;
  if (new TextEncoder().encode(bruto).length > TAMANHO_MAXIMO) return null;
  let dado: unknown;
  try {
    dado = JSON.parse(bruto);
  } catch {
    return null;
  }
  if (!objeto(dado) || dado.versao !== VERSAO) return null;
  if (typeof dado.desgaste !== "boolean") return null;
  const lidos = dado.campos ?? {};
  if (!objeto(lidos)) return null;

  const campos = {} as Record<CampoConfiguracao, string>;
  for (const campo of CAMPOS_CONFIGURACAO) {
    const texto = Object.hasOwn(lidos, campo) ? lidos[campo] : "";
    if (typeof texto !== "string" || !aceito(campo, texto)) return null;
    campos[campo] = texto;
  }
  return { campos, desgaste: dado.desgaste };
}

/**
 * JSON da versão 1 só com textos válidos: um campo inválido mantém o último texto válido
 * gravado (ou fica vazio); um campo vazio é gravado vazio.
 */
export function serializarConfiguracoes(
  atual: Configuracoes,
  gravado: Configuracoes | null,
): string {
  const campos = {} as Record<CampoConfiguracao, string>;
  for (const campo of CAMPOS_CONFIGURACAO) {
    const texto = atual.campos[campo];
    campos[campo] = aceito(campo, texto)
      ? texto
      : (gravado?.campos[campo] ?? "");
  }
  return JSON.stringify({ versao: VERSAO, campos, desgaste: atual.desgaste });
}
