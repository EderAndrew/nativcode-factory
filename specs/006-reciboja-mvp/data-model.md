# Data Model — 006 ReciboJá MVP

Tudo existe só na memória da página, exceto a preferência de tema. Nenhuma entidade é
enviada, gravada no endereço ou no armazenamento (FR-088).

## Estado do formulário (`EstadoFormulario`)

Texto bruto de cada campo, como digitado, mais o controle de exibição de erros.

| Campo               | Tipo                   | Obrigatório | Inicial    | Regras (spec / research)                                 |
| ------------------- | ---------------------- | ----------- | ---------- | -------------------------------------------------------- |
| `emitenteNome`      | texto                  | sim         | `""`       | 1–120 caracteres após remover espaços (FR-001, §8)       |
| `emitenteDocumento` | texto                  | não         | `""`       | CPF ou CNPJ válido quando preenchido (FR-002–FR-004, §7) |
| `pagadorNome`       | texto                  | sim         | `""`       | igual a `emitenteNome` (FR-006)                          |
| `pagadorDocumento`  | texto                  | não         | `""`       | igual a `emitenteDocumento` (FR-007–FR-009)              |
| `valor`             | texto                  | sim         | `""`       | "Regras de entrada monetária" (FR-010–FR-012)            |
| `formaPagamento`    | `FormaPagamento \| ""` | sim         | `""`       | uma das 8 opções (FR-015, FR-081)                        |
| `formaOutros`       | texto                  | se "outros" | `""`       | 1–40 caracteres (FR-081, E13)                            |
| `descricao`         | texto multilinha       | sim         | `""`       | 1–300 caracteres, até 6 linhas (FR-014, E12)             |
| `data`              | `AAAA-MM-DD`           | sim         | hoje local | data real, 1900-01-01 ≤ data ≤ hoje (FR-016–FR-019, §9)  |
| `cidade`            | texto                  | sim         | `""`       | 1–60 caracteres (FR-020)                                 |
| `uf`                | `UF \| ""`             | sim         | `""`       | uma das 27 siglas (FR-020)                               |
| `numero`            | texto                  | não         | `""`       | até 20 caracteres, zeros preservados (FR-021, E16)       |
| `logotipo`          | `Logotipo \| null`     | não         | `null`     | ver Logotipo                                             |
| `tocados`           | conjunto de campos     | —           | vazio      | campo entra ao sair dele depois de editar (FR-083)       |
| `tentouGerar`       | booleano               | —           | `false`    | `true` ao pedir PDF/impressão: mostra todos os erros     |

Regras comuns a todos os textos: remover espaços nas pontas (só espaços = vazio,
FR-085); remover caracteres de controle, exceto quebra de linha em `descricao` (E11);
recusar caracteres fora do conjunto da fonte do documento (E20, research §3).

**Estado inicial** (FR-064, FR-068): todos os textos vazios, `data` = hoje, sem
logotipo. "Formulário no estado inicial" = igual a esse estado (data igual a hoje).

## Resultado da interpretação (`Campo<T>`)

Cada campo interpretado devolve um destes:

- `{ situacao: "vazio" }` — vazio (erro só se obrigatório);
- `{ situacao: "valido", valor: T }`;
- `{ situacao: "invalido", erro: TipoErro }`.

`TipoErro` por campo (mensagens em contracts/ui.md): `obrigatorio`, `muito-longo`,
`caractere-nao-suportado`, `valor-formato`, `valor-zero`, `valor-casas`,
`valor-ambiguo`, `valor-limite`, `documento-tamanho`, `documento-digitos`,
`data-invalida`, `data-futura`, `data-antiga`, `linhas-demais`.

## Valor (`Centavos`)

Inteiro de 1 a 99.999.999.999 centavos (`bigint`). Derivados:
`valorFormatado` (`R$ 1.234,56`) e `valorPorExtenso` ("Mil duzentos e trinta e quatro
reais e cinquenta e seis centavos"). Os dois são funções do mesmo `Centavos`; nunca são
digitados (FR-025, FR-026).

## Documento (`DocumentoPessoa`)

- `tipo`: `cpf` | `cnpj`.
- `normalizado`: 11 dígitos (CPF) ou 12 alfanuméricos maiúsculos + 2 dígitos (CNPJ).
- `formatado`: `000.000.000-00` ou `AA.AAA.AAA/AAAA-00`.

## Forma de pagamento (`FormaPagamento`)

`pix` "Pix" · `dinheiro` "Dinheiro" · `cartao-credito` "Cartão de crédito" ·
`cartao-debito` "Cartão de débito" · `transferencia` "Transferência bancária" ·
`boleto` "Boleto bancário" · `cheque` "Cheque" · `outros` (rótulo = `formaOutros`).

## Logotipo (`Logotipo`)

| Campo     | Descrição                                              |
| --------- | ------------------------------------------------------ |
| `dataUrl` | PNG reencodado, lado maior ≤ 1000 px (research §4)     |
| `largura` | px do PNG                                              |
| `altura`  | px do PNG                                              |
| `nome`    | nome do arquivo original, só para exibição no controle |

Transições: `null` → selecionar válido → `Logotipo`; `Logotipo` → selecionar válido →
novo `Logotipo` (o anterior é descartado); selecionar inválido → mantém o estado e mostra
`ErroLogotipo` (`formato`, `tamanho`, `dimensoes`, `corrompido`); remover ou limpar →
`null`.

## Recibo (`Recibo`)

Existe quando todos os obrigatórios são válidos:

```text
Recibo {
  emitente: { nome, documento?: DocumentoPessoa }
  pagador:  { nome, documento?: DocumentoPessoa }
  valor: Centavos
  forma: { codigo: FormaPagamento, rotulo }
  descricao: string           // com quebras de linha
  data: AAAA-MM-DD
  local: { cidade, uf }
  numero?: string
  logotipo?: Logotipo
}
```

## Documento para exibição (`ReciboDocumento`)

Saída de `montarRecibo(estado)` (research §6), usada pela prévia, pela impressão e pelo
PDF. Para cada bloco de contracts/documento.md, o texto final e se ele é exemplo.

```text
ReciboDocumento {
  exemplo: boolean                  // algum bloco usa dado de exemplo
  cabecalho: { emitente, numero? , logotipo? }
  titulo: "Recibo de pagamento"
  localData: "Curitiba, PR · 4 de dezembro de 2026"
  valor: { formatado, extenso }
  partes: { recebidoDe: { nome, documento? }, emitente: { nome, documento? } }
  declaracao: "Recebi de … a importância de R$ … (…), referente a …."
  referente: string
  forma: string
  assinatura: { nome }
  campos: mapa bloco → "preenchido" | "exemplo"
}
```

Regras:

- Obrigatório vazio ou inválido → texto de exemplo daquele bloco, marcado como
  `exemplo` (FR-040).
- Opcional vazio → bloco ausente (sem rótulo, FR-041 e US2 cenário 4).
- `gerarPdf` e `imprimir` só aceitam um `ReciboDocumento` com `exemplo = false`
  (FR-041, FR-053, FR-062).

## Estado da geração (`EstadoGeracao`)

`ocioso` → (pedido válido) → `gerando` → `concluido` (anuncia "PDF gerado") →
`ocioso`; `gerando` → `falhou` (mensagem, dados intactos) → `ocioso` ao tentar de novo.
Pedidos durante `gerando` são ignorados (FR-056).

## Preferência de tema

`localStorage["reciboja-tema"]` ∈ {`light`, `dark`}; ausente = sistema. Único dado
persistido (NFR-017). Falha de leitura ou escrita é ignorada (FR-073).

## Arquivo baixado

`recibo-AAAA-MM-DD.pdf`, com `data` do recibo (FR-057). Uma página A4 retrato.

## Registro de visitas (servidor)

Uma linha por requisição ao domínio do ReciboJá: `data-hora método caminho status robô`
(research §17). Sem IP, user agent, referer ou query string. Agregado diário:
`AAAA-MM-DD total`.
