# Contrato da interface — 002 Precifica MVP

Contrato observável da página única (`/`), usado pelos testes E2E e pela revisão de
acessibilidade. Os nomes acessíveis e os textos abaixo são o contrato; o layout visual
segue a identidade definida no [plan.md](../plan.md). Guia de referência:
Google modern-web-guidance (`forms`, `validate-input-after-interaction`,
`accessible-error-announcement`, `copy-button`).

## Documento

- `<html lang="pt-BR">`; `<title>`: "Precifica — calcule o preço de venda do seu produto";
  `<meta name="description">`: "Calcule grátis o preço de venda sugerido a partir dos
  custos, da margem de lucro e das taxas sobre a venda. Sem cadastro."
- `<meta name="viewport" content="width=device-width">` e
  `<meta name="text-scale" content="scale">`.
- Favicon próprio (SVG). Nenhum recurso de outra origem (fontes, scripts, imagens,
  analytics).

## Estrutura e nomes acessíveis

| Região         | Elemento                                 | Nome acessível / conteúdo                                                                               |
| -------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Cabeçalho      | `<header>` com `<h1>`                    | barra com a marca do Precifica e "Calculadora de preço"; "Precifica" + slogan "Venda pelo preço certo." |
| Formulário     | `<form>` sem envio (`onSubmit` impedido) | nome via `aria-labelledby` = título "Dados do produto"                                                  |
| Custos         | `<fieldset>` + `<legend>`                | "Custos de uma unidade"; dica sobre "outros custos" (rateio)                                            |
| Margem e taxas | `<fieldset>` + `<legend>`                | "Margem e taxas sobre a venda"                                                                          |
| Resultado      | `<section>` com `<h2>`                   | "Resultado"                                                                                             |
| Ações          | botões `type="button"`                   | "Copiar resultado", "Limpar campos"                                                                     |
| Rodapé         | `<footer>`                               | produto, "Uma ferramenta NativCode", metodologia, aviso de estimativa                                   |

## Campos

Todos: `<label for>` visível acima do campo, dica (quando houver) **abaixo** do campo e
ligada por `aria-describedby`, `type="text"`, `inputmode="decimal"`, `autocomplete="off"`,
`enterkeyhint="next"` (o último, `done`), unidade visual "R$" (à esquerda) ou "%" (à
direita) dentro da caixa, fora do texto digitado (`aria-hidden`). Placeholder de exemplo de
formato: "0,00" nos custos e "0" nos percentuais; ele não substitui rótulo nem dica, e o
campo continua vazio (a margem vazia segue exigindo preenchimento, FR-025). Revisão de
layout de 2026-12-03, decisão do responsável.

| `id`            | Rótulo                                   | Dica                                                                                                                      |
| --------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `materia-prima` | "Matéria-prima ou custo de aquisição"    | —                                                                                                                         |
| `embalagem`     | "Embalagem"                              | —                                                                                                                         |
| `mao-de-obra`   | "Mão de obra"                            | —                                                                                                                         |
| `outros-custos` | "Outros custos"                          | "Inclua aqui a parte de custos fixos (como energia ou aluguel) e cobranças de valor fixo por venda."                      |
| `margem`        | "Margem de lucro desejada (obrigatório)" | "Percentual do preço de venda que fica como lucro. Margem de 20% sobre R$ 100,00 de custo dá R$ 125,00, e não R$ 120,00." |
| `taxas`         | "Taxas sobre a venda"                    | "Some os percentuais cobrados sobre o preço: cartão, comissões, tributos."                                                |

Custo total exibido abaixo dos custos ("Custo total: R$ 100,00"), atualizado a cada mudança
válida.

## Mensagens de erro de campo

Exibidas abaixo do campo, com ícone de texto alternativo "Erro", borda alterada e
`aria-invalid="true"`; incluídas no `aria-describedby` **só enquanto visíveis**. Aparecem no
`blur` ou após 1.000 ms sem digitação; somem quando o valor fica válido.

| Situação         | Texto                                                                                        |
| ---------------- | -------------------------------------------------------------------------------------------- |
| `muito-longo`    | "Valor muito longo. Confira o número digitado."                                              |
| `negativo`       | "Informe um valor igual ou maior que zero."                                                  |
| `separadores`    | "Use só um separador decimal (vírgula ou ponto), sem separador de milhar. Exemplo: 1234,56." |
| `nao-numerico`   | "Digite apenas números, com vírgula ou ponto antes dos centavos. Exemplo: 10,50."            |
| `casas`          | "Use no máximo 2 casas decimais."                                                            |
| `limite` (custo) | "O valor máximo por custo é R$ 1.000.000,00."                                                |
| `limite` (%)     | "Informe um percentual menor que 100%."                                                      |

Um único `aria-live="polite"` (visualmente oculto) anuncia "<rótulo>: <mensagem>" 500 ms
depois do `blur` que revelou o erro.

## Área de resultado

Estados (data-model.md, `PricingResult`) e o que aparece:

| Estado                  | Conteúdo visível                                                                                                                                                                                                                                          |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aguardando-custo`      | "Informe pelo menos um custo maior que zero para ver o preço sugerido."                                                                                                                                                                                   |
| `aguardando-margem`     | "Informe a margem de lucro desejada (pode ser 0%) para ver o preço sugerido."                                                                                                                                                                             |
| `corrigir-campos`       | "Corrija os campos indicados para ver o preço sugerido."                                                                                                                                                                                                  |
| `percentuais-invalidos` | "A soma da margem e das taxas precisa ser menor que 100%. Hoje ela é de 100,00%."                                                                                                                                                                         |
| `acima-do-limite`       | "O preço calculado passa de R$ 100.000.000,00. Revise os valores informados."                                                                                                                                                                             |
| `ok`                    | preço sugerido em destaque; custo total; taxas estimadas; lucro estimado; margem efetiva; aviso "Estimativa baseada nos valores informados. Não é lucro líquido contábil."; com margem 0% informada, a nota "Você optou por não incluir margem de lucro." |

- Nenhum estado diferente de `ok` mostra valor monetário como recomendação (nem R$ 0,00).
  Fora do `ok`, o card mostra o rótulo "Preço sugerido" e um traço "—", sem "R$", ambos
  decorativos (`aria-hidden`).
- Selo de estado, decorativo (`aria-hidden`), porque repete o preço ou a orientação:
  "Preço calculado" (`ok`), "Aguardando dados" (`aguardando-custo`, `aguardando-margem`),
  "Revise os valores" (demais estados).
- `role="status"` próprio, visualmente oculto, anuncia após 1.000 ms sem mudança e só se o
  texto mudou: "Preço sugerido: R$ 166,67" ou a mensagem do estado.
- _Proposta_ (só se a revisão de design confirmar ganho de compreensão): barra horizontal
  com a proporção custo | taxas | lucro, decorativa (`aria-hidden`), com os mesmos valores
  em texto ao lado.
- "Como calculamos" (`<details>`): fórmula `Preço = Custo ÷ (1 − (Margem + Taxas) ÷ 100)`,
  explicação de margem × acréscimo sobre o custo e arredondamento para cima ao centavo.

## Ações

- **Copiar resultado**: visível e habilitado só no estado `ok` (fora dele, não é
  renderizado). Ao acionar: `navigator.clipboard.writeText(texto)`; mensagem num
  `role="status"` ao lado do botão: "Resultado copiado." ou "Não foi possível copiar.
  Copie o texto abaixo."; a mensagem some em 4 s. Na falha, aparece um `<textarea readonly>`
  rotulado "Texto do resultado" com o [texto copiado](copy-text.md), selecionado e com
  foco. O botão nunca é desabilitado durante a mensagem.
- **Limpar campos**: sempre visível; volta ao estado inicial (data-model.md, `limpar`) e
  move o foco para "Matéria-prima ou custo de aquisição". Sem confirmação.

## Teclado e foco

- Ordem de tabulação = ordem visual: campos de custo, margem, taxas, "Como calculamos",
  copiar, limpar.
- Foco visível em todos os controles (contorno ≥ 2 px, contraste ≥ 3:1).
- Nenhuma função depende de mouse ou de hover.

## Layout

- Sem rolagem horizontal de 320 px de largura em diante; zoom de texto até 200% sem perda
  de conteúdo.
- Alvos de toque com altura mínima de 48 px.
