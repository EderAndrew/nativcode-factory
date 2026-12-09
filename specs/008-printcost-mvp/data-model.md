# Data Model — 008 PrintCost MVP

Tudo vive no navegador. Nenhuma entidade vai para servidor; só `Configuracoes` (com a
opção ativada) e `PreferenciaTema` são guardadas no dispositivo. Números em frações
exatas de `bigint` (research §3).

## Campo (texto digitado)

| Atributo | Tipo      | Regra                                                           |
| -------- | --------- | --------------------------------------------------------------- |
| `texto`  | `string`  | Como digitado; nunca reescrito                                  |
| `tocado` | `boolean` | Verdadeiro depois do primeiro `blur` ou de 1.000 ms sem digitar |

Interpretação (`interpretar(texto, regra)`, contracts/dominio.md) devolve
`{ estado: "vazio" }`, `{ estado: "valido", valor: Fracao }` ou
`{ estado: "invalido", erro: CodigoErro }`.

## EstadoCalculadora (`useReducer`)

| Grupo         | Campos                                                                                                  | Persistível |
| ------------- | ------------------------------------------------------------------------------------------------------- | ----------- |
| Configurações | `precoRolo`, `pesoRolo`, `potencia`, `tarifa`, `valorImpressora`, `vidaUtil`, `desgasteAtivo` (boolean) | sim         |
| Impressão     | `consumo`, `horas`, `minutos`, `maoDeObra`, `embalagem`, `outros`, `margem`, `taxas`                    | não         |
| Controle      | `exemplo` (boolean), `lembrar` (boolean), `armazenamentoDisponivel` (boolean), `sinalEnviado` (boolean) | não         |

Transições:

```text
inicial ──(abertura: lê configurações)──> preenchido parcialmente
qualquer ──"Ver um exemplo"──> exemplo (Cenário C1; exemplo=true; sem gravação)
exemplo ──"Nova impressão" | "Sair do exemplo"──> configurações do armazenamento (ou vazias), impressão vazia, exemplo=false
qualquer ──"Nova impressão"──> impressão vazia; configurações mantidas
qualquer ──"Restaurar tudo" (confirmado)──> tudo vazio; desgasteAtivo=false; lembrar=false; chave removida
lembrar false→true ──> grava configurações válidas atuais
lembrar true→false ──> remove a chave
sinalEnviado false→true ──(primeiro custo total > 0 com exemplo=false)──> permanece até recarregar
```

## Componente (derivado)

| Atributo       | Tipo                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| `id`           | `"material" \| "energia" \| "desgaste" \| "adicionais"`                                                |
| `estado`       | `"considerado" \| "nao-considerado" \| "invalido"`                                                     |
| `motivo`       | `"vazio" \| "incompleto" \| "desabilitado"` (só em não considerado), com a lista dos campos que faltam |
| `exato`        | `Fracao` (só em considerado)                                                                           |
| `centavos`     | `bigint` (exibição, meio para cima)                                                                    |
| `kwh`          | `Fracao` e centésimos (só energia)                                                                     |
| `participacao` | inteiro 0–100 (só com custo total > 0)                                                                 |

Material nunca é "não considerado": vazio bloqueia o custo total (orientação).
Adicionais são sempre considerados (vazios valem zero) quando válidos.

## Resultado (derivado, nunca guardado)

| Atributo      | Tipo                                                                                                                                                                                                                                |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `componentes` | `Componente[4]`                                                                                                                                                                                                                     |
| `custo`       | `{ tipo: "ok", centavos }` ou `{ tipo: "bloqueado", motivo: "faltam-dados-material" \| "campos-invalidos" }`                                                                                                                        |
| `venda`       | `{ tipo: "ok", preco, taxas, lucro, margemEfetiva, semLucro: boolean }` ou `{ tipo: "sem-preco", motivo: "custo-indisponivel" \| "custo-zero" \| "margem-vazia" \| "percentuais-invalidos" \| "soma-100" \| "preco-acima-limite" }` |
| `tempoHoras`  | `Fracao \| null`                                                                                                                                                                                                                    |

Prioridade da orientação (FR-018): faltam dados do material → campos inválidos → custo
zero → margem vazia/percentuais. `semLucro` = margem informada 0%.

## Configuracoes (armazenamento, chave `printcost-configuracoes`)

```json
{
  "versao": 1,
  "campos": {
    "precoRolo": "100",
    "pesoRolo": "1000",
    "potencia": "150",
    "tarifa": "0,812345",
    "valorImpressora": "2500",
    "vidaUtil": "5000"
  },
  "desgaste": true
}
```

- Só chaves conhecidas são lidas; cada texto passa por `interpretar` com a regra do
  campo; campo ausente ou texto vazio → o campo fica vazio. Se o JSON não for objeto,
  `versao` não for `1`, `desgaste` não for booleano ou qualquer texto for inválido, a
  chave inteira é removida e nada é aplicado (research §11; User Story 4, cenário 6).
- Gravado só com `lembrar = true`, `exemplo = false` e, por campo, só texto válido (um
  campo inválido mantém o último texto válido gravado; um campo vazio é gravado vazio).
- Tamanho máximo lido: 2 KB (acima disso, descartado).

## PreferenciaTema (chave `printcost-tema`)

`"light"` ou `"dark"`; ausente = claro (Clarifications 2026-12-09: o claro é o padrão,
sem seguir o sistema; só o escuro é gravado). Qualquer outro valor é ignorado.

## ResumoCopiavel (derivado)

Texto simples gerado de `Resultado` + entradas (contracts/ui.md, "Resumo copiável").
Existe só quando `custo.tipo = "ok"`.

## SinalCalculo

Sem dados: só o fato de o pedido `GET /uso/calculo` ter sido feito neste carregamento
(`sinalEnviado`). No servidor, uma linha do registro sem IP (contracts/publicacao.md).
