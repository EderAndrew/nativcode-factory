import type { Documento, Leitura } from "./tipos";

// CPF e CNPJ, inclusive o CNPJ alfanumérico (research §8). Mesmas regras do ReciboJá,
// reescritas no OrçaPro (NFR-024): só estrutura e dígitos verificadores, sem consulta.

const PONTUACAO = /[\s.\-/]/g;

const PESOS_CPF_1 = [10, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_CPF_2 = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_CNPJ_1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_CNPJ_2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

/** Dígito módulo 11 sobre o valor `código ASCII − 48` de cada caractere. */
function digito(base: string, pesos: readonly number[]): number {
  let soma = 0;
  for (let i = 0; i < base.length; i++) {
    soma += (base.charCodeAt(i) - 48) * (pesos[i] ?? 0);
  }
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

const todosIguais = (t: string) => [...t].every((c) => c === t[0]);

function cpfValido(cpf: string): boolean {
  if (todosIguais(cpf)) return false;
  const d1 = digito(cpf.slice(0, 9), PESOS_CPF_1);
  const d2 = digito(cpf.slice(0, 10), PESOS_CPF_2);
  return cpf.endsWith(`${d1}${d2}`);
}

function cnpjValido(cnpj: string): boolean {
  if (todosIguais(cnpj)) return false;
  const d1 = digito(cnpj.slice(0, 12), PESOS_CNPJ_1);
  const d2 = digito(cnpj.slice(0, 13), PESOS_CNPJ_2);
  return cnpj.endsWith(`${d1}${d2}`);
}

/** CPF (11 dígitos) ou CNPJ (12 caracteres alfanuméricos + 2 dígitos); vazio = ausente. */
export function lerDocumento(texto: string): Leitura<Documento> {
  const numero = texto.replace(PONTUACAO, "").toUpperCase();
  if (numero === "") return { situacao: "vazio" };
  if (/^\d{11}$/.test(numero) && cpfValido(numero)) {
    return { situacao: "valido", valor: { tipo: "cpf", numero } };
  }
  if (/^[0-9A-Z]{12}\d{2}$/.test(numero) && cnpjValido(numero)) {
    return { situacao: "valido", valor: { tipo: "cnpj", numero } };
  }
  return { situacao: "invalido", erro: "documento" };
}

/** `000.000.000-00` ou `AA.AAA.AAA/AAAA-00`. */
export function formatarDocumento(doc: Documento): string {
  const n = doc.numero;
  return doc.tipo === "cpf"
    ? `${n.slice(0, 3)}.${n.slice(3, 6)}.${n.slice(6, 9)}-${n.slice(9)}`
    : `${n.slice(0, 2)}.${n.slice(2, 5)}.${n.slice(5, 8)}/${n.slice(8, 12)}-${n.slice(12)}`;
}
