import type { ReactNode } from "react";

// Texto das três páginas de FR-021 (NFR-006; research §20; contracts/ui.md, "Páginas de
// texto"; Clarifications 2026-12-09). HTML estático, só com o funcionamento real da
// calculadora. Textos sujeitos à aprovação do responsável (T051).

function Formula({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <li>
      <strong className="font-semibold text-texto">{nome}</strong> = {children}
    </li>
  );
}

const PERGUNTAS: readonly { pergunta: string; resposta: ReactNode }[] = [
  {
    pergunta: "Como descobrir quanto filamento a peça usa?",
    resposta:
      "Depois de fatiar a peça, o fatiador mostra o peso estimado de filamento em gramas. Use o total, com suportes, purga e desperdícios, e não só o peso da peça pronta. A calculadora de custo de filamento usa esse total com o preço e o peso líquido do rolo (sem a bobina vazia).",
  },
  {
    pergunta: "Qual potência usar para a minha impressora?",
    resposta:
      "A potência média durante a impressão, que é menor que a potência máxima da fonte indicada na etiqueta. O jeito mais preciso é medir com um medidor de tomada durante uma impressão; outra opção é o consumo médio informado pelo fabricante. A calculadora não preenche esse valor por você.",
  },
  {
    pergunta: "Onde encontro a tarifa de energia?",
    resposta:
      "Na sua conta de luz: use o valor do kWh com impostos. Se a conta não mostrar esse valor pronto, some o que foi cobrado pelo consumo, com impostos, e divida pelos kWh do mês. Deixe de fora a contribuição de iluminação pública, multas e juros, que não dependem do consumo. Com a potência média, a tarifa e o tempo, a calculadora estima o custo de energia da impressora 3D em cada peça.",
  },
  {
    pergunta: "Qual a diferença entre margem e acréscimo sobre o custo?",
    resposta:
      "A margem é a parte do preço de venda que fica como lucro; o acréscimo é um percentual somado ao custo. Com custo de R$ 100,00, uma margem de 20% leva a um preço de R$ 125,00 (o lucro de R$ 25,00 é 20% do preço), enquanto um acréscimo de 20% leva a R$ 120,00. O PrintCost usa a margem sobre o preço de venda.",
  },
  {
    pergunta: "O que é a vida útil da impressora?",
    resposta:
      "São as horas de impressão que você espera tirar da impressora. Com o desgaste incluído, a calculadora divide o valor da impressora pela vida útil e multiplica pelo tempo da peça. É uma estimativa simplificada para recuperar o investimento, não uma medição do desgaste físico das peças da impressora.",
  },
  {
    pergunta: "Quanto cobrar por impressão 3D?",
    resposta:
      "Na precificação de peças 3D, comece pelo custo de impressão 3D da peça: material, energia e, se quiser, desgaste e custos adicionais. Depois escolha a margem de lucro e informe as taxas percentuais da venda. O preço sugerido cobre o custo, as taxas e a margem; ele não considera os preços da concorrência, então compare com o que é praticado para peças parecidas antes de decidir.",
  },
  {
    pergunta: "O PrintCost guarda meus dados?",
    resposta:
      "Os cálculos acontecem no seu dispositivo e os valores digitados não são enviados a lugar nenhum. Neste navegador ficam guardados só o tema escolhido e, se você marcar “Lembrar configurações neste dispositivo”, o preço e o peso do rolo, a potência, a tarifa e os dados da impressora. Os dados da peça nunca são guardados.",
  },
];

/** `/como-funciona/`: as fórmulas de FR-001 a FR-010 em linguagem simples. */
export function ComoFunciona() {
  return (
    <>
      <p>
        O PrintCost é uma calculadora de impressão 3D: ele soma os custos de
        cada impressão e, com a margem desejada, sugere um preço de venda. Tudo
        é recalculado a cada alteração.
      </p>
      <ul className="grid list-disc gap-2 ps-5">
        <Formula nome="Tempo total">horas + minutos ÷ 60.</Formula>
        <Formula nome="Material">
          preço do rolo ÷ peso líquido do rolo × material consumido.
        </Formula>
        <Formula nome="Energia">
          potência média (W) ÷ 1000 × tempo total × tarifa (R$/kWh).
        </Formula>
        <Formula nome="Desgaste (opcional)">
          valor da impressora ÷ vida útil estimada × tempo total.
        </Formula>
        <Formula nome="Custo total">
          material + energia + desgaste + mão de obra, embalagem e outros
          custos, só com os componentes em uso.
        </Formula>
        <Formula nome="Preço sugerido">
          custo total ÷ (1 − margem − taxas), arredondado para cima ao centavo
          quando a conta não fecha em centavos.
        </Formula>
        <Formula nome="Lucro estimado">
          preço − custo total − taxas estimadas (preço × taxas).
        </Formula>
      </ul>
      <p>
        A margem efetiva é o lucro estimado dividido pelo preço. Energia ou
        desgaste sem todos os dados ficam como &ldquo;não considerados&rdquo;, e
        os demais custos continuam calculados. Cada componente aparece
        arredondado ao centavo, e o custo total vem da soma exata: por isso a
        soma dos componentes exibidos pode diferir do total em R$&nbsp;0,01. Os
        resultados são estimativas e dependem dos dados informados.
      </p>
    </>
  );
}

/** `/perguntas-frequentes/`: as sete perguntas de contracts/ui.md, em `<h2>`. */
export function PerguntasFrequentes() {
  return (
    <>
      {PERGUNTAS.map(({ pergunta, resposta }) => (
        <section key={pergunta} className="mt-4 grid gap-1">
          <h2 className="text-lg font-semibold text-balance text-texto">
            {pergunta}
          </h2>
          <p>{resposta}</p>
        </section>
      ))}
    </>
  );
}

/** `/privacidade/`: o que acontece com os dados (FR-021, FR-024, FR-025). */
export function Privacidade() {
  return (
    <>
      <p>
        Os cálculos são feitos no seu dispositivo. Nenhum valor digitado é
        enviado ao servidor ou a terceiros, e a página não usa cookies nem
        scripts de medição de terceiros.
      </p>
      <p>
        Ficam guardados neste navegador só o tema, quando você o troca, e as
        configurações, quando a opção &ldquo;Lembrar configurações neste
        dispositivo&rdquo; está marcada. Desmarcar a opção ou usar
        &ldquo;Restaurar tudo&rdquo; apaga as configurações.
      </p>
      <p>
        Existem duas contagens anônimas, feitas pelo registro de acesso do
        próprio servidor, sem IP e sem nenhum valor: as visitas por dia e os
        carregamentos da página com pelo menos um cálculo, avisados por um
        pedido sem dados ao próprio site.
      </p>
    </>
  );
}
