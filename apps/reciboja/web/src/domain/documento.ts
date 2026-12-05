import type { Campo, DocumentoPessoa } from "./tipos";

// CPF e CNPJ, inclusive o CNPJ alfanumérico (IN RFB nº 2.229/2024; research §7).
// Valida só estrutura e dígitos verificadores, sem consultar serviço externo (FR-005).

const PONTUACAO = /[\s.\-/]/g;

/** Dígito verificador módulo 11 sobre o valor `código ASCII − 48` de cada caractere. */
function digitoVerificador(base: string, pesos: readonly number[]): number {
  let soma = 0;
  for (let i = 0; i < base.length; i++) {
    soma += (base.charCodeAt(i) - 48) * (pesos[i] ?? 0);
  }
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

const PESOS_CPF_1 = [10, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_CPF_2 = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_CNPJ_1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_CNPJ_2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

function todosIguais(texto: string): boolean {
  return [...texto].every((c) => c === texto[0]);
}

function cpfValido(cpf: string): boolean {
  if (todosIguais(cpf)) return false;
  const d1 = digitoVerificador(cpf.slice(0, 9), PESOS_CPF_1);
  const d2 = digitoVerificador(cpf.slice(0, 10), PESOS_CPF_2);
  return cpf.endsWith(`${d1}${d2}`);
}

function cnpjValido(cnpj: string): boolean {
  if (todosIguais(cnpj)) return false;
  const d1 = digitoVerificador(cnpj.slice(0, 12), PESOS_CNPJ_1);
  const d2 = digitoVerificador(cnpj.slice(0, 13), PESOS_CNPJ_2);
  return cnpj.endsWith(`${d1}${d2}`);
}

export function interpretarDocumento(texto: string): Campo<DocumentoPessoa> {
  const normalizado = texto.replace(PONTUACAO, "").toUpperCase();
  if (normalizado === "") return { situacao: "vazio" };

  if (/^\d{11}$/.test(normalizado)) {
    if (!cpfValido(normalizado)) {
      return {
        situacao: "invalido",
        erro: "documento-digitos",
        detalhe: "cpf",
      };
    }
    const n = normalizado;
    return {
      situacao: "valido",
      valor: {
        tipo: "cpf",
        normalizado: n,
        formatado: `${n.slice(0, 3)}.${n.slice(3, 6)}.${n.slice(6, 9)}-${n.slice(9)}`,
      },
    };
  }

  if (/^[0-9A-Z]{12}\d{2}$/.test(normalizado)) {
    if (!cnpjValido(normalizado)) {
      return {
        situacao: "invalido",
        erro: "documento-digitos",
        detalhe: "cnpj",
      };
    }
    const n = normalizado;
    return {
      situacao: "valido",
      valor: {
        tipo: "cnpj",
        normalizado: n,
        formatado: `${n.slice(0, 2)}.${n.slice(2, 5)}.${n.slice(5, 8)}/${n.slice(8, 12)}-${n.slice(12)}`,
      },
    };
  }

  return { situacao: "invalido", erro: "documento-tamanho" };
}
