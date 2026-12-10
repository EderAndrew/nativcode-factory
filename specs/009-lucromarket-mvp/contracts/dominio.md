# Contrato — domínio do LucroMarket

Funções puras em `apps/lucromarket/web/src/domain/`, sem React nem APIs do navegador.
Unidades: centavos, pontos-base (taxas) e décimos de ponto (margem). Tipos em
[data-model.md](../data-model.md); justificativas em [research.md](../research.md) §3–§5.

## Aritmética (`inteiros.ts`)

| Função                         | Contrato                                                                  |
| ------------------------------ | ------------------------------------------------------------------------- |
| `dividirMeioParaCima(a, b)`    | `a ≥ 0`, `b > 0`, inteiros seguros; ⌊(2a + b) / 2b⌋ por quociente e resto |
| `dividirMeioLongeDoZero(a, b)` | `b > 0`; aplica a anterior ao módulo e devolve o sinal de `a`             |
| `dividirTeto(a, b)`            | `a ≥ 0`, `b > 0`; ⌈a / b⌉ por quociente e resto                           |
| `linha(preco, bp)`             | `dividirMeioParaCima(preco × bp, 10000)`                                  |

Nenhuma usa `/` de ponto flutuante para o resultado; todas lançam se um argumento não for
inteiro seguro (erro de programação, coberto por teste).

## Entrada (`entrada.ts`)

`interpretarDinheiro(texto, { minimoExclusivo?: 0 })`, `interpretarTaxa(texto)`,
`interpretarMargem(texto)` → `Interpretado`.

Códigos de erro e mensagens (texto em contracts/ui.md):

| Código       | Quando                                             |
| ------------ | -------------------------------------------------- |
| `simbolo`    | contém `R$`, `$` ou `%`                            |
| `negativo`   | começa com `-`                                     |
| `milhar`     | parece separador de milhar (`1.234`, `1.234,56`)   |
| `separador`  | mais de um separador decimal                       |
| `formato`    | qualquer caractere que não seja dígito, `,` ou `.` |
| `incompleto` | `1,` ou `,5`                                       |
| `casas`      | mais casas que o permitido (2; margem 1)           |
| `zero`       | 0 no preço de venda                                |
| `limite`     | acima do máximo (R$ 1.000.000,00; 99,99%; 99,9%)   |

Os 16 Cenários de entrada da spec são a tabela de teste.

## Cálculo (`calcular.ts`)

```ts
calcularLucro(precoCentavos: number, despesas: Despesas): ResultadoLucro
calcularPreco(custoProduto: number, despesas: Despesas, margemDecimos: number): ResultadoPreco
equilibrio(despesas: DespesasComProduto): Equilibrio
compararCenarios(preco: Interpretado, custo: Interpretado, cenarios: CenarioInterpretado[]): Comparacao
```

`Despesas` tem os valores já interpretados (opcionais vazios = 0): produto, tarifa fixa,
frete, embalagem, publicidade, outros (centavos), comissão e impostos (pontos-base).

### Regras

1. `F = produto + tarifaFixa + frete + embalagem + publicidade + outros`; `r = comissao +
impostos` (pontos-base).
2. `lucro(P) = P − F − linha(P, comissao) − linha(P, impostos)`.
3. **Equilíbrio**: `r ≥ 10000` → `impossivel`; `F = 0` → `custos-zerados`; se a cota
   inferior `(F − 1) × 10000 / (10000 − r)` passar de 100.000.000 → `acima-do-limite`
   (antes de qualquer busca, o que mantém `P × bp` abaixo de 2⁵³); senão
   `alto = dividirTeto((F + 1) × 10000, 10000 − r)`; descer `P` a partir de `alto`
   enquanto `lucro(P − 1) ≥ 0`; devolver o menor `P` alcançado. Pré-condição verificada em
   teste: `lucro(P) ≥ 0` para todo `P` em `[resultado, alto]`, e para `P > alto` pela
   cota de research §4.
4. **Preço sugerido**: `d = 10000 − r − 10 × margem` (folga em pontos-base; margem em
   décimos vale 10 pontos-base por décimo). `d ≤ 0` (soma ≥ 100%) → `percentuais-100`;
   `F = 0` → `custos-zerados`; cota inferior `(F − 1) × 10000 / d` acima de 100.000.000 →
   `acima-do-limite` (sem busca); senão `alto = dividirTeto((F + 1) × 10000, d)`; descer
   enquanto `1000 × lucro(P − 1) ≥ margem × (P − 1)`; se o resultado for maior que
   100.000.000 → `acima-do-limite`.
   **Faixa numérica**: `F ≤ 6 × 10⁸` (seis campos de até 10⁸); a cota inferior usa só
   `F × 10⁴ ≤ 6 × 10¹²`; a busca só roda com `alto ≤ 10⁸ + 20.002`, logo `P × bp ≤ 1,1 × 10¹²`,
   `|1000 × lucro| ≤ 7 × 10¹¹` e `margem × P ≤ 10¹¹`, todos abaixo de 2⁵³. Verificado em teste com os máximos.
5. **Margem exibida**: `dividirMeioLongeDoZero(lucro × 1000, P)` décimos de ponto.
6. **Estado**: sinal de `lucro` (RN-013).
7. **Comparação**: se preço ou custo não forem válidos, todos os cenários ficam
   `incompleto` ou `invalido` conforme os campos comuns; cada cenário com campo inválido
   é `invalido`; os demais são `ok`. Classificação só com todos `ok`: maior lucro; se o
   maior lucro for < 0, `menor-prejuizo`; mais de um cenário com o mesmo valor →
   `empate` ou `empate-prejuizo`. Com algum não `ok`: `pendente` com os números a corrigir.

### Garantias testadas

1. Os 15 Cenários de cálculo da spec, valor a valor.
2. Composição fecha ao centavo em qualquer entrada válida.
3. Equilíbrio e preço sugerido iguais à força bruta "menor P a partir do qual" numa janela
   de ±30.000 centavos, para 10.000 entradas aleatórias com semente fixa.
4. Margem exibida do preço sugerido ≥ margem desejada.
5. Margem 0% → preço sugerido = equilíbrio.
6. Nenhum resultado com `NaN`, `Infinity` ou inteiro inseguro em teste combinatório dos
   limites (0, 1, máximo − 1, máximo em cada campo).
7. Classificação: E, E2, E3, cenário inválido, três cenários com empate dos três.

## Formatação (`formatar.ts`)

| Função                 | Exemplo                                                     |
| ---------------------- | ----------------------------------------------------------- |
| `reais(centavos)`      | `R$ 1.234,56`; negativos `−R$ 5,00` (sinal de menos U+2212) |
| `reaisDespesa(c)`      | `− R$ 68,50` (linhas de despesa da composição)              |
| `porcentagem(decimos)` | `22,2%`, `−10,0%`, `0,0%`, `−79.930,0%` (milhar com ponto)  |

Sem `Intl.NumberFormat` para não depender do ICU do navegador nos números (resultado
idêntico em qualquer motor, NFR-005); separador de milhar `.` montado à mão.

## Resumo (`resumo.ts`)

`textoResumo(modo, estado, resultado, exemplo)` → `string` | `null` (sem resultado
válido). Formato em contracts/ui.md, "Resumo copiável".

## Sinal (`sinal.ts`)

`deveEnviarSinal({ modo, resultadoValido, exemplo, sinalEnviado })` → `boolean`: `true`
só com `resultadoValido && !exemplo && !sinalEnviado`. O envio fica em `src/lib/sinal.ts`
(research §17).
