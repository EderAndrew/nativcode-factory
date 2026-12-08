# Data Model — 007 OrçaPro MVP

Tudo existe só na memória da página, exceto a preferência de tema (navegador) e o
arquivo JSON que a pessoa baixa (contracts/arquivo.md). Valores monetários em centavos
(`bigint`), quantidades em milésimos (`bigint`), percentuais em centésimos de ponto
(`bigint`) (research §6). Datas como texto `AAAA-MM-DD`.

## EstadoFormulario (estado bruto)

O que a pessoa digitou, campo a campo, antes de interpretar (limites de cada campo em
research §21; citados como `EstadoFormulario.<grupo>.<campo>`). É a fonte da prévia, do PDF
e do arquivo.

| Grupo            | Campos (texto bruto)                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `fornecedor`     | `nome`, `nomeFantasia`, `documento`, `telefone`, `email`, `endereco`                                                            |
| `cliente`        | `nome`, `documento`, `telefone`, `email`, `endereco`                                                                            |
| `identificacao`  | `numero`, `titulo`, `emissao` (`AAAA-MM-DD`), `validadeDias`                                                                    |
| `itens`          | lista de `ItemBruto` (abaixo), na ordem da tela                                                                                 |
| `ajustes`        | `descontoTipo` (`nenhum` \| `percentual` \| `fixo`), `descontoPercentual`, `descontoFixo`, `despesasDescricao`, `despesasValor` |
| `condicoes`      | `pagamento`, `prazo`, `garantia`, `observacoes`                                                                                 |
| `personalizacao` | `logotipo` (`Logotipo` ou nulo), `cor` (`#RRGGBB`), `assinaturaFornecedor`, `aceiteCliente` (booleanos)                         |

Mais, só para a interface: `tocados` (conjunto de caminhos de campo), `secoesAbertas`,
`removido` (aviso de desfazer, abaixo), `geracao` (estado da geração) e `referencia`
(salvamento).

**Estado inicial**: todos os textos vazios, exceto `emissao` = hoje local (definido
depois da hidratação), `validadeDias` = `"15"`, `descontoTipo` = `nenhum`, `cor` =
`#C2410C`, opções de assinatura desligadas, um item vazio com unidade `un` e quantidade
`1`. Os valores de cada tipo de desconto ficam guardados ao trocar o tipo (E12); só o
tipo escolhido conta.

### ItemBruto

| Campo           | Tipo   | Observação                                       |
| --------------- | ------ | ------------------------------------------------ |
| `id`            | string | `crypto.randomUUID()`; estável na reordenação    |
| `descricao`     | string | obrigatória; ≤ 300 caracteres, ≤ 6 linhas        |
| `unidade`       | string | padrão `un`; ≤ 12 caracteres; sugestões ou livre |
| `quantidade`    | string | padrão `1`; 0,001 a 999.999,999; até 3 casas     |
| `valorUnitario` | string | R$ 0,00 a R$ 99.999.999,99                       |

**Item vazio**: descrição, quantidade e valor unitário em branco (unidade e quantidade
padrão contam como vazias quando inalteradas). É ignorado ao gerar e ao salvar (E2).

## Valores interpretados

Funções puras transformam o bruto em valores ou erros (contracts/dominio.md):

| Tipo            | Resultado                                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `Parte`         | nome, nome fantasia (fornecedor), documento normalizado e tipo (CPF/CNPJ), telefone (dígitos), e-mail, endereço (linhas) |
| `Identificacao` | número, título, emissão, validade (inteiro), vencimento (derivado)                                                       |
| `Item`          | descrição (linhas), unidade, quantidade (milésimos), valor unitário (centavos), total (centavos)                         |
| `Ajustes`       | desconto `{ tipo, percentual? , valor }` em centavos; despesas `{ descricao, valor }`                                    |
| `Resumo`        | subtotal, desconto, despesas, total (centavos)                                                                           |
| `Condicoes`     | quatro textos opcionais (linhas)                                                                                         |

Erros são tipados por campo (`obrigatorio`, `formato`, `limite`, `caractere`,
`documento`, `faixa`, `descontoMaiorQueSubtotal`, `totalAcimaDoLimite`, `semItens`), e a
interface os traduz nas mensagens de contracts/ui.md.

## OrcamentoDocumento (orçamento montado)

`montarOrcamento(estado) → { documento: OrcamentoDocumento } | { erros: ErroCampo[] }`.

`OrcamentoDocumento` contém só o que vai para as saídas, com textos finais:
fornecedor, cliente, identificação (com vencimento), itens válidos na ordem, resumo,
condições preenchidas, logotipo, cor, opções de assinatura e a marca `exemplo: boolean`.

- **Válido** quando: nome do fornecedor, nome do cliente, emissão e validade válidos,
  pelo menos um item não vazio e todos os itens não vazios válidos, desconto válido,
  total dentro do limite, nenhum campo opcional preenchido com formato inválido.
- **Exemplo**: com o formulário no estado inicial (nenhuma alteração), a prévia usa
  `ORCAMENTO_EXEMPLO` (dados fictícios da spec, "Assumptions") com `exemplo: true`.
  `gerarPdf`, `imprimir` e `salvar` recusam documento com `exemplo: true`.
- Com o formulário parcialmente preenchido, a prévia mostra os dados reais disponíveis
  (campos inválidos ou vazios aparecem como espaço reservado discreto na prévia,
  nunca como dado de exemplo misturado ao real).

## Páginas

`paginar(documento, metricas) → Pagina[]` (research §3; contracts/documento.md).

| Tipo       | Campos                                                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| `Pagina`   | `numero`, `total`, `elementos: Elemento[]`                                                                              |
| `Elemento` | `texto` (linha, x, y em mm, estilo, cor, alinhamento), `linha` (traço), `retangulo` (faixa, fundo), `imagem` (logotipo) |

Propriedades garantidas (testadas): nenhum elemento fora da área útil; nenhum item
partido; cabeçalho da tabela no topo dos itens de cada página com itens; totais e
assinaturas inteiros numa página; "Página X de Y" em todas; mesma sequência de textos
entre PDF e prévia.

## Logotipo

| Campo     | Tipo   | Observação                                     |
| --------- | ------ | ---------------------------------------------- |
| `dataUrl` | string | `data:image/png;base64,…`, reencodado ≤ 800 px |
| `largura` | number | px do PNG reencodado                           |
| `altura`  | number | px do PNG reencodado                           |

Estados da carga: `vazio` → `processando` → `carregado` | `recusado(motivo)`; trocar
mantém o anterior até o novo ser aceito; remover volta a `vazio`.

## Removido (remoção com desfazer)

`removido: { item: ItemBruto, posicao: number } | null`. Remover um item não vazio grava
o item e a posição; "Desfazer" o reinsere na mesma posição (ou no fim, se a lista
encolheu) e limpa `removido`. Qualquer outra mudança na lista (adicionar, duplicar,
mover, remover outro, abrir, novo) descarta `removido`.

## EstadoGeracao

`EstadoGeracao`: `ocioso` → `gerando` → `concluido` | `falhou`; `falhou` → `gerando`
(tentar de novo). Uma tentativa tem um número; resultado de uma tentativa que não é a
atual (inclusive depois do limite de 20 s) é descartado. Pedidos durante `gerando` são
ignorados (E31).

## Referencia (salvamento)

`referencia: string` — a serialização canônica do orçamento (contracts/arquivo.md, com o
logotipo reduzido a uma impressão digital) no momento do estado inicial, do último
salvamento ou da última abertura. `alterado = serializar(estado) !== referencia`.

| Evento                       | Efeito em `referencia`          |
| ---------------------------- | ------------------------------- |
| Página carregada (após hoje) | estado inicial                  |
| Salvar orçamento             | estado atual                    |
| Abrir orçamento (confirmado) | estado aberto                   |
| Novo orçamento (confirmado)  | estado inicial                  |
| Baixar PDF, imprimir         | nenhum                          |
| Qualquer edição              | nenhum (`alterado` fica `true`) |

Enquanto `alterado` for verdadeiro: aviso nativo ao sair (FR-062) e confirmação em "Novo
orçamento" e ao abrir arquivo.

## Arquivo do orçamento

JSON com `formato`, `versao` e `orcamento` (contracts/arquivo.md). Contém os textos
normalizados dos campos, sem `id` de item, sem estado de interface e sem dados de
exemplo.

## PreferenciaTema

`orcapro-tema`: `light` | `dark`; ausente = sistema. Único dado no armazenamento do
navegador (FR-059, NFR-017).
