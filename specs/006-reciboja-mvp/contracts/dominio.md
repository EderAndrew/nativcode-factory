# Contrato — domínio (`apps/reciboja/web/src/domain/`)

Funções puras, sem React nem DOM (NFR-023), testadas com Vitest. Nomes indicativos;
tipos em data-model.md.

| Função                                    | Entrada → saída                                    | Regras                                                      |
| ----------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------- |
| `interpretarValor(texto)`                 | `Campo<Centavos>`                                  | spec "Regras de entrada monetária"; E1–E6                   |
| `formatarValor(centavos)`                 | `"R$ 1.234,56"`                                    | `Intl` pt-BR BRL                                            |
| `valorPorExtenso(centavos)`               | `"Mil duzentos … centavos"`                        | spec "Regras do valor por extenso"; tabela de cenários      |
| `interpretarDocumento(texto)`             | `Campo<DocumentoPessoa>`                           | research §7 (CPF; CNPJ numérico e alfanumérico)             |
| `interpretarTexto(texto, limite, opções)` | `Campo<string>`                                    | espaços, controle, limite, linhas, caracteres suportados    |
| `interpretarData(texto, hoje)`            | `Campo<AAAA-MM-DD>`                                | research §9; `hoje` injetado (testes de fuso e meia-noite)  |
| `hojeLocal(agora)`                        | `AAAA-MM-DD`                                       | componentes locais, nunca UTC                               |
| `dataPorExtenso(data)`                    | `"4 de dezembro de 2026"`                          | sem deslocamento de fuso                                    |
| `identificarImagem(bytes)`                | `{ formato, largura, altura } \| ErroLogotipo`     | research §4 (assinatura e cabeçalho)                        |
| `validarRecibo(estado, hoje)`             | `{ recibo: Recibo } \| { erros: mapa campo→erro }` | todos os campos                                             |
| `montarRecibo(estado, hoje)`              | `ReciboDocumento`                                  | data-model; exemplos e omissões                             |
| `nomeDoArquivo(data)`                     | `"recibo-2026-12-05.pdf"`                          | FR-057                                                      |
| `layoutPdf(documento, medir)`             | posições e linhas em mm + altura usada             | contracts/documento.md; `medir` = largura do texto na fonte |

Fora do domínio (`src/lib/`): `processarLogotipo(arquivo)` (lê bytes, chama
`identificarImagem`, decodifica e reencoda, research §4), `gerarPdf(documento)`
(importa jsPDF e fontes sob demanda, desenha `layoutPdf`, devolve o arquivo) e
`baixar(arquivo, nome)`.

## Garantias testadas

- `valorPorExtenso(interpretarValor(x))` e `formatarValor` usam o mesmo número
  (SC-003).
- `montarRecibo` nunca devolve `undefined`, `null`, `NaN` ou rótulo de opcional vazio em
  texto.
- `layoutPdf` com todos os campos no limite e logotipo de 48 × 20 mm: altura usada ≤
  265 mm.
- Nenhuma função lê `Date.now()`, `localStorage` ou rede.
