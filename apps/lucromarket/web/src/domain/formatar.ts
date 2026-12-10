// Formatação para a tela e o resumo (contracts/dominio.md, "Formatação"). Sem
// `Intl.NumberFormat`: o resultado é idêntico em qualquer motor (NFR-005).

const MENOS = "−";

function agrupar(inteiro: number): string {
  return String(inteiro).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Inteiro com `casas` casas decimais: 12345, 2 → "123,45". Sem sinal. */
function decimal(valor: number, casas: number): string {
  const fator = 10 ** casas;
  const resto = valor % fator;
  return `${agrupar((valor - resto) / fator)},${String(resto).padStart(casas, "0")}`;
}

function sinal(valor: number): string {
  return valor < 0 ? MENOS : "";
}

/** Centavos → "R$ 1.234,56"; negativos "−R$ 5,00". */
export function reais(centavos: number): string {
  return `${sinal(centavos)}R$ ${decimal(Math.abs(centavos), 2)}`;
}

/** Linha de despesa da composição: "− R$ 68,50"; zero fica "R$ 0,00". */
export function reaisDespesa(centavos: number): string {
  return centavos === 0 ? reais(0) : `${MENOS} ${reais(Math.abs(centavos))}`;
}

/** Décimos de ponto → "22,2%", "−79.930,0%". */
export function porcentagem(decimos: number): string {
  return `${sinal(decimos)}${decimal(Math.abs(decimos), 1)}%`;
}

/** Pontos-base → "16,00%". */
export function taxa(pontosBase: number): string {
  return `${decimal(pontosBase, 2)}%`;
}
