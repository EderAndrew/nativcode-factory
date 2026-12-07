import type { EstadoFormulario } from "./tipos";

// Orçamento de exemplo da prévia com o formulário vazio (FR-036; spec "Assumptions"):
// dados fictícios equivalentes aos da imagem de referência, sempre marcados como
// exemplo e nunca misturados ao orçamento real. A emissão é a data de hoje, preenchida
// por quem monta a prévia (`documentoDaPrevia`).

export const ORCAMENTO_EXEMPLO: EstadoFormulario = {
  fornecedor: {
    nome: "Sofia Costa",
    nomeFantasia: "Sofia Costa · Design & Estratégia",
    documento: "12.345.678/0001-95",
    telefone: "(11) 99999-1234",
    email: "oi@exemplo.test",
    endereco: "Rua Exemplo, 100\nSão Paulo, SP",
  },
  cliente: {
    nome: "Estúdio Aurora",
    documento: "",
    telefone: "",
    email: "contato@exemplo.test",
    endereco: "",
  },
  identificacao: {
    numero: "ORC-2026-001",
    titulo: "Identidade visual",
    emissao: "",
    validadeDias: "15",
  },
  itens: [
    {
      id: "exemplo-1",
      descricao: "Identidade visual",
      unidade: "un",
      quantidade: "1",
      valorUnitario: "3.500,00",
    },
    {
      id: "exemplo-2",
      descricao: "Templates para redes sociais",
      unidade: "un",
      quantidade: "6",
      valorUnitario: "200,00",
    },
  ],
  ajustes: {
    descontoTipo: "percentual",
    descontoPercentual: "5",
    descontoFixo: "",
    despesasDescricao: "",
    despesasValor: "",
  },
  condicoes: {
    pagamento: "50% na aprovação e 50% na entrega.",
    prazo: "15 dias úteis após a aprovação.",
    garantia: "",
    observacoes: "",
  },
  personalizacao: {
    logotipo: null,
    cor: "#C2410C",
    assinaturaFornecedor: true,
    aceiteCliente: false,
  },
};
