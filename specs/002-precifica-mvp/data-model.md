# Data Model — 002 Precifica MVP

Não há persistência, servidor nem identidade de usuário. Os "dados" existem só na memória
da página enquanto ela está aberta (NFR-022). Este modelo descreve os valores, suas
validações e os estados da tela.

## Unidades

| Grandeza   | Representação interna                                    | Exemplo                 |
| ---------- | -------------------------------------------------------- | ----------------------- |
| Dinheiro   | inteiro em **centavos** (`bigint`)                       | R$ 1.234,56 → `123456n` |
| Percentual | inteiro em **centésimos de ponto percentual** (`bigint`) | 30,02% → `3002n`        |

## Entidades

### Entrada bruta (`RawInputs`)

Texto exatamente como digitado, um por campo. Nunca é reescrito pela aplicação.

| Campo          | Tipo de valor | Vazio vale | Obrigatório                      |
| -------------- | ------------- | ---------- | -------------------------------- |
| `materiaPrima` | monetário     | 0          | não                              |
| `embalagem`    | monetário     | 0          | não                              |
| `maoDeObra`    | monetário     | 0          | não                              |
| `outrosCustos` | monetário     | 0          | não                              |
| `margem`       | percentual    | —          | **sim** (vazio impede o cálculo) |
| `taxas`        | percentual    | 0          | não                              |

### Resultado da interpretação de um campo (`FieldParse`)

Para cada campo, uma das situações abaixo (ordem de verificação, RN-015):

| Situação       | Condição (após remover espaços nas pontas)                  | Mensagem (resumo)                                                             |
| -------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `vazio`        | texto vazio                                                 | — (custos/taxas: vale 0; margem: orientação, não erro)                        |
| `muito-longo`  | mais de 20 caracteres                                       | "Valor muito longo."                                                          |
| `negativo`     | começa com `-`                                              | "Informe um valor igual ou maior que zero."                                   |
| `separadores`  | mais de um `.`/`,`                                          | "Use só um separador decimal (vírgula ou ponto), sem separador de milhar."    |
| `nao-numerico` | não segue `dígitos[separador dígitos]` (inclui `1,` e `,5`) | "Digite apenas números, com vírgula ou ponto para os centavos."               |
| `casas`        | mais de 2 dígitos após o separador                          | "Use no máximo 2 casas decimais."                                             |
| `limite`       | custo > R$ 1.000.000,00; percentual ≥ 100                   | "O valor máximo é R$ 1.000.000,00." / "Informe um percentual menor que 100%." |
| `valido`       | demais casos                                                | —                                                                             |

O texto exato das mensagens está em [contracts/ui.md](contracts/ui.md).

### Entradas válidas (`PricingInput`)

Produzidas só quando todos os campos são `valido` ou `vazio` (com a margem preenchida):

- `custos`: os 4 custos em centavos (≥ 0);
- `custoTotal` (C): soma dos 4;
- `margem` (M) e `taxas` (T): centésimos de ponto percentual, 0–9999;
- `margemInformadaZero`: `true` quando a margem digitada vale 0 (FR-025).

### Resultado do cálculo (`PricingResult`)

União discriminada; exatamente um dos estados:

| Estado                  | Quando                                  | Conteúdo                                                 |
| ----------------------- | --------------------------------------- | -------------------------------------------------------- |
| `aguardando-custo`      | todos os campos válidos/vazios e C = 0  | orientação do Cenário 7                                  |
| `aguardando-margem`     | C > 0 e margem vazia (sem outros erros) | orientação do Cenário 9                                  |
| `corrigir-campos`       | algum campo inválido ou incompleto      | "Corrija os campos indicados" (FR-026)                   |
| `percentuais-invalidos` | M + T ≥ 100%                            | mensagem da RN-004 (Cenário 5)                           |
| `acima-do-limite`       | P > R$ 100.000.000,00                   | mensagem do FR-022                                       |
| `ok`                    | demais casos                            | P, C, Taxas, Lucro, margem efetiva, `semMargem` (FR-025) |

Prioridade quando mais de uma condição vale: `corrigir-campos` > `percentuais-invalidos` >
`aguardando-custo` > `aguardando-margem` > `acima-do-limite` > `ok`.

Invariantes do estado `ok` (testados):

- `P × (10000 − M − T) ≥ C × 10000` e `(P − 1) × (10000 − M − T) < C × 10000` (P é o menor
  centavo que atinge a margem; FR-007);
- `C + Taxas + Lucro = P` (FR-009);
- `Lucro ≥ 0`;
- `P ≤ 10.000.000.000` centavos.

### Texto do resultado (`CopyText`)

Derivado de um `PricingResult` em estado `ok` e da margem desejada. Formato fixo em
[contracts/copy-text.md](contracts/copy-text.md). Não existe para outros estados.

## Estado da interface

| Estado por campo  | Valores  | Transições                                                                        |
| ----------------- | -------- | --------------------------------------------------------------------------------- |
| `texto`           | string   | `digitar` altera; `limpar` volta a `""`                                           |
| `podeMostrarErro` | booleano | vira `true` no `blur` ou após 1.000 ms sem digitação; volta a `false` em `limpar` |

Erro visível de um campo = `podeMostrarErro && situação ∉ {valido, vazio}`. Ao corrigir o
valor, o erro some na hora, porque a situação passa a `valido`.

| Estado da página     | Valores                       | Transições                                                                               |
| -------------------- | ----------------------------- | ---------------------------------------------------------------------------------------- |
| `copia`              | `ociosa`, `copiada`, `falhou` | `copiar` → `copiada`/`falhou`; após 4 s ou `limpar` → `ociosa`                           |
| `textoManualVisivel` | booleano                      | `true` quando a cópia falha; `false` em `limpar` ou quando o resultado deixa de ser `ok` |

`limpar` (RN-012): todos os `texto` = `""`, todos os `podeMostrarErro` = `false`,
`copia` = `ociosa`, `textoManualVisivel` = `false`, mensagens anunciadas limpas e foco no
primeiro campo.
