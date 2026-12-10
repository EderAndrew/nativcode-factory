# Contrato — interface do LucroMarket

Páginas, campos, mensagens, estados e texto copiado. Visual conforme
[referencia-visual.png](../referencia-visual.png) e "Estrutura da página e referência
visual" da spec; tokens em research §15. Textos entre aspas são os exibidos.

## Páginas

| Rota                     | `<h1>`                                           | Conteúdo                                   |
| ------------------------ | ------------------------------------------------ | ------------------------------------------ |
| `/`                      | "Descubra quanto realmente sobra de cada venda." | calculadora                                |
| `/perguntas-frequentes/` | "Perguntas frequentes"                           | FR-051 (textos aprovados pelo responsável) |
| `/privacidade/`          | "Privacidade"                                    | FR-052                                     |
| `/termos/`               | "Termos de uso"                                  | FR-053                                     |
| 404                      | "Página não encontrada"                          | link para a calculadora                    |

Todas com o mesmo cabeçalho (marca com link para `/`, slogan, selo "Grátis · sem
cadastro", troca de tema) e rodapé ("LucroMarket · Venda mais. Lucre de verdade.";
links "Perguntas frequentes", "Privacidade", "Termos", "NativCode"
(`https://nativcode.com.br/`); "Um produto independente da NativCode Factory."). O link da
página atual no rodapé leva `aria-current="page"`.

## Calculadora: ordem do documento

1. Abertura: sobretítulo "— Calculadora de marketplace" (caixa alta por CSS), `<h1>`,
   subtítulo.
2. Troca de modo (`<fieldset>`, legenda "Modo de cálculo" só para leitor de tela):
   "Quanto eu lucro" · "Que preço cobrar" · "Comparar marketplaces".
3. `<h2>` "Dados da venda" com o botão "Limpar" (ícone de desfazer + texto) na mesma linha.
4. Formulário do modo (abaixo).
5. `<h2>` "Resultado da venda" (comparação: "Comparação") com o selo "Exemplo" quando
   `exemplo`.
6. Resultado do modo, nota de estimativa, "Copiar resultado" e status da cópia.

`<form>` com `novalidate` e `onSubmit` que só impede o envio (Enter não recarrega).

## Campos

Todos `type="text"`, `inputmode="decimal"`, `autocomplete="off"`, unidade dentro do campo
(`aria-describedby` para a unidade, a ajuda e o erro). Ajuda: texto curto sempre visível
abaixo do grupo (como na referência) ou abaixo do campo.

| Cartão              | Campo        | Rótulo                | Unidade | Obrigatório           | Ajuda (FR-047)                                                       |
| ------------------- | ------------ | --------------------- | ------- | --------------------- | -------------------------------------------------------------------- |
| Marketplace e preço | marketplace  | "Marketplace"         | —       | não                   | "Também para Shopee, Amazon, Magalu e TikTok Shop." (nota do cartão) |
|                     | precoVenda   | "Preço de venda"      | R$      | sim (lucro, comparar) | "Quanto o cliente paga pelo produto."                                |
| Taxas da venda      | comissao     | "Comissão"            | %       | não                   | "Percentual que o marketplace fica de cada venda."                   |
|                     | tarifaFixa   | "Tarifa fixa"         | R$      | não                   | "Valor fixo cobrado por venda, se houver."                           |
|                     | impostos     | "Impostos"            | %       | não                   | "Percentual de impostos sobre a venda, conforme seu regime."         |
| Custos por unidade  | custoProduto | "Custo do produto"    | R$      | sim (três modos)      | "Quanto você pagou ou gastou para produzir uma unidade."             |
|                     | frete        | "Frete pago por você" | R$      | não                   | "Parte do frete que sai do seu bolso."                               |
|                     | embalagem    | "Embalagem"           | R$      | não                   | —                                                                    |
|                     | publicidade  | "Publicidade"         | R$      | não                   | "Quanto você gasta em anúncios, por unidade vendida."                |
|                     | outros       | "Outros custos"       | R$      | não                   | —                                                                    |
| Margem (só "preço") | margem       | "Margem desejada"     | %       | sim                   | "Quanto do preço de venda você quer que sobre como lucro."           |

Nota do cartão "Taxas da venda": "Os percentuais incidem sobre o preço de venda. Confira
as taxas do seu anúncio." (FR-048). As ajudas sem texto ficam só com o rótulo.

Seletor de marketplace: `<select>` nativo com "Não informado", "Mercado Livre", "Shopee",
"Amazon", "Magalu", "TikTok Shop", "Outro".

### Por modo

- **Quanto eu lucro**: os três cartões como na referência.
- **Que preço cobrar**: "Marketplace e preço" vira "Marketplace e margem" (Marketplace e
  Margem desejada no lugar do Preço de venda); os outros cartões iguais.
- **Comparar marketplaces**: cartão "Produto" com Preço de venda e Custo do produto; depois
  um `<article>` por cenário (`<h3>` "Cenário N"), com Marketplace, Comissão, Tarifa fixa,
  Impostos, Frete pago por você, Embalagem, Publicidade e Outros custos e o resultado do
  cenário no pé do cartão; "Acrescentar cenário" (com 2) e "Remover Cenário 3" (no 3º). Os
  `id` dos campos levam o número do cenário; os rótulos acessíveis também ("Comissão,
  Cenário 2") por texto oculto.

## Mensagens de campo

| Código       | Mensagem                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------ |
| obrigatório  | "Informe o preço de venda." / "Informe o custo do produto." / "Informe a margem desejada." |
| `simbolo`    | "Digite só o número, sem R$ ou %."                                                         |
| `negativo`   | "Use um valor positivo."                                                                   |
| `milhar`     | "Não use ponto de milhar. Exemplo: 1234,56."                                               |
| `separador`  | "Use só uma vírgula ou um ponto para os centavos."                                         |
| `formato`    | "Digite só números, com vírgula ou ponto."                                                 |
| `incompleto` | "Complete o número. Exemplo: 10,50."                                                       |
| `casas`      | "Use no máximo 2 casas decimais." (margem: "Use no máximo 1 casa decimal.")                |
| `zero`       | "Informe um preço maior que zero."                                                         |
| `limite`     | "O valor máximo é R$ 1.000.000,00." / "O máximo é 99,99%." / "O máximo é 99,9%."           |

A mensagem de obrigatório só aparece depois que o campo foi tocado; antes, a área de
resultado orienta.

## Resultado: "Quanto eu lucro"

| Situação     | Exibição                                                                                              |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| faltam dados | "Informe o preço de venda e o custo do produto para ver o resultado."                                 |
| inválido     | "Corrija os campos indicados para ver o resultado."                                                   |
| lucro        | painel `painel-lucro`: "Lucro líquido estimado", valor, selo "24,0% de margem", "por unidade"         |
| equilíbrio   | painel `painel-equilibrio`: "Sem lucro nem prejuízo", "R$ 0,00", selo "0,0% de margem", "por unidade" |
| prejuízo     | painel `painel-prejuizo`: "Prejuízo estimado", "−R$ 5,00", selo "−10,0% de margem", "por unidade"     |

Abaixo do painel: cartão "Como o preço se divide" (barra + lista, research §9) e cartão
"Preço de equilíbrio" com o valor e "Preço mínimo para cobrir os custos informados, sem
lucro nem prejuízo."; alternativas: "Com custos fixos zerados, qualquer preço acima de
zero cobre os custos." / "Com comissão e impostos somando 100% ou mais, nenhum preço cobre
os custos." / "O preço de equilíbrio passa de R$ 1.000.000,00.".

Lista da composição: "Preço de venda" R$ X; "Custos operacionais" − R$ X (itens: Custo do
produto, Frete pago por você, Embalagem, Publicidade, Outros custos); "Taxas da
plataforma" − R$ X (Comissão (16,00%), Tarifa fixa); "Impostos" − R$ X (Impostos (6,00%));
"Total de despesas" R$ X; "Lucro líquido" R$ X ou "Prejuízo" −R$ X. Itens com valor zero
aparecem como R$ 0,00 dentro do grupo; grupos com total zero continuam na lista, sem
segmento na barra.

Nota: "Valores ilustrativos. As taxas variam conforme o canal, o anúncio e as condições da
venda." com `exemplo`; "Valores estimados. As taxas são informadas por você e variam
conforme o canal, o anúncio e as condições da venda." sem `exemplo` (FR-008, FR-048,
FR-049).

## Resultado: "Que preço cobrar"

| Situação          | Exibição                                                                                                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| faltam dados      | "Informe o custo do produto e a margem desejada para ver o preço."                                                                                                                       |
| inválido          | "Corrija os campos indicados para ver o preço."                                                                                                                                          |
| `percentuais-100` | "Comissão, impostos e margem desejada somam 100% ou mais. Diminua a margem ou as taxas para calcular um preço."                                                                          |
| `custos-zerados`  | "Informe ao menos um custo por unidade ou a tarifa fixa maior que zero para calcular um preço."                                                                                          |
| `acima-do-limite` | "O preço necessário passa de R$ 1.000.000,00. Revise a margem ou as taxas."                                                                                                              |
| ok                | painel `painel-lucro`: "Preço de venda sugerido", valor, selo "25,0% de margem", "por unidade"; abaixo, "Lucro líquido estimado R$ 25,45" e os mesmos cartões de composição e equilíbrio |

Com margem 0%: texto discreto "Você escolheu não incluir lucro: este é o preço de
equilíbrio." (como no Precifica).

## Resultado: "Comparar marketplaces"

Linha de classificação acima dos cenários (`role="status"` do modo):

| Classificação     | Texto                                                                             |
| ----------------- | --------------------------------------------------------------------------------- |
| `maior-lucro`     | "Maior lucro: Cenário 1 (Mercado Livre)"                                          |
| `empate`          | "Empate no maior lucro: Cenário 1 e Cenário 2"                                    |
| `menor-prejuizo`  | "Todos os cenários dão prejuízo. Menor prejuízo: Cenário 2"                       |
| `empate-prejuizo` | "Todos os cenários dão prejuízo. Empate no menor prejuízo: Cenário 1 e Cenário 3" |
| `pendente`        | "Corrija ou complete o Cenário 3 para comparar."                                  |
| faltam comuns     | "Informe o preço de venda e o custo do produto para comparar."                    |

O marketplace entra entre parênteses só quando informado. Pé de cada cartão: "Lucro
líquido" ou "Prejuízo" (valor), "Margem", "Total de taxas", "Total de despesas"; o
cartão em destaque tem o texto "Maior lucro" ou "Menor prejuízo" (ou "Empate") no topo.

## Ações

| Ação                  | Elemento                            | Comportamento                                                           |
| --------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| "Limpar"              | `<button type="button">` secundário | User Story 6; anuncia "Simulação limpa"; foco no primeiro campo do modo |
| "Copiar resultado"    | `<button type="button">`            | research §12; ausente sem resultado válido                              |
| "Acrescentar cenário" | `<button type="button">`            | research §10                                                            |
| "Remover Cenário 3"   | `<button type="button">`            | research §10                                                            |
| Tema                  | `<button aria-pressed>`             | "Tema escuro"; research §13                                             |

## Resumo copiável

Texto simples, uma informação por linha, valores no formato da tela.

```text
LucroMarket — Quanto eu lucro
Marketplace: Mercado Livre
Preço de venda: R$ 129,90
Custo do produto: R$ 48,00
Comissão (16,00%): R$ 20,78
Tarifa fixa: R$ 4,00
Impostos (6,00%): R$ 7,79
Frete pago por você: R$ 12,00
Embalagem: R$ 3,50
Publicidade: R$ 5,00
Outros custos: R$ 0,00
Total de despesas: R$ 101,07
Lucro líquido estimado: R$ 28,83
Margem: 22,2%
Preço de equilíbrio: R$ 92,95
Valores ilustrativos; taxas informadas por você.
```

- Sem marketplace informado, a linha "Marketplace" sai.
- Prejuízo: "Prejuízo estimado: −R$ 5,00"; equilíbrio: "Resultado: sem lucro nem prejuízo".
- Equilíbrio ausente: a frase correspondente no lugar do valor.
- "Que preço cobrar": título "LucroMarket — Que preço cobrar", linha "Margem desejada:
  25,0%" depois de "Custo do produto", "Preço de venda sugerido: R$ 101,78" antes de
  "Total de despesas", "Margem efetiva" no lugar de "Margem".
- "Comparar marketplaces": título, "Preço de venda" e "Custo do produto" uma vez, um bloco
  por cenário ("Cenário 1 (Mercado Livre)" seguido das linhas de taxas e resultado),
  linha de classificação, linha final.
- Última linha: "Valores estimados; taxas informadas por você." (com `exemplo`: "Valores
  ilustrativos; taxas informadas por você.").

## Acessibilidade (verificada por axe e manualmente)

- Um `<h1>`; `<h2>` "Dados da venda" e "Resultado da venda"; `<h3>` nos cartões.
- Erros com `aria-invalid` e `aria-describedby`; região `aria-live` para erros (research §6)
  e `role="status"` para o resultado (§8) e para a cópia (§12).
- Lucro, equilíbrio e prejuízo diferenciados por rótulo e sinal, não só pela cor (UX-002).
- A barra é `aria-hidden`; a lista carrega a informação.
- Foco visível em todos os controles; ordem de foco igual à ordem visual; nada exige
  rolagem horizontal em 320 px; alvos ≥ 44 px no celular.
- `prefers-reduced-motion`: sem transições.
- Sem JavaScript: `<noscript>` com "A calculadora precisa de JavaScript ativado." (as
  páginas de texto funcionam).
