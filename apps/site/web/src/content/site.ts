/** Conteúdo institucional (data-model.md, "Site" e "Pilar"). */

export type Pilar = {
  titulo: string;
  descricao: string;
};

export type Site = {
  url: "https://nativcode.com.br";
  nome: "NativCode";
  slogan: "Problemas reais. Soluções simples.";
  /** Buscadores (contracts/seo.md) e rodapé (contracts/ui.md). Ambos (proposta). */
  descricao: { busca: string; rodape: string };
  /** `null` até o responsável informar; `verify:release` falha com `null`. */
  contato: { email: string | null };
  /** Quatro pilares, ordem fixa (FR-003). */
  pilares: readonly Pilar[];
  finalidades: readonly string[];
};

export const site: Site = {
  url: "https://nativcode.com.br",
  nome: "NativCode",
  slogan: "Problemas reais. Soluções simples.",
  descricao: {
    busca:
      "A NativCode cria produtos digitais simples que resolvem problemas reais do dia a dia de pessoas e pequenos negócios.",
    rodape: "Produtos digitais simples para problemas reais.",
  },
  contato: { email: null },
  pilares: [
    {
      titulo: "Simplicidade",
      descricao: "Produtos intuitivos, objetivos e fáceis de utilizar.",
    },
    {
      titulo: "Qualidade",
      descricao:
        "Experiências cuidadosamente desenvolvidas, com atenção aos detalhes e à confiabilidade.",
    },
    {
      titulo: "Segurança e privacidade",
      descricao:
        "Respeito às informações dos usuários e adoção de boas práticas de segurança.",
    },
    {
      titulo: "Inovação com propósito",
      descricao:
        "Tecnologia aplicada à resolução de problemas reais, evitando complexidade desnecessária.",
    },
  ],
  finalidades: [
    "sugestões",
    "feedback",
    "dúvidas institucionais",
    "propostas de parceria",
    "oportunidades",
  ],
};
