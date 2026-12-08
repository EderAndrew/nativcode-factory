import { formatarMoeda } from "../domain/numeros";
import type { ErroCampo } from "../domain/tipos";

// Mensagens de validação (contracts/ui.md, "Mensagens de validação"). O domínio devolve
// erros tipados por campo; aqui eles viram o texto que diz como corrigir (FR-032).

/** Último trecho do caminho do campo: `itens.<id>.quantidade` → `quantidade`. */
const nomeDoCampo = (campo: string) => campo.slice(campo.lastIndexOf(".") + 1);

const OBRIGATORIO: Record<string, string> = {
  nome: "Informe o nome ou a razão social.",
  descricao: "Informe a descrição do item.",
  quantidade: "Use uma quantidade maior que zero, com até 3 casas decimais.",
  valorUnitario: "Informe o valor unitário.",
  emissao: "Informe uma data válida.",
  validadeDias: "Use de 1 a 365 dias.",
};

const FORMATO: Record<string, string> = {
  quantidade: "Use uma quantidade maior que zero, com até 3 casas decimais.",
  valorUnitario: "Use um valor como 1.234,56 ou 1234,56.",
  descontoFixo: "Use um valor como 1.234,56 ou 1234,56.",
  despesasValor: "Use um valor como 1.234,56 ou 1234,56.",
  descontoPercentual: "Use um percentual de 0 a 100, com até 2 casas decimais.",
  telefone: "Use um telefone com DDD, como (11) 99999-1234.",
  email: "Use um e-mail como nome@exemplo.com.",
  emissao: "Informe uma data válida.",
  validadeDias: "Use de 1 a 365 dias.",
};

export function mensagemDeErro(erro: ErroCampo): string {
  const nome = nomeDoCampo(erro.campo);
  switch (erro.tipo) {
    case "obrigatorio":
      return OBRIGATORIO[nome] ?? "Preencha este campo.";
    case "formato":
    case "faixa":
      return FORMATO[nome] ?? "Confira o valor informado.";
    case "documento":
      return "CPF ou CNPJ inválido. Confira os números.";
    case "caractere":
      return `Este caractere não pode ir para o PDF: ${erro.detalhe ?? ""}`;
    case "limite":
      if (erro.campo === "itens") return "Use no máximo 100 itens.";
      return erro.detalhe?.endsWith("linhas")
        ? `Use até ${erro.detalhe}.`
        : `Use até ${erro.detalhe ?? ""} caracteres.`;
    case "contraste":
      return "Essa cor fica clara demais no documento. Escolha uma cor mais escura.";
    case "descontoMaiorQueSubtotal":
      return `O desconto não pode ser maior que o subtotal (${formatarMoeda(
        BigInt(erro.detalhe ?? "0"),
      )}).`;
    case "totalAcimaDoLimite":
      return "O valor total passou do limite de R$ 999.999.999,99.";
    case "semItens":
      return "Adicione pelo menos um item.";
  }
}

/** "Revise 1 campo" / "Revise N campos". */
export function reviseCampos(n: number): string {
  return `Revise ${n} ${n === 1 ? "campo" : "campos"}`;
}
