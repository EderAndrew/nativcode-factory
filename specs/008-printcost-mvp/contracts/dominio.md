# Contrato — domínio (funções puras)

Módulos em `apps/printcost/web/src/domain/`, sem React nem DOM, testados com Vitest. Nomes
indicativos; o que importa são as garantias.

## Frações (`fracao.ts`)

`Fracao = { n: bigint; d: bigint }`, sempre reduzida, `d > 0`.

| Função                            | Garantia                                                           |
| --------------------------------- | ------------------------------------------------------------------ |
| `fracao(n, d)`                    | Reduz e normaliza o sinal; `d = 0` lança erro (nunca chega da UI)  |
| `somar`, `multiplicar`, `dividir` | Exatas                                                             |
| `arredondar(f, casas)`            | Meio para cima, para `f ≥ 0`; devolve inteiro na escala `10^casas` |
| `tetoCentavos(f)`                 | Menor inteiro de centavos ≥ `f`                                    |

## Entrada (`entrada.ts`)

`interpretar(texto, regra) → Interpretado`

- `regra`: `{ casas, minimo: { valor, inclusivo }, maximo, inteiro? }` por campo (tabela
  da research §4).
- Ordem de verificação e códigos: `vazio`, `negativo`, `milhar`, `separadores`,
  `nao-numerico`, `incompleto`, `casas`, `minimo`, `maximo`, válido.
- Nunca converte inválido em zero; nunca reescreve o texto.
- Cenários E1–E15 da spec como tabela de testes, mais cada limite em ±1 unidade da última
  casa.

## Cálculo (`calcular.ts`)

`calcular(entradas: EntradasInterpretadas) → Resultado` (data-model.md)

Garantias:

1. Cenários C1–C13 da spec reproduzidos exatamente (centavos, kWh, preço, taxas, lucro,
   margem efetiva, estados dos componentes).
2. Nenhum arredondamento antes de `C`; `C = arredondar(total exato, 2)`.
3. Com preço: `C + taxas + lucro = P` exatamente; `P` é o menor valor em centavos com
   `P × (1 − M − T) ≥ C`; `lucro ≥ 0`.
4. `C = 0` → `venda.motivo = "custo-zero"`; nunca preço R$ 0,00; sem margem efetiva.
5. `M + T ≥ 100` → `"soma-100"`; `P` acima de R$ 100.000.000,00 →
   `"preco-acima-limite"`.
6. Margem vazia → `"margem-vazia"` com o custo disponível; margem 0 → `semLucro = true`.
7. Desgaste desabilitado: seus campos não são lidos (nem validados).
8. Tempo só é exigido (e validado) quando energia tem algum dado ou desgaste está
   habilitado; tempo 0 h 0 min com energia/desgaste em uso → campos inválidos.
9. Um campo de tempo vazio vale 0 quando o outro está preenchido.
10. Nenhum resultado `NaN`, infinito ou negativo para qualquer entrada (teste
    combinatório com valores válidos, vazios e inválidos em todos os campos).
11. Participações: inteiros meio para cima sobre os exatos; só com `C > 0`.

## Formatação (`formatar.ts`)

| Função                   | Exemplo                                                                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `moeda(centavos)`        | `R$ 1.234,56` (`Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`, espaço normal no lugar do não separável só no texto copiado) |
| `percentual(centesimos)` | `30,01%`                                                                                                                                          |
| `kwh(centesimos)`        | `0,75 kWh`                                                                                                                                        |
| `tempo(horas, minutos)`  | `5 h 30 min`, `45 min`, `30 h`                                                                                                                    |
| `gramas(fracao)`         | `80,5 g`, `1.250 g`                                                                                                                               |

## Resumo (`resumo.ts`)

`textoResumo(resultado, entradas) → string | null` — formato em contracts/ui.md; `null`
quando não há custo total.

## Configurações (`configuracoes.ts`)

| Função                       | Garantia                                                                                                                                |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `lerConfiguracoes(bruto)`    | `string \| null` → configurações válidas ou `null` (descartar); nunca lança; ignora chaves desconhecidas e `__proto__`; > 2 KB → `null` |
| `serializarConfiguracoes(e)` | JSON da versão 1 só com textos válidos                                                                                                  |

## Sinal (`sinal.ts`)

`deveEnviarSinal(resultado, controle) → boolean`: verdadeiro só se `custo.tipo = "ok"`,
`custo.centavos > 0`, `exemplo = false` e `sinalEnviado = false`. O envio em si
(`fetch`, research §17) fica em `src/lib/sinal.ts`, fora do domínio.
