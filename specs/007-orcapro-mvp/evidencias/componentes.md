# OrçaPro — componentes, tokens e evidências

Entregáveis de design (spec, "Entregáveis de design"; Clarifications, Q3; research §28).
Tudo nesta pasta sai da aplicação implementada, com dados fictícios fixos e data
simulada (7 de dezembro de 2026, fuso de São Paulo). Sem Storybook nem página de
demonstração.

As capturas e os PDFs citados aqui não são versionados (`.gitignore`, research §28): a
aprovação de T074 foi feita sobre os arquivos do commit `bd10085`. Para gerá-los de novo
(exige o build):

```sh
pnpm --filter @nativcode/orcapro-web build
pnpm --filter @nativcode/orcapro-web evidencias
```

O teste é `apps/orcapro/web/e2e/evidencias.spec.ts` (projeto Playwright `evidencias`,
fora do `test:e2e`).

## Os oito entregáveis

| #   | Entregável                                       | Onde                                                 |
| --- | ------------------------------------------------ | ---------------------------------------------------- |
| 1   | Página no computador, tema claro (1440 px)       | `pagina-1440-claro.png`                              |
| 2   | Página no computador, tema escuro (1440 px)      | `pagina-1440-escuro.png`                             |
| 3   | Página no celular, tema claro (390 px)           | `pagina-390-claro.png`                               |
| 4   | Página no celular, tema escuro (390 px)          | `pagina-390-escuro.png`                              |
| 5   | PDF simples                                      | `orcamento-simples.pdf` (1 página, 5 itens)          |
| 6   | PDF com várias páginas                           | `orcamento-varias-paginas.pdf` (3 páginas, 45 itens) |
| 7   | Componentes e tokens, com evidência visual       | este arquivo ("Tokens" e "Componentes")              |
| 8   | Estados de interação, validação, processo e erro | `estado-*.png` (seção "Estados")                     |

As quatro capturas são da página inteira, com o mesmo orçamento aberto de um arquivo. Nas
de 390 px, a barra fixa do celular ("Ver prévia" e "Baixar PDF") aparece no fim da
primeira tela, sobre um campo: é assim que a captura de página inteira do Chromium
desenha um elemento fixo; na tela real, a barra acompanha a rolagem e reserva espaço no
fim da página.

## Tokens (Orange & Stone)

Definidos em `apps/orcapro/web/src/app/globals.css` com `light-dark()`, alternativa por
`prefers-color-scheme` e escolha salva em `data-color-scheme` (research §18 e §19).

| Token          | Claro     | Escuro    | Uso                                              |
| -------------- | --------- | --------- | ------------------------------------------------ |
| Primária       | `#C2410C` | `#FB923C` | botão principal, links, foco, ícones de seção    |
| Texto da prim. | `#FFFFFF` | `#1C1917` | texto sobre a primária                           |
| Secundária     | `#9A3412` | `#FDBA74` | rótulo da apresentação, hover do botão principal |
| Realce         | `#FB923C` | `#FB923C` | só decorativo (traço da marca)                   |
| Destaque       | `#FFF7ED` | `#431407` | botão secundário, hover, faixas                  |
| Fundo          | `#FAFAF9` | `#1C1917` | página                                           |
| Cartão         | `#FFFFFF` | `#292524` | seções, prévia, cabeçalho                        |
| Texto          | `#292524` | `#FAFAF9` | texto principal                                  |
| Texto suave    | `#78716C` | `#A8A29E` | textos de apoio, resumos                         |
| Borda          | `#E7E5E4` | `#44403C` | divisórias (decorativa)                          |
| Controle       | `#78716C` | `#78716C` | borda de campos e botões contornados             |
| Erro           | `#B91C1C` | `#F87171` | mensagens e bordas de campo inválido             |
| Sucesso        | `#15803D` | `#4ADE80` | retornos de sucesso                              |
| Aviso          | `#B45309` | `#FBBF24` | avisos                                           |

Contraste (WCAG 2.x, `contraste()` de `src/domain/cor.ts`; tabela completa em
`validation.md`, T032):

| Par                                      | Mínimo | Claro | Escuro |
| ---------------------------------------- | ------ | ----- | ------ |
| Texto sobre Fundo                        | 4,50   | 14,52 | 16,74  |
| Texto suave sobre Cartão                 | 4,50   | 4,80  | 6,01   |
| Primária sobre Fundo (texto, link, foco) | 4,50   | 4,96  | 7,73   |
| Texto da primária sobre Primária         | 4,50   | 5,18  | 7,73   |
| Erro sobre Cartão                        | 4,50   | 6,47  | 5,48   |
| Controle sobre Cartão                    | 3,00   | 4,80  | 3,16   |

Tipografia: Inter Variable auto-hospedada, entrelinha 1,5. Foco: anel de 2 px na
primária, com afastamento. Alvos de toque: pelo menos 44 × 44 px.

O documento (prévia, PDF e impressão) tem cores fixas e independentes do tema: fundo
branco, texto `#292524`, secundário `#57534E` e a cor de destaque escolhida (padrão
`#C2410C`). Evidência: a folha branca em `pagina-1440-escuro.png` e
`pagina-390-escuro.png`.

## Componentes

| Componente (arquivo)                                                     | Estados                                                                                    | Evidência                                                                                                                                   |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Cabeçalho (`cabecalho.tsx`, `marca.tsx`)                                 | claro, escuro                                                                              | topo das quatro capturas                                                                                                                    |
| Alternador de tema (`theme-toggle.tsx`)                                  | sol (tema claro), lua (tema escuro)                                                        | canto do cabeçalho em `pagina-1440-claro.png` e `pagina-1440-escuro.png`                                                                    |
| Botão (`ui/button.tsx`)                                                  | primária, secundária, contornada, fantasma, ícone; ocupado                                 | "Baixar PDF", "Imprimir orçamento", "Abrir orçamento", "Novo orçamento"; `estado-15-gerando-pdf.png`                                        |
| Barra do orçamento (`barra-orcamento.tsx`)                               | exemplo, salvo em arquivo, alterações não salvas; retorno de sucesso e de erro             | `estado-01-vazio-exemplo.png`, `estado-12-orcamento-aberto.png`, `estado-13-arquivo-invalido.png`                                           |
| Seção expansível (`secoes/secao.tsx`)                                    | aberta, fechada com resumo, fechada com erro                                               | `estado-03-secoes-abertas-e-fechadas.png`, `estado-06-campos-invalidos.png`                                                                 |
| Campo (`secoes/campo.tsx`, `ui/input.tsx`, `ui/textarea.tsx`)            | vazio, preenchido, inválido com mensagem                                                   | `estado-02-preenchido.png`, `estado-06-campos-invalidos.png`                                                                                |
| Item (`secoes/item.tsx`, `secoes/lista-itens.tsx`)                       | vários itens, primeiro e último (mover indisponível), aviso de remoção com "Desfazer"      | `estado-04-cinco-itens.png`, `estado-05-remocao-com-desfazer.png`                                                                           |
| Descontos e despesas (`secoes/ajustes.tsx`, `ui/opcao.tsx`)              | opção marcada, valor inválido                                                              | `estado-07-desconto-invalido.png`                                                                                                           |
| Personalização (`secoes/personalizacao.tsx`)                             | logotipo carregado, recusado; cor sugerida, personalizada, recusada; espaços de assinatura | `estado-08-logotipo-carregado.png`, `estado-09-logotipo-recusado.png`, `estado-10-cor-personalizada.png`, `estado-11-cor-recusada.png`      |
| Prévia (`previa/previa.tsx`, `previa/folha.tsx`, `previa/paginacao.tsx`) | exemplo, preenchida, várias páginas, logotipo e cor aplicados                              | `estado-01-vazio-exemplo.png`, `estado-17-documento-com-3-paginas.png`, `estado-08b-logotipo-na-previa.png`, `estado-10b-cor-na-previa.png` |
| Ampliação (`previa/ampliacao.tsx`)                                       | aberta, com navegação                                                                      | `estado-18-ampliacao.png`                                                                                                                   |
| Ações (`acoes.tsx`)                                                      | pronto, gerando PDF, falha com "Tentar de novo"; barra fixa do celular                     | `estado-15-gerando-pdf.png`, `estado-16-falha-na-geracao.png`, `pagina-390-claro.png`                                                       |
| Diálogo de confirmação (`confirmar-dialogo.tsx`, `confirmar.tsx`)        | substituir pelo arquivo aberto, começar novo                                               | `estado-14-confirmacao-de-substituicao.png`, `estado-19-confirmacao-de-novo-orcamento.png`                                                  |
| Rodapé (`rodape.tsx`)                                                    | claro, escuro                                                                              | fim das quatro capturas                                                                                                                     |

## Estados

Estados de contracts/ui.md ("Estados obrigatórios"), em 1440 px no tema claro:

| Estado                             | Captura                                                                                                    |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Formulário vazio (exemplo)         | `estado-01-vazio-exemplo.png`                                                                              |
| Preenchido                         | `estado-02-preenchido.png`                                                                                 |
| Seções abertas e fechadas          | `estado-03-secoes-abertas-e-fechadas.png`                                                                  |
| 5+ itens                           | `estado-04-cinco-itens.png`                                                                                |
| Aviso de remoção com desfazer      | `estado-05-remocao-com-desfazer.png`                                                                       |
| Campos inválidos com resumo        | `estado-06-campos-invalidos.png`                                                                           |
| Desconto inválido                  | `estado-07-desconto-invalido.png`                                                                          |
| Logotipo carregado e recusado      | `estado-08-logotipo-carregado.png`, `estado-08b-logotipo-na-previa.png`, `estado-09-logotipo-recusado.png` |
| Cor personalizada e recusada       | `estado-10-cor-personalizada.png`, `estado-10b-cor-na-previa.png`, `estado-11-cor-recusada.png`            |
| Abrindo arquivo e orçamento aberto | `estado-12-orcamento-aberto.png`                                                                           |
| Arquivo inválido                   | `estado-13-arquivo-invalido.png`                                                                           |
| Confirmação de substituição        | `estado-14-confirmacao-de-substituicao.png`                                                                |
| Gerando PDF                        | `estado-15-gerando-pdf.png`                                                                                |
| Falha na geração                   | `estado-16-falha-na-geracao.png`                                                                           |
| Documento com 3 páginas            | `estado-17-documento-com-3-paginas.png`                                                                    |
| Ampliação                          | `estado-18-ampliacao.png`                                                                                  |
| Confirmação de novo orçamento      | `estado-19-confirmacao-de-novo-orcamento.png`                                                              |
| Tema claro e escuro                | `pagina-1440-claro.png`, `pagina-1440-escuro.png`, `pagina-390-claro.png`, `pagina-390-escuro.png`         |

"Abrindo arquivo" não tem tela própria: a leitura e a validação do arquivo terminam sem
estado intermediário visível; o que a pessoa vê é o seletor de arquivos do sistema (fora
da página) e, em seguida, o orçamento aberto, com o selo "Salvo em arquivo" e o retorno
"Orçamento aberto.".
