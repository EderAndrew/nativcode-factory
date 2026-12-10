# Data Model — 009 LucroMarket MVP

Modelo do estado da página e dos resultados. Nada é persistido além do tema
(`lucromarket-tema`); não há servidor nem banco. Unidades internas: **centavos** (inteiro),
**pontos-base** para percentuais de taxa (16,5% = 1650) e **décimos de ponto** para margem
(25,0% = 250). Regras em [spec.md](spec.md) (RN-001 a RN-014) e algoritmos em
[contracts/dominio.md](contracts/dominio.md).

## Estado da página (`EstadoPagina`, reducer)

| Campo           | Tipo                               | Observação                                                         |
| --------------- | ---------------------------------- | ------------------------------------------------------------------ |
| `modo`          | `"lucro" \| "preco" \| "comparar"` | inicia em `"lucro"`; "Limpar" não muda                             |
| `exemplo`       | `boolean`                          | `true` no carregamento; `false` em qualquer `input` ou em "Limpar" |
| `precoVenda`    | `string`                           | texto digitado; comum a "lucro" e "comparar"                       |
| `custoProduto`  | `string`                           | comum aos três modos                                               |
| `cenarios`      | `[Cenario, Cenario, Cenario]`      | o índice 0 é a simulação de "lucro" e "preco" e o Cenário 1        |
| `terceiroAtivo` | `boolean`                          | 3º cenário exibido na comparação                                   |
| `margem`        | `string`                           | só "preco"                                                         |
| `tocados`       | `Set<IdCampo>`                     | controla quando mostrar a mensagem do campo                        |
| `sinalEnviado`  | `boolean`                          | no máximo um sinal por carregamento                                |

### Cenario

| Campo         | Tipo                                                                                    |
| ------------- | --------------------------------------------------------------------------------------- |
| `marketplace` | `"" \| "mercado-livre" \| "shopee" \| "amazon" \| "magalu" \| "tiktok-shop" \| "outro"` |
| `comissao`    | `string` (%)                                                                            |
| `tarifaFixa`  | `string` (R$)                                                                           |
| `impostos`    | `string` (%)                                                                            |
| `frete`       | `string` (R$)                                                                           |
| `embalagem`   | `string` (R$)                                                                           |
| `publicidade` | `string` (R$)                                                                           |
| `outros`      | `string` (R$)                                                                           |

`""` em `marketplace` é "Não informado". Rótulos: Mercado Livre, Shopee, Amazon, Magalu,
TikTok Shop, Outro.

### Transições

| Ação                   | Efeito                                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------ |
| `editar(campo, texto)` | grava o texto; `exemplo = false`                                                                       |
| `sair(campo)`          | marca o campo como tocado                                                                              |
| `trocarModo(modo)`     | muda `modo`; nenhum valor é apagado                                                                    |
| `acrescentarCenario`   | `terceiroAtivo = true` com o Cenário 3 vazio                                                           |
| `removerCenario`       | `terceiroAtivo = false`; Cenário 3 esvaziado                                                           |
| `limpar`               | todos os textos vazios, marketplaces `""`, `terceiroAtivo = false`, `tocados` vazio, `exemplo = false` |
| `sinalEnviado`         | `sinalEnviado = true`                                                                                  |

Estado inicial = Cenário REF da spec: `precoVenda "129,90"`, `custoProduto "48,00"`,
Cenário 1 `mercado-livre`, `"16,00"`, `"4,00"`, `"6,00"`, `"12,00"`, `"3,50"`, `"5,00"`,
`"0,00"`; Cenários 2 e 3 vazios; `margem ""`; `exemplo = true`.

## Valores interpretados

`interpretar(texto, regra)` → `{ tipo: "vazio" } | { tipo: "valido", valor: number } |
{ tipo: "invalido", erro: CodigoErro }`, com as regras de research §5 por campo.

## Resultados

### ResultadoLucro (modo "lucro" e cada cenário da comparação)

| Campo                | Tipo                                                                                                                 |
| -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `preco`              | centavos                                                                                                             |
| `linhaComissao`      | centavos (arredondada por linha)                                                                                     |
| `linhaImpostos`      | centavos                                                                                                             |
| `custosOperacionais` | centavos (produto + frete + embalagem + publicidade + outros)                                                        |
| `taxasPlataforma`    | centavos (linhaComissao + tarifa fixa)                                                                               |
| `impostos`           | centavos (= linhaImpostos)                                                                                           |
| `totalDespesas`      | centavos                                                                                                             |
| `lucro`              | centavos (pode ser negativo)                                                                                         |
| `estado`             | `"lucro" \| "equilibrio" \| "prejuizo"` (RN-013)                                                                     |
| `margemDecimos`      | inteiro (décimos de ponto, arredondado longe do zero)                                                                |
| `equilibrio`         | `{ tipo: "preco", centavos } \| { tipo: "custos-zerados" } \| { tipo: "impossivel" } \| { tipo: "acima-do-limite" }` |
| `itens`              | os valores de cada campo, para a lista expansível e o resumo                                                         |

Invariantes: `custosOperacionais + taxasPlataforma + impostos = totalDespesas`;
`preco − totalDespesas = lucro`.

### ResultadoPreco (modo "preco")

`{ tipo: "ok", preco: centavos, resultado: ResultadoLucro }` ou
`{ tipo: "sem-preco", motivo: "percentuais-100" | "custos-zerados" | "acima-do-limite" }`.

Invariantes de `ok`: `1000 × lucro ≥ margem × preco`, e para todo preço maior também;
`preco ≤ 100.000.000`.

### Comparacao

`{ cenarios: ResultadoCenario[], classificacao }`, em que cada `ResultadoCenario` é
`{ numero, marketplace, tipo: "ok", resultado: ResultadoLucro, totalTaxas }` (totalTaxas =
taxasPlataforma + impostos) ou `{ numero, marketplace, tipo: "incompleto" | "invalido" }`;
`classificacao` é `{ tipo: "maior-lucro", numeros: [n] } | { tipo: "empate", numeros } |
{ tipo: "menor-prejuizo", numeros: [n] } | { tipo: "empate-prejuizo", numeros } |
{ tipo: "pendente", numeros: [cenários a corrigir] } | { tipo: "comuns", estado: "vazio" |
"invalido" }` (preço de venda ou custo do produto vazio ou inválido).

### Estado da área de resultado (por modo)

| Situação                           | Exibição                                                     |
| ---------------------------------- | ------------------------------------------------------------ |
| obrigatório vazio, nenhum inválido | orientação ("Informe o preço de venda e o custo do produto") |
| algum campo exibido inválido       | "Corrija os campos indicados", sem números                   |
| válido                             | resultado completo                                           |
| "preco" sem preço                  | motivo (D, I ou J), sem números de preço                     |
