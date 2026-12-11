// Textos das páginas Perguntas frequentes (FR-051), Privacidade (FR-052) e Termos de uso
// (FR-053). Aguardam a aprovação do responsável (T047). Cada seção vira um `<section>`
// rotulado pelo seu `<h2>`, sempre visível (research §21).

export interface Secao {
  titulo: string;
  paragrafos: readonly string[];
}

export interface PaginaTexto {
  rota: string;
  titulo: string;
  /** `<meta name="description">` própria da página. */
  descricao: string;
  /** Parágrafos antes da primeira seção. */
  abertura?: readonly string[];
  secoes: readonly Secao[];
}

export const PERGUNTAS_FREQUENTES: PaginaTexto = {
  rota: "/perguntas-frequentes/",
  titulo: "Perguntas frequentes",
  descricao:
    "Entenda receita, lucro e margem, comissão e tarifa fixa do marketplace, preço de equilíbrio e por que as taxas da calculadora de lucro são informadas por você.",
  secoes: [
    {
      titulo: "Qual a diferença entre receita, lucro e margem?",
      paragrafos: [
        "Receita é o que entra com a venda: o preço de venda que o cliente paga. Lucro é o que sobra da receita depois de descontar o custo do produto, as taxas do marketplace, os impostos e os outros custos da venda. Margem é o lucro dividido pelo preço de venda, em porcentagem.",
        "No exemplo da calculadora, uma venda de R$ 129,90 deixa R$ 28,83 de lucro, uma margem de 22,2%. A margem é calculada sobre o preço de venda, e não sobre o custo do produto.",
      ],
    },
    {
      titulo: "O que são comissão e tarifa fixa?",
      paragrafos: [
        "Comissão é o percentual do preço de venda que o marketplace fica de cada venda. Com comissão de 16% numa venda de R$ 100,00, o marketplace fica com R$ 16,00.",
        "Tarifa fixa é um valor em reais cobrado por venda, que não muda com o preço. Alguns marketplaces cobram, outros não, e a regra pode depender do preço ou da categoria do produto. Se o seu anúncio não tem tarifa fixa, deixe o campo vazio.",
      ],
    },
    {
      titulo: "O que é o preço de equilíbrio?",
      paragrafos: [
        "É o menor preço de venda que cobre todos os custos e taxas sem dar prejuízo: o lucro fica em zero ou acima. Abaixo dele, cada venda tira dinheiro do seu bolso.",
        "Quando a comissão e os impostos somam 100% ou mais, nenhum preço cobre os custos, e a calculadora avisa. Quando não há custos em reais, qualquer preço acima de zero cobre os custos.",
      ],
    },
    {
      titulo: "Por que as taxas são informadas por mim?",
      paragrafos: [
        "Porque as taxas mudam com o tempo e variam conforme o canal, o tipo de anúncio, a categoria do produto e as condições da venda. A calculadora não consulta os marketplaces e não traz taxas prontas: confira as taxas do seu anúncio e informe os valores que valem para ele.",
        "Por isso, os resultados são uma estimativa feita a partir dos dados que você informa.",
      ],
    },
    {
      titulo:
        "Por que o preço de equilíbrio pode ficar um centavo abaixo da conta feita à mão?",
      paragrafos: [
        "A calculadora transforma a comissão e os impostos em valores em reais, cada um arredondado ao centavo, e é com esses valores que ela monta a composição da venda.",
        "A conta feita à mão com a fórmula custos ÷ (1 − percentuais) não arredonda nada no meio do caminho. Por causa desses arredondamentos, o preço de equilíbrio e o preço sugerido da calculadora podem ficar até um centavo abaixo do resultado da fórmula. Eles são o menor preço em que a composição exibida, centavo por centavo, não dá prejuízo ou atinge a margem desejada.",
      ],
    },
  ],
};

export const PRIVACIDADE: PaginaTexto = {
  rota: "/privacidade/",
  titulo: "Privacidade",
  descricao:
    "Os valores que você digita no LucroMarket ficam só no seu dispositivo. Veja o que fica guardado no navegador e quais contagens anônimas são feitas.",
  secoes: [
    {
      titulo: "Seus valores",
      paragrafos: [
        'Os cálculos são feitos no seu navegador. Os valores que você digita ficam só no seu dispositivo: não são enviados nem guardados, e somem quando você fecha ou recarrega a página. O texto de "Copiar resultado" vai só para a área de transferência do seu dispositivo.',
      ],
    },
    {
      titulo: "O que fica guardado no navegador",
      paragrafos: [
        "Só a escolha do tema escuro, quando você a faz, para a página abrir no mesmo tema na próxima visita. Voltar ao tema claro apaga essa escolha. A página não usa cookies nem scripts de medição de terceiros.",
      ],
    },
    {
      titulo: "Contagens anônimas",
      paragrafos: [
        "O registro de acesso do próprio servidor, sem IP, conta as visitas por dia à página.",
        "Também contamos os carregamentos da página com pelo menos um cálculo feito com os seus dados (o exemplo inicial não conta). A página avisa o próprio site com um único pedido, sem nenhum valor que você digitou, e esse pedido é registrado da mesma forma, sem IP.",
      ],
    },
  ],
};

export const TERMOS: PaginaTexto = {
  rota: "/termos/",
  titulo: "Termos de uso",
  descricao:
    "Termos de uso do LucroMarket: ferramenta gratuita, resultados estimados a partir dos seus dados, taxas informadas por você e decisão de preço sua.",
  secoes: [
    {
      titulo: "Uso gratuito",
      paragrafos: [
        "O LucroMarket é uma ferramenta gratuita, sem cadastro, para simular o lucro de uma venda em marketplace, o preço a cobrar e a comparação entre canais.",
      ],
    },
    {
      titulo: "Os resultados são estimativas",
      paragrafos: [
        "Os resultados são estimativas baseadas nos dados que você informa. Eles não consideram custos que você não informou, como devoluções, cupons ou parcelamento.",
      ],
    },
    {
      titulo: "Taxas informadas por você",
      paragrafos: [
        "As taxas usadas no cálculo são as que você digita. Elas não são oficiais nem verificadas: a calculadora não consulta os marketplaces. Os nomes de marketplaces aparecem só para identificar o canal da simulação; o LucroMarket não tem vínculo com eles.",
      ],
    },
    {
      titulo: "A decisão é sua",
      paragrafos: [
        "A ferramenta ajuda a fazer a conta, mas a decisão de preço é sua. Confira as taxas e os custos do seu anúncio antes de definir o preço.",
      ],
    },
  ],
};
