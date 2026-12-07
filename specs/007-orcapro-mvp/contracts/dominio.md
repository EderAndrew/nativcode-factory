# Contrato — Domínio (funções puras)

Todas em `apps/orcapro/web/src/domain/`, sem DOM nem React, testadas com Vitest
(NFR-023). Nomes indicativos; o contrato é o comportamento.

| Função                                    | Entrada → saída                                     | Garantias principais                                                               |
| ----------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `lerDinheiro(texto)`                      | texto → centavos \| erro                            | "Regras de entrada numérica"; R$ 0,00 a 99.999.999,99; sem conversão silenciosa    |
| `lerQuantidade(texto)`                    | texto → milésimos \| erro                           | até 3 casas; 0,001 a 999.999,999; sem milhar                                       |
| `lerPercentual(texto)`                    | texto → centésimos \| erro                          | 0 a 100, até 2 casas                                                               |
| `totalItem(qtd, unitario)`                | milésimos, centavos → centavos                      | meio para cima; exato em `bigint`                                                  |
| `resumir(itens, ajustes)`                 | → `{ subtotal, desconto, despesas, total }` \| erro | subtotal = soma dos totais arredondados; desconto ≤ subtotal; total ≤ limite; ≥ 0  |
| `formatarMoeda(centavos)`                 | → "R$ 1.234,56"                                     | `Intl` pt-BR, BRL                                                                  |
| `formatarQuantidade(milésimos, unidade)`  | → "2,5 m²"                                          | sem zeros à direita                                                                |
| `lerDocumento(texto)`                     | → CPF \| CNPJ normalizado \| erro                   | DV módulo 11; CNPJ alfanumérico; vazio = ausente                                   |
| `formatarDocumento(doc)`                  | → `000.000.000-00` \| `AA.AAA.AAA/AAAA-00`          |                                                                                    |
| `lerTelefone(texto)` / `formatarTelefone` | → dígitos \| erro; → `(11) 99999-1234`              | 10/11 dígitos, `+55` opcional, DDD 11–99, celular começa com 9                     |
| `lerEmail(texto)`                         | → e-mail \| erro                                    | formato simples, ≤ 100                                                             |
| `lerTexto(texto, limite)`                 | → texto limpo \| erro                               | remove controles; respeita caracteres e linhas máximas; recusa fora da fonte (E20) |
| `vencimento(emissao, dias)`               | `AAAA-MM-DD`, inteiro → `AAAA-MM-DD`                | UTC; bissexto, virada de mês e ano                                                 |
| `formatarData(data)`                      | → `dd/mm/aaaa`                                      | sem deslocamento de fuso                                                           |
| `hoje()`                                  | → `AAAA-MM-DD` local                                | nunca `toISOString`                                                                |
| `aceitarCor(hex)`                         | `#RRGGBB` → cor \| erro                             | contraste ≥ 4,5 com branco e com a faixa a 8% (research §15)                       |
| `itemVazio(item)`                         | → boolean                                           | E2                                                                                 |
| `montarOrcamento(estado)`                 | → documento \| erros                                | data-model.md OrcamentoDocumento; nunca mistura exemplo com real                   |
| `paginar(documento, metricas)`            | → `Pagina[]`                                        | contracts/documento.md; nada fora da área útil; mesma saída para a mesma entrada   |
| `quebrarLinhas(texto, largura, estilo)`   | → linhas                                            | larguras da tabela de métricas; respeita `\n`; parte palavra maior que a linha     |
| `serializarOrcamento(estado)`             | → JSON canônico (contracts/arquivo.md)              | determinístico; sem `id`, sem exemplo                                              |
| `lerArquivoOrcamento(texto)`              | → estado \| erro tipado                             | ordem de verificação de contracts/arquivo.md; construção campo a campo             |
| `alterado(estado, referencia)`            | → boolean                                           | data-model.md Referencia                                                           |
| `nomeArquivo(identificacao, extensao)`    | → `orcamento-….pdf` \| `.json`                      | só `[A-Za-z0-9_-]`, até 40 caracteres                                              |
| `identificarImagem(bytes)`                | primeiros bytes → `png` \| `jpeg` \| `webp` \| erro | assinatura; dimensões do cabeçalho; limites antes de decodificar                   |

Fora do domínio (em `src/lib/`, com testes próprios onde fizer sentido): decodificação e
reencode do logotipo (canvas), geração do PDF (jsPDF), download de `Blob`, leitura de
arquivo, ouvinte `beforeunload`.
