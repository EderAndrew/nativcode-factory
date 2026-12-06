import type { ErroCampo, NomeCampo } from "../../domain/tipos";

// Mensagens de erro (contracts/ui.md, "Erros e mensagens"): dizem como corrigir.

const OBRIGATORIO: Record<NomeCampo, string> = {
  emitenteNome: "Informe o nome de quem recebeu.",
  emitenteDocumento: "Informe o CPF ou o CNPJ.",
  pagadorNome: "Informe o nome de quem pagou.",
  pagadorDocumento: "Informe o CPF ou o CNPJ.",
  valor: "Informe o valor recebido.",
  formaPagamento: "Escolha a forma de pagamento.",
  formaOutros: "Descreva a forma de pagamento.",
  descricao: "Informe a que se refere o pagamento.",
  data: "Informe a data do recebimento.",
  cidade: "Informe a cidade.",
  uf: "Escolha o estado.",
  numero: "Informe o número do recibo.",
};

export function mensagemDeErro(
  campo: NomeCampo,
  { erro, detalhe }: ErroCampo,
): string {
  switch (erro) {
    case "obrigatorio":
      return OBRIGATORIO[campo];
    case "muito-longo":
      return `Use até ${detalhe} caracteres.`;
    case "caractere-nao-suportado":
      return `Remova o caractere “${detalhe}”: ele não pode ser impresso no recibo.`;
    case "valor-formato":
      return "Digite só números, com vírgula para os centavos. Exemplo: 1234,56.";
    case "valor-zero":
      return "Informe um valor maior que zero.";
    case "valor-casas":
      return "Use no máximo duas casas decimais.";
    case "valor-ambiguo":
      return "Não deu para saber onde ficam os centavos. Use vírgula: 1234,56 ou 1.234,56.";
    case "valor-limite":
      return "O valor máximo é R$ 999.999.999,99.";
    case "documento-tamanho":
      return "O CPF tem 11 dígitos e o CNPJ, 14 caracteres.";
    case "documento-digitos":
      return detalhe === "cnpj"
        ? "Este CNPJ não é válido. Confira os caracteres."
        : "Este CPF não é válido. Confira os números.";
    case "data-invalida":
      return "Informe uma data válida.";
    case "data-futura":
      return "A data do recebimento não pode ser depois de hoje.";
    case "data-antiga":
      return "Informe uma data a partir de 1900.";
    case "linhas-demais":
      return `Use até ${detalhe} linhas.`;
  }
}
