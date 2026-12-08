# Validação — 007 OrçaPro MVP

Registro da saída real de cada verificação de `tasks.md`. Caminhos absolutos da máquina
local foram substituídos por caminhos relativos à raiz do repositório. Nenhum segredo,
endereço do servidor, chave ou dado pessoal é registrado; os testes usam só dados
fictícios.

- **Data de início**: 2026-12-06
- **Branch**: `007-orcapro-mvp`
- **Commit base**: `ca37526` (merge do PR #22 na `main`); `94c2125` (spec, plano, tarefas e
  ADR 0010) é o HEAD no início da implementação.
- **Executor**: agente (Claude Code)
- **modern-web-guidance**: versão `2026_11_26-0b45137d` (research §20); reconsultado nas
  tarefas de tela, com a versão registrada se mudar.

```text
$ nvm use
$ node -v
v24.23.0

$ pnpm -v
11.25.0

$ ./node_modules/.bin/turbo --version
2.11.13
```

## Phase 1 — Setup

### T001 — ADR 0010 aceito

O responsável aceitou o ADR 0010 em 2026-12-06, antes da implementação; a aceitação foi
registrada no commit `94c2125` ("ADR 0010 aceito"). Conferido no repositório:

```text
$ head -4 docs/adr/0010-orcapro-architecture.md
# 0010 — Arquitetura do OrçaPro

- **Status**: Aceito (2026-12-06, aprovado pelo responsável pela NativCode antes da
  implementação da spec 007)

$ sed -n 66p docs/adr/README.md
| [0010](0010-orcapro-architecture.md)                | Arquitetura do OrçaPro                   | Aceito | 2026-12-06 |
```

### T002 — Este arquivo

Criado com o ambiente acima.

### T003 — App criado

`apps/orcapro/web` espelhando a configuração de `apps/reciboja/web`, sem importar código
dele: `package.json` (`@nativcode/orcapro-web`; scripts `dev`, `build` =
`next build && csp-estatica out --form-action none`, `lint`, `typecheck`, `test`,
`test:e2e`, `evidencias`, `metricas`, `clean`; `engines` Node 24), `next.config.ts`
(`output: "export"`, `trailingSlash`, aliases das dependências opcionais do jsPDF para
`src/lib/modulo-ausente.ts`), `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`,
`vitest.config.ts`, `turbo.json` (`$TURBO_EXTENDS$` + `.next/**` e `out/**`; `test:e2e`
depende de `build`; conferido em `docs/reference/package-configurations.mdx` do turbo
2.11.13, seção "Extending arrays with `$TURBO_EXTENDS$`") e `README.md` inicial.

`test:e2e` nomeia os três projetos (`celular`, `celular-390`, `computador`), e o script
`evidencias` roda só o projeto `evidencias`; assim o projeto de evidências fica fora do
`test:e2e` padrão (T005). O script `metricas` regenera e formata
`src/domain/metricas-inter.ts` (T008).

Prova das regras de lint com um arquivo temporário (apagado depois):

```text
$ pnpm exec eslint src/app/_sonda.tsx
  2:3   error  Unexpected console statement                                                        no-console
  3:15  error  Proibido no OrçaPro: texto do usuário ou do arquivo nunca vira HTML (research §23)  no-restricted-syntax
✖ 2 problems (2 errors, 0 warnings)
```

### T004 — Dependências

Mesmas versões exatas do ReciboJá (copiadas de `apps/reciboja/web/package.json`). Diff do
`pnpm-lock.yaml` depois do `pnpm install`:

```text
$ git diff --stat pnpm-lock.yaml
 pnpm-lock.yaml | 103 +++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 1 file changed, 103 insertions(+)

hunks: importers (+70: apps/orcapro/web), snapshots (+26: next@16.4.6 com o peer
@babel/core@7.29.16), snapshots (+7: styled-jsx@5.1.6 com o peer @babel/core@7.29.16)

$ diff <(git show HEAD:pnpm-lock.yaml | awk '/^packages:/,/^snapshots:/') \
       <(awk '/^packages:/,/^snapshots:/' pnpm-lock.yaml) && echo "packages: section unchanged"
packages: section unchanged
```

Nenhum pacote novo: a seção `packages:` não mudou. Além do importer novo, o pnpm gravou
duas variantes de snapshot de pacotes já presentes (`next` 16.4.6 e `styled-jsx` 5.1.6),
resolvendo o peer **opcional** `@babel/core` com a 7.29.16 (já no lockfile) em vez da
8.0.1 que os outros apps usam. O Next compila com SWC e não usa esse peer; `pnpm dedupe`
não mudou nada ("Already up to date"). Divergência registrada em relação ao "só o
importer novo mudou" da tarefa, sem efeito no que é instalado.

```text
$ pnpm install --frozen-lockfile
Scope: all 9 workspace projects
✓ Lockfile passes supply-chain policies (verified 19s ago)
Lockfile is up to date, resolution step is skipped
Already up to date
Done in 331ms using pnpm v11.25.0

$ pnpm audit --prod --audit-level high
No known vulnerabilities found
(exit 0)
```

### T005 — Playwright

`playwright.config.ts`: projetos `celular` (320 × 640, toque), `celular-390` (390 × 844,
toque), `computador` (1440 × 900) e `evidencias` (1440 × 900, só
`**/evidencias.spec.ts`, ignorado pelos outros três); porta 4176.
`e2e/serve-static.mjs`: mesmo servidor do ReciboJá (só GET/HEAD, sem sair de `out/`, tipos
e 404), porta padrão 4176.

### T006 — Fontes

```text
$ shasum -a 256 apps/reciboja/web/src/app/fonts/* apps/orcapro/web/src/app/fonts/* \
    apps/reciboja/web/public/fontes/* apps/orcapro/web/public/fontes/*
3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62  apps/reciboja/web/src/app/fonts/InterVariable.woff2
3b0a5fca3d17942cde889069889dedbbbd075e9b599968c82a95f4d944e9b345  apps/reciboja/web/src/app/fonts/OFL.txt
3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62  apps/orcapro/web/src/app/fonts/InterVariable.woff2
3b0a5fca3d17942cde889069889dedbbbd075e9b599968c82a95f4d944e9b345  apps/orcapro/web/src/app/fonts/OFL.txt
6c22ccb5f673712aa3b07017e528b71c446b464c08d449e61ad66e250af137b1  apps/reciboja/web/public/fontes/Inter-Regular.ttf
9dabdf05fbb6d15b166d6778d136f18c3b851a2795eed550123c357e415e562b  apps/reciboja/web/public/fontes/Inter-SemiBold.ttf
262481e844521b326f5ecd053e59b98c8b2da78c8ee1bdbb6e8174305e54935a  apps/reciboja/web/public/fontes/OFL.txt
6c22ccb5f673712aa3b07017e528b71c446b464c08d449e61ad66e250af137b1  apps/orcapro/web/public/fontes/Inter-Regular.ttf
9dabdf05fbb6d15b166d6778d136f18c3b851a2795eed550123c357e415e562b  apps/orcapro/web/public/fontes/Inter-SemiBold.ttf
262481e844521b326f5ecd053e59b98c8b2da78c8ee1bdbb6e8174305e54935a  apps/orcapro/web/public/fontes/OFL.txt
```

Os seis arquivos copiados têm o mesmo SHA-256 da origem.

### T007 — Caracteres suportados

`src/domain/caracteres.ts`: as 9 faixas do ReciboJá (330 pontos de código), reescritas
no app, mais `pontosSuportados()`. O gerador de métricas (T008) confere que o `cmap` das
duas TTF tem glifo para todos os 330 e falharia se faltasse algum.

### T008 — Métricas da Inter do PDF

`scripts/gerar-metricas.mjs` carrega as duas TTF no jsPDF 4.2.1 (Node) e grava as larguras
em **unidades da fonte** (`unitsPerEm` 2048), uma por ponto de código de
`pontosSuportados()`, mais `FATOR_ALTURA_LINHA` (1,15, do jsPDF), `ASCENDENTE` e
`DESCENDENTE`. Ajuste em relação a research §4 ("unidades por 1000 em"): as larguras do
jsPDF são múltiplos exatos de 1/2048 do em; em milésimos elas seriam fracionárias, então a
tabela guarda os inteiros exatos e o divisor (`UNIDADES_POR_EM`). O gerador falha se a
fonte tiver kerning (o jsPDF não aplica; a tabela não o cobre) ou se alguma largura não
for inteira.

```text
$ pnpm --filter @nativcode/orcapro-web metricas
$ node scripts/gerar-metricas.mjs && prettier --write src/domain/metricas-inter.ts
metricas-inter.ts: 330 caracteres × 2 pesos, 4677 bytes em src/domain/metricas-inter.ts
src/domain/metricas-inter.ts 58ms
```

Arquivo gerado depois do Prettier: 4783 bytes (74 linhas).
`src/domain/metricas-inter.test.ts` (13 testes): uma largura por caractere em cada peso;
igualdade com `getStringUnitWidth` do jsPDF em todos os 330 caracteres dos dois pesos;
largura de seis frases de amostra (acentos, aspas, reticências, números) igual a
`getTextWidth` a 8, 9, 10 e 18 pt; fator de altura de linha igual ao do jsPDF.

### T009 — Página mínima e primeira verificação

modern-web-guidance consultado (versão `2026_11_26-0b45137d`, a mesma de research §20):
`search "self-host web font loading"` → guias `visually-stable-font-fallbacks` e
`typography` aplicados em `globals.css` (`line-height: 1.5` sem unidade,
`font-size-adjust: from-font`; `text-wrap: balance` no título e `pretty` no parágrafo).

`src/app/layout.tsx` (`lang="pt-BR"`, Inter via `next/font/local`, `<title>` de
contracts/ui.md, `color-scheme: light dark`), `src/app/page.tsx` (rótulo, `<h1>`
"Orçamentos profissionais, sem complicação." e descrição de FR-004), `e2e/helpers.ts`
(`verificarAcessibilidade` com `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) e
`e2e/inicial.spec.ts`.

```text
$ pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/orcapro-web --force
@nativcode/orcapro-web:test:  Test Files  1 passed (1)
@nativcode/orcapro-web:test:       Tests  13 passed (13)
@nativcode/orcapro-web:build: $ next build && csp-estatica out --form-action none
@nativcode/orcapro-web:build: csp-estatica: 4 páginas, 4 hashes
@nativcode/orcapro-web:test:e2e:   ✓  [celular-390] › e2e/inicial.spec.ts › página inicial abre com o título e sem violações de acessibilidade
@nativcode/orcapro-web:test:e2e:   ✓  [celular] › e2e/inicial.spec.ts › página inicial abre com o título e sem violações de acessibilidade
@nativcode/orcapro-web:test:e2e:   ✓  [computador] › e2e/inicial.spec.ts › página inicial abre com o título e sem violações de acessibilidade
@nativcode/orcapro-web:test:e2e:   3 passed (957ms)
 Tasks:    5 successful, 5 total
(exit 0)

$ node scripts/check-boundaries.mjs
check-boundaries: 8 pacote(s) verificado(s), nenhuma violação.

$ pnpm exec prettier --check "apps/orcapro/**/*.{ts,tsx,md}" "specs/007-orcapro-mvp/**/*.md"
All matched files use Prettier code style!
```

Fora desta fase: `pnpm format:check` da raiz acusa `specs/006-reciboja-mvp/validation.md`,
arquivo que esta implementação não alterou (problema anterior, não corrigido aqui).

## Phase 2 — Foundational

### T010–T020 — Testes primeiro

Os onze arquivos de teste do domínio e as fixtures de contracts/arquivo.md
(`e2e/fixtures/orcamentos/`: `valido-completo.json`, `valido-rascunho.json`,
`valido-com-logotipo.json` com um PNG real de 8 × 4 px, `invalido-nao-json.txt`,
`invalido-formato.json`, `invalido-versao-futura.json`, `invalido-numero.json`,
`invalido-cor.json`, `invalido-limite.json`, `invalido-caractere.json`,
`invalido-logotipo.json`, `prototipo.json`; o arquivo acima de 4 MB é gerado no teste)
foram escritos antes do código. Execução antes da implementação (os módulos ainda não
existiam):

```text
$ pnpm exec vitest run
 FAIL  src/domain/arquivo.test.ts [ src/domain/arquivo.test.ts ]
 FAIL  src/domain/contas.test.ts [ src/domain/contas.test.ts ]
 FAIL  src/domain/contato.test.ts [ src/domain/contato.test.ts ]
 FAIL  src/domain/cor.test.ts [ src/domain/cor.test.ts ]
 FAIL  src/domain/datas.test.ts [ src/domain/datas.test.ts ]
 FAIL  src/domain/documento.test.ts [ src/domain/documento.test.ts ]
 FAIL  src/domain/imagem.test.ts [ src/domain/imagem.test.ts ]
 FAIL  src/domain/numeros.test.ts [ src/domain/numeros.test.ts ]
 FAIL  src/domain/orcamento.test.ts [ src/domain/orcamento.test.ts ]
 FAIL  src/domain/paginar.test.ts [ src/domain/paginar.test.ts ]
 FAIL  src/domain/salvamento.test.ts [ src/domain/salvamento.test.ts ]
 FAIL  src/domain/texto.test.ts [ src/domain/texto.test.ts ]
 Test Files  12 failed | 1 passed (13)
      Tests  13 passed (13)
```

Depois da implementação (T021–T031), testes por arquivo:

```text
$ pnpm exec vitest run --reporter=verbose   (contagem dos ✓ por arquivo)
  49 src/domain/arquivo.test.ts
  22 src/domain/contas.test.ts
  29 src/domain/contato.test.ts
  27 src/domain/cor.test.ts
  36 src/domain/datas.test.ts
  17 src/domain/documento.test.ts
  17 src/domain/imagem.test.ts
  13 src/domain/metricas-inter.test.ts
  81 src/domain/numeros.test.ts
  27 src/domain/orcamento.test.ts
  16 src/domain/paginar.test.ts
   9 src/domain/salvamento.test.ts
  10 src/domain/texto.test.ts
 Test Files  13 passed (13)
      Tests  353 passed (353)
```

Dois ajustes nos próprios testes durante a implementação, sem mudar o que eles exigem:
a cor esperada da faixa (`faixaDaCor`) foi recalculada à mão (`#FAF0EC` para `#C2410C`,
`#EDF1FC` para `#1D4ED8`), e a verificação da linha compacta passou a usar o número do
próprio orçamento (o pior caso tem número de 20 "W").

### T021–T031 — Implementação

`src/domain/`: `tipos.ts`, `numeros.ts`, `contas.ts`, `datas.ts`, `documento.ts`,
`contato.ts`, `texto.ts`, `cor.ts`, `imagem.ts`, `exemplo.ts`, `orcamento.ts`,
`layout.ts`, `paginar.ts`, `arquivo.ts`, `salvamento.ts`. Nenhum importa código de outro
produto (`check-boundaries` abaixo); CPF/CNPJ, entrada em reais, logotipo e datas foram
reescritos a partir das regras do ReciboJá.

Decisões tomadas na implementação, onde os documentos da spec não fixavam o detalhe:

1. **Quantidade "1.000"**: ponto seguido de exatamente 3 casas, com parte inteira
   diferente de zero, é recusado como ambíguo (pode ser milhar), pela mesma regra que
   recusa `1.234` em reais. `1,000`, `0.125` e `2.5` são aceitos.
2. **Desconto escolhido e vazio**: tipo "percentual" ou "fixo" com o valor em branco
   conta como sem desconto (não é erro); o valor digitado de cada tipo continua guardado
   (E12).
3. **CPF/CNPJ no documento**: o texto final leva o tipo na frente ("CNPJ
   12.345.678/0001-95"); no arquivo, só o número formatado (contracts/arquivo.md).
4. **Sinal de menos**: a fonte do PDF não tem U+2212 ("−"), que contracts/documento.md
   usa no desconto; o documento usa o travessão "–" (U+2013, dentro das faixas de
   `caracteres.ts`): "– R$ 235,00".
5. **Rascunho salvo**: emissão e validade continuam obrigatórias no arquivo, porque o
   formato exige `emissao` válida e `validadeDias` inteiro (contracts/arquivo.md); os
   dois já vêm preenchidos no estado inicial. Os demais obrigatórios podem ir vazios.
6. **Despesas zeradas**: o arquivo grava `"0.00"` (como no exemplo do contrato) e, ao
   abrir, o campo volta vazio, como num orçamento novo.
7. **Prévia parcial** (`documentoDaPrevia`): o estado inicial mostra o exemplo
   (`exemplo: true`); com qualquer alteração, só os dados reais válidos entram. Campo
   opcional inválido e item incompleto ficam de fora; obrigatório vazio fica em branco.
   O "espaço reservado discreto" visual é da prévia (T049–T050).
8. **Colunas numéricas**: valores mais largos que a coluna de 22/28 mm (por exemplo,
   total de item acima de R$ 99 milhões) quebram depois de "R$", dentro da coluna, em vez
   de invadir a descrição. As larguras do contrato foram mantidas.
9. **Tipo de erro `contraste`**: acrescentado aos tipos de data-model.md para a recusa da
   cor (FR-029), separado de `formato`.

`paginar` com 100 itens no Node (T029), 20 execuções de aquecimento e 100 medidas:

```text
$ (teste temporário em src/, apagado depois)
20 itens curtos: 1 páginas; mediana 0.08 ms; p95 0.15 ms; máx 0.33 ms
100 itens curtos: 4 páginas; mediana 0.33 ms; p95 1.38 ms; máx 1.98 ms
100 itens com 300 caracteres e 6 linhas: 26 páginas; mediana 1.92 ms; p95 2.05 ms; máx 2.35 ms
$ node -v
v24.23.0
(Apple M4)
```

A meta de NFR-003 (prévia ≤ 100 ms com 20 itens no celular de referência) é medida no
navegador nas fases de tela; no Node, 20 itens levam menos de 1 ms.

### T032 — Tokens e contraste

modern-web-guidance (versão `2026_11_26-0b45137d`, a mesma de research §20): buscas
`"light dark theme tokens"`, `"visible focus indicator"`, `"custom checkbox radio
styling"`, `"accessible button component"`, `"form input styling"`; guias lidos e
aplicados: `dark-mode` (valores brutos + `light-dark()` + fallback), `color`,
`brand-consistent-forms` e `checkbox` (`accent-color` na primária, rótulo com área de
44 px), `natural-interactions` (hover, pressão e foco distintos; `:focus-visible`) e
`icons` (SVG inline, `aria-hidden`, nome no controle).

`src/app/globals.css`: tokens da spec, mais Secundária escura `#FDBA74`, Realce escuro
`#FB923C` (research §19 não fixa um valor; é só decorativo), Controle (borda de campo)
`#78716C`, Erro, Sucesso e Aviso de research §19; `light-dark()` com fallback por
`prefers-color-scheme` e `data-color-scheme`; anel de foco de 2 px na primária com
afastamento. Contraste calculado com `contraste()` de `src/domain/cor.ts` (WCAG 2.x):

| Par                                                 | Mínimo | Claro | Escuro |
| --------------------------------------------------- | ------ | ----- | ------ |
| Texto sobre Fundo                                   | 4,50   | 14,52 | 16,74  |
| Texto sobre Cartão                                  | 4,50   | 15,17 | 14,52  |
| Texto sobre Destaque                                | 4,50   | 14,29 | 14,99  |
| Texto suave sobre Fundo                             | 4,50   | 4,59  | 6,93   |
| Texto suave sobre Cartão                            | 4,50   | 4,80  | 6,01   |
| Texto suave sobre Destaque                          | 4,50   | 4,52  | 6,21   |
| Primária sobre Fundo (texto, link, foco)            | 4,50   | 4,96  | 7,73   |
| Primária sobre Cartão                               | 4,50   | 5,18  | 6,70   |
| Primária sobre Destaque                             | 4,50   | 4,88  | 6,92   |
| Texto da primária sobre Primária (botão)            | 4,50   | 5,18  | 7,73   |
| Texto da primária sobre Secundária (botão em hover) | 4,50   | 7,31  | 10,37  |
| Secundária sobre Cartão                             | 4,50   | 7,31  | 8,99   |
| Erro sobre Cartão                                   | 4,50   | 6,47  | 5,48   |
| Erro sobre Fundo                                    | 4,50   | 6,19  | 6,32   |
| Sucesso sobre Cartão                                | 4,50   | 5,02  | 8,71   |
| Aviso sobre Cartão                                  | 4,50   | 5,02  | 9,09   |
| Aviso sobre Fundo                                   | 4,50   | 4,81  | 10,48  |
| Controle (borda de campo) sobre Cartão              | 3,00   | 4,80  | 3,16   |
| Controle sobre Fundo                                | 3,00   | 4,59  | 3,65   |
| Borda sobre Cartão (decorativa)                     | —      | 1,26  | 1,48   |
| Realce sobre Cartão (decorativo)                    | —      | 2,26  | 6,70   |

Todos os pares de texto passam de 4,5:1 e os de componente, de 3:1. Borda e Realce não
são usados como único indicador. Cores fixas do documento (contracts/documento.md), no
mesmo cálculo: texto `#292524` sobre o branco 15,17; secundário `#57534E` sobre o branco
7,63 e sobre o fundo da tabela `#F5F5F4` 6,99; cor padrão `#C2410C` sobre a faixa do
total 4,62.

### T033 — Componentes base

`src/components/ui/`: `button.tsx` (variantes primária, secundária, contornada e
fantasma; tamanho só ícone com 48 px), `input.tsx`, `label.tsx`, `textarea.tsx`,
`opcao.tsx` (`Checkbox` e `Radio` nativos, rótulo com 44 px de altura mínima),
`output.tsx` e `campo-base.ts`; `src/lib/utils.ts` (`cn`). `src/components/icones.tsx`:
os ícones de research §14, copiados do Lucide 0.462.0 (cópia local do pacote, sem
instalar nada), com a licença ISC no topo; "file-signature" não existe nessa versão e a
seção de assinaturas usa "handshake"; `IconeAlerta` (circle-alert) foi acrescentado para
os avisos de erro. `src/components/marca.tsx`: logotipo próprio (quadrado na primária,
folha de documento e traço de "check" no realce), nas cores dos tokens. Os componentes
ainda não aparecem na página; entram com as histórias (T037 em diante). A aprovação
visual da marca fica com as evidências (research §14, §28).

### T034 — Verificação da fase

```text
$ pnpm exec prettier --write "apps/orcapro/**/*.{ts,tsx,md}"
$ pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/orcapro-web --force
@nativcode/orcapro-web:build: $ next build && csp-estatica out --form-action none
@nativcode/orcapro-web:test:  Test Files  13 passed (13)
@nativcode/orcapro-web:test:       Tests  353 passed (353)
@nativcode/orcapro-web:build: csp-estatica: 4 páginas, 4 hashes
@nativcode/orcapro-web:test:e2e:   3 passed (1.0s)
 Tasks:    5 successful, 5 total
(exit 0)

$ node scripts/check-boundaries.mjs
check-boundaries: 8 pacote(s) verificado(s), nenhuma violação.

$ pnpm exec prettier --check "apps/orcapro/**/*.{ts,tsx,md}" "specs/007-orcapro-mvp/**/*.md"
All matched files use Prettier code style!
```

## Phase 3 — US1: montar um orçamento e baixar em PDF

Guias do modern-web-guidance reconsultados em 2026-12-07 (versão da skill
`2026_11_26-0b45137d`, CLI 1.0.3): `accordion`, `validate-input-after-interaction`,
`accessible-error-announcement`; a busca "button loading state" não trouxe guia
específico além de `spinner` (não usado: o botão troca o texto e marca `aria-busy`).

### T035 e T036 — Testes primeiro (vistos falhando)

```text
$ pnpm exec vitest run src/lib/pdf.test.ts        # antes de src/lib/pdf.ts
 Test Files  1 failed (1)
      Tests  no tests                             # import "./pdf" inexistente

$ pnpm exec playwright test e2e/us1-gerar.spec.ts --project=computador   # página da fase 1
  11 failed (cenários 1 e 2, FR-009, FR-010, erros, axe, E31–E33)
  1 passed (4.7m)                                  # cenário 3 (sem cadastro) já valia
```

`src/lib/pdf.test.ts`: PDF de 1 e de 3 páginas a partir de `paginar`, lido com
`pdfjs-dist`: número de páginas igual ao modelo, 595 × 842 pt, texto de cada página
igual às linhas do modelo (comparação sem espaços, por causa do espaçamento entre
letras dos rótulos), acentos, "Página X de Y", metadados só com "Orçamento" e
"OrçaPro", recusa do documento de exemplo e o limite de 20 s de `comLimite` (relógio
simulado). Ajuste do próprio teste: "120" coincidia com a data de criação do PDF nos
metadados; a busca passou a usar "120,00" e "300,00".

`e2e/us1-gerar.spec.ts` (13 testes): cenários 1–3, nome do arquivo (FR-045, com e sem
número), bloqueio com a seção reaberta e foco no primeiro campo (FR-033), erro ao sair
do campo editado, FR-009 (resumo das seções 1–3), FR-010, axe na abertura e com erros,
E31 (cliques repetidos, `aria-busy`), E32 (falha com "Tentar de novo") e E33 (relógio
do Playwright: 20 s passam, a geração vira falha e o resultado tardio é descartado).

### T037–T041 — Implementação

- `src/components/gerador.tsx`: `useReducer` com o `EstadoFormulario`, campos editados e
  tocados, pedido de PDF, seções abertas (1 a 4 na abertura); "hoje" por
  `useSyncExternalStore` depois da hidratação (a emissão acompanha o "hoje" até ser
  mudada); item inicial com `id` fixo (`inicial`) para o HTML estático e a hidratação
  coincidirem; região de anúncios `#anuncio` (`role="status"`).
- `src/components/secoes/`: `secao.tsx` (`<details>` não exclusivo, `summary` sem
  heading, resumo só fechada, "Revise N campo(s)" com ícone), `campo.tsx`
  (`aria-invalid` sempre presente, mensagem no `aria-describedby` só enquanto aparece,
  contador a partir de 80%, anúncio ao atingir o limite), `parte.tsx` (seções 1 e 2,
  `autocomplete` com `section-fornecedor`/`section-cliente`), `identificacao.tsx`
  (vencimento num `<output>`), `item.tsx` (item inicial, `<datalist>` de unidades,
  total num `<output>`, campos empilhados por consulta de contêiner), `contexto.ts`.
- `src/lib/mensagens.ts`: textos de contracts/ui.md, "Mensagens de validação".
- `src/lib/pdf.ts` e `src/lib/baixar.ts`: jsPDF por `import()`, pré-carga no primeiro
  `pointerenter`/`focus`, fontes da origem, uma página por `Pagina`, metadados sem dados
  pessoais, conferência final de páginas e tamanho; `comLimite` (20 s).
- `src/components/acoes.tsx`: "Baixar PDF" com tentativa numerada (resultado de uma
  tentativa vencida é descartado), trabalho depois da pintura, aviso de falha com
  "Tentar de novo" e a mensagem de FR-049. `src/app/page.tsx`: cabeçalho, apresentação,
  "Seu orçamento", gerador e rodapé de contracts/ui.md.
- `globals.css`: chevron do `summary` por máscara e abertura animada por
  `::details-content`/`interpolate-size`, só sem `prefers-reduced-motion`.

Correções encontradas pelos E2E nos projetos de toque (320 e 390 px):

1. Tocar em "Baixar PDF" com um campo inválido em foco perdia o toque: o erro aparecia
   no `blur` (no `pointerdown`), o botão descia e o `click` não chegava a ele. Com o
   ponteiro pressionado, o erro do campo agora espera o fim do toque.
2. Foco no primeiro inválido intermitente (4 de 12 repetições): logo depois de a seção
   reabrir, o conteúdo do `<details>` ainda estava com `content-visibility: hidden` e
   recusava o foco. O foco agora é tentado de novo nos quadros seguintes (`focar`);
   reprodução isolada depois: 0 falhas em 16.

Desvios provisórios desta fase (retomados nas tarefas indicadas):

- Só as seções 1–4 existem; 5–7 entram com US3 (T047) e US8 (T061). O teste de FR-010
  confere 1–4 abertas e qualquer outra seção fechada, na ordem de FR-008.
- O erro "total acima do limite" aparece na seção 4 até o resumo financeiro da seção 5
  existir (T047).
- A coluna da prévia tem só o título e as ações; a folha entra com US4 (T049, T050).
  Os links "Política de Privacidade" e "Termos de Uso" do rodapé apontam para páginas da
  fase 14 (T068).

### T042 — Verificação da fase

```text
$ pnpm exec playwright test e2e/ --project=celular --project=celular-390 --project=computador --repeat-each=3
  117 passed (20.2s)

$ pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/orcapro-web --force
@nativcode/orcapro-web:build: $ next build && csp-estatica out --form-action none
@nativcode/orcapro-web:test:  Test Files  14 passed (14)
@nativcode/orcapro-web:test:       Tests  359 passed (359)
@nativcode/orcapro-web:build: csp-estatica: 4 páginas, 4 hashes
@nativcode/orcapro-web:test:e2e:   39 passed (9.4s)
 Tasks:    5 successful, 5 total
(exit 0)

$ node scripts/check-boundaries.mjs
check-boundaries: 8 pacote(s) verificado(s), nenhuma violação.

$ pnpm exec prettier --check "apps/orcapro/**/*.{ts,tsx,md}"
All matched files use Prettier code style!
```

JS inicial (scripts de `out/index.html`, gzip nível 9): 8 scripts, **194,9 KB** (meta
≤ 200 KB, research §22). O jsPDF fica num chunk à parte (130,8 KB gzip), fora do
carregamento inicial. A folga é pequena (5,1 KB): medir de novo a cada história.

## Phase 4 — US2: adicionar e organizar itens

Guias do modern-web-guidance consultados em 2026-12-07 (skill `2026_11_26-0b45137d`):
`dynamic-sort`, `menu` e `persistent-toast-notifications`.

### T043 — Testes

`e2e/us2-itens.spec.ts` (13 testes):

- Cenários 1–4 da US2 e o foco depois de cada ação (contracts/ui.md, "Itens").
- Um único anúncio por ação: um `MutationObserver` grava cada texto da região `#anuncio`,
  e a leitura espera 700 ms, mais que a espera dos anúncios de erro.
- "Desfazer" devolve o item à mesma posição. O aviso some na próxima mudança da lista, e
  editar um campo não o apaga.
- Remover um item vazio não deixa aviso. Primeiro e último ficam com `aria-disabled`.
- E9: 100 itens. 320 px sem rolagem horizontal.
- NFR-010: as ações têm ao menos 44 × 44 px no projeto `celular`.
- NFR-011: `startViewTransition` é envolvido para contar as chamadas. São 0 com
  `reducedMotion: 'reduce'` e mais de 0 sem a preferência.
- Também cobrem o resumo FR-009 ("2 itens · subtotal R$ 4.700,00"), o axe com 5 itens e
  um aviso de remoção, e o menu pelo teclado.

Desvio do TDD: os testes foram escritos antes do código, mas não foram rodados contra a
versão anterior; a primeira execução já foi com a implementação. Ela teve 10 falhas,
todas do próprio teste ou de acessibilidade:

- O Playwright não clica em controles com `aria-disabled`. O teste passou a usar
  `click({ force: true })` para provar que o clique não faz nada.
- "1.000" é um valor ambíguo. O teste passou a usar "1.000,00".
- Os nomes "Ações do item 1" e "Ações do item 10" coincidiam. Os seletores passaram a ser
  exatos.
- O axe acusou `label-content-name-mismatch` (WCAG 2.5.3) no menu: o texto visível
  "Mover para cima" não estava contido no nome "Mover item 2 para cima". O texto visível
  passou a ser o próprio nome.

O teste de teclado revelou uma corrida. O evento `toggle` chega numa tarefa depois do
clique, então uma seta pressionada antes dele tinha o foco devolvido ao primeiro item. O
`toggle` não move mais o foco se ele já estiver dentro do menu.

### T044–T045 — Implementação

`src/components/secoes/lista-itens.tsx`:

- `<ol id="lista-itens">` com chave estável, e "Item N" num grupo nomeado.
- No contêiner a partir de 520 px, as ações aparecem como botões só com ícone, de 48 px.
  Abaixo de 520 px ficam no menu "Ações do item N" (`popover="auto"`).
- O menu abre por `commandfor`, com `popovertarget` onde não houver comandos de
  invocação, e usa `focusgroup="menu nomemory"`, com o script de setas, `role="menu"` e
  `role="menuitem"` onde não houver `focusgroup`.
- Abrir pelo teclado entra no menu, e Esc devolve o foco ao botão. O foco que sai do menu
  o fecha. A posição usa `position-area` com `@supports`; sem ancoragem, o script
  posiciona o menu.
- Sem `popover`, os botões continuam visíveis (CSS `@supports selector(:popover-open)`).
- O aviso "Item N removido." com "Desfazer" fica em linha, no lugar do item, sem toast.
- Também estão no componente "Adicionar item", o "Subtotal" (`<output>`), o limite de 100
  com "Limite de 100 itens atingido." e o resumo da seção fechada.

`item.tsx`: as ações ficam ao lado do título.

`gerador.tsx`, ações do reducer:

- `adicionar`, `duplicar` (cópia logo abaixo), `remover` (guarda `Removido` só para item
  com dados), `desfazer` e `mover`.
- Toda mudança da lista descarta `Removido`; editar um campo não descarta.

`gerador.tsx`, manipuladores:

- Cada manipulador aplica a mudança com `flushSync`, põe o foco no alvo do contrato e faz
  um único anúncio.
- Mover usa uma transição de visualização: escopada à lista onde houver, senão no
  documento, e sem transição com movimento reduzido. O foco volta ao controle usado, que
  o React tira do documento ao mover o nó.

`globals.css`: a troca botões ↔ menu é feita por `@container (width < 520px)`. Os itens
usam `view-transition-name: match-element`, e as animações ficam desligadas em
`prefers-reduced-motion: reduce`.

Desvio provisório: o cenário 3 da US2 confere "2,5 m²" e os totais no texto do PDF,
porque a prévia ainda não existe (T049–T050). A prévia fica coberta pelos testes de
T048.

### Verificação da fase

```text
$ pnpm exec playwright test e2e/us2-itens.spec.ts --repeat-each=3
  108 passed (29.5s)

$ node scripts/check-boundaries.mjs
check-boundaries: 8 pacote(s) verificado(s), nenhuma violação.
$ pnpm run lint          # eslint . (sem erros)
$ pnpm run typecheck     # tsc --noEmit (sem erros)
$ pnpm exec vitest run
 Test Files  14 passed (14)
      Tests  359 passed (359)
$ pnpm run build
csp-estatica: 4 páginas, 4 hashes
$ pnpm exec playwright test --project=celular --project=celular-390 --project=computador
  3 skipped
  75 passed (19.7s)
```

Os 3 testes pulados são o NFR-010, medido só no `celular`, e o do menu pelo teclado no
`computador`, onde o menu não aparece.

O JS inicial ficou com 8 scripts e **197,5 KB** (gzip nível 9; meta ≤ 200 KB). A fase 3
tinha 194,9 KB, então a lista de itens somou 2,6 KB. A folga é de 2,5 KB: a próxima
história precisa caber nela ou carregar sob demanda.

`pnpm format:check` acusa `specs/006-reciboja-mvp/validation.md`. É um problema
anterior, do commit `9213a50`, de outro produto e não alterado nesta fase; os arquivos
desta fase estão formatados.

## Phase 5 — US3: aplicar desconto e despesas adicionais

Guias: `forms` e `brand-consistent-forms`, reconsultados pela busca "radio button
group" em 2026-12-07. Os rádios são os nativos de `opcao.tsx`, agrupados em `fieldset`
com `legend`.

### T046 — Testes primeiro (vistos falhando)

```text
$ pnpm exec playwright test e2e/us3-desconto.spec.ts --project=computador   # antes de T047
  10 failed                                  # seções 5 e 6 inexistentes
```

`e2e/us3-desconto.spec.ts` (10 testes):

- Seções 5 e 6 fechadas na abertura, com "Sem desconto" marcado.
- Cenário 1: 5% sobre R$ 4.700,00 dá "– R$ 235,00" e total "R$ 4.465,00", no formulário,
  no resumo da seção fechada e no texto do PDF ("Desconto (5%)").
- Cenário 2: desconto fixo maior que o subtotal fica inválido ao sair do campo; com a
  seção fechada, ela mostra "Revise 1 campo"; o pedido de PDF não baixa nada, volta o
  foco ao campo e anuncia o resumo. Percentual de 100,01 também é inválido.
- E10: com 100%, o total fica igual às despesas. E11: desconto igual ao subtotal é aceito.
- Cenário 3 e E14: "Deslocamento + R$ 150,00" no formulário e no PDF; sem descrição,
  "Despesas adicionais"; com descrição e valor zero, a linha some (também no PDF).
- Cenário 4: sem desconto nem despesas, as linhas não aparecem.
- E12: trocar o tipo preserva os dois valores; só o tipo escolhido conta.
- E13: remover um item deixa o desconto fixo inválido, sem mudar o valor digitado.
- Seção 6: as quatro condições vão ao PDF e ao resumo da seção fechada.
- axe com as seções 5 e 6 abertas e um erro.

### T047 — Implementação

- `src/components/secoes/ajustes.tsx`:
  - Rádios "Sem desconto", "Percentual" e "Valor fixo", e só o campo do tipo escolhido:
    "Desconto (%)" ou "Desconto (R$)".
  - Despesas com descrição (limite de 60) e valor.
  - Resumo financeiro em `<dl>`, com cada valor num `<output id="financeiro-…">`.
  - O resumo é tolerante, como a prévia, e é calculado por `resumir` do domínio. As
    linhas de desconto e de despesas só aparecem com valor.
  - Resumo da seção fechada: "Desconto 5% · total R$ 4.465,00".
- `src/components/secoes/condicoes.tsx`: quatro áreas de texto opcionais, com os limites
  de research §21. O resumo da seção fechada junta as condições preenchidas.
- `gerador.tsx`: ações `ajustes` e `condicoes` no reducer, e as seções 5 e 6.
- O desvio provisório da fase 3 acabou: o erro de total acima do limite (`resumo.total`)
  agora fica na seção 5, junto ao resumo financeiro. `secaoDoCampo` mapeia `resumo`
  para `ajustes`.

A validação estrita é a do domínio (fase 2). O desconto fixo maior que o subtotal fica
em `ajustes.descontoFixo`, junto ao campo (FR-026).

Desvio provisório: os cenários 3 e 4 conferem as linhas no texto do PDF e no resumo do
formulário, porque a prévia ainda não existe (T049–T050).

### Verificação da fase

```text
$ pnpm exec playwright test e2e/us3-desconto.spec.ts      # depois de T047
  30 passed (8.8s)

$ node scripts/check-boundaries.mjs
check-boundaries: 8 pacote(s) verificado(s), nenhuma violação.
$ pnpm run lint          # eslint . (sem erros)
$ pnpm run typecheck     # tsc --noEmit (sem erros)
$ pnpm exec vitest run
 Test Files  14 passed (14)
      Tests  359 passed (359)
$ pnpm run build
csp-estatica: 4 páginas, 4 hashes
$ pnpm exec playwright test --project=celular --project=celular-390 --project=computador --repeat-each=2
  6 skipped
  210 passed (42.6s)
```

O JS inicial ficou com 8 scripts e **198,9 KB** (gzip nível 9; meta ≤ 200 KB). Na fase 4
eram 197,5 KB, então as seções 5 e 6 somaram 1,4 KB. Sobra só 1,1 KB, e a prévia (US4),
a personalização e o arquivo ainda vão entrar: o que não for necessário na abertura
precisa ir para chunks sob demanda, ou a meta será estourada na próxima história.

## Phase 6 — US4: ver a prévia enquanto preenche

Guias consultados em 2026-12-07: `dialog`, `prevent-page-scroll-under-modal-dialog`,
`component-specific-light-dark-theme` e `fluid-scaling`.

- A ampliação é um `<dialog>` aberto com `showModal()`, sem `role`, sem `aria-modal`,
  sem foco preso à mão e sem tratamento próprio de `Esc`. O título é um `<h1>`; "Fechar"
  fica num `<form method="dialog">` com `autofocus`.
- A rolagem não passa para a página: `overscroll-behavior: contain` no `dialog:modal` e
  no `::backdrop`, que também recebe `overflow: hidden`.
- A folha usa `color-scheme: only light`, com fundo e cor do texto declarados nela.
- As medidas usam `cqi` (`1mm = 100cqi / 210`).

### T048 — Testes primeiro (vistos falhando)

```text
$ pnpm exec playwright test e2e/us4-previa.spec.ts --project=computador   # antes de T049–T050
  8 failed                                   # prévia inexistente
```

`e2e/us4-previa.spec.ts` (8 testes). `lerPdf` (helpers) passou a devolver também o texto
de cada página.

- **Cenário 1.** Sem dados, a folha "Página 1 de 1" mostra o exemplo, com o selo
  "Exemplo" fora do `<article>` e "A4 · 1 página".
  - Pedir o PDF com o exemplo na tela não baixa nada: o foco vai ao nome do fornecedor.
  - Com dados reais, o selo e o exemplo somem da prévia, e o PDF não contém "Sofia
    Costa" nem "Exemplo".
- **Cenário 2.** Nome do fornecedor, cliente, item, valor e número aparecem na prévia a
  cada alteração.
- **Cenário 3, com 40 itens de larguras variadas** (curtos, longos e de letras largas):
  - a prévia tem o mesmo número de páginas que o PDF e o mesmo texto, página a página
    (sem espaços);
  - "Página X de Y" fica numa região `role="status"`, com os limites em `aria-disabled` e
    o foco mantido;
  - nenhuma linha transborda: a largura renderizada não passa da largura medida pela
    fonte do PDF mais a folga de 1,5%, e cada linha fica entre 16 e 194 mm. A
    conferência roda nos três tamanhos (320, 390 e 1440 px).
- **Cenário 3, ajuste da página.** Na última página, encurtar as descrições reduz o
  número de páginas, e a prévia passa para a última que ainda existe.
- **Cenário 4.** A ampliação abre maior, navega com os mesmos controles, fecha com `Esc`
  e com "Fechar", devolve o foco a "Ampliar" e mantém a página vista. Na ampliação, o
  menor texto tem pelo menos 9 px e o corpo, 12 px, também em 320 px.
- **Cenário 5.** No tema escuro, a folha tem fundo `rgb(255, 255, 255)` e
  `color-scheme` "light only", e a página está escura. O axe passa no tema escuro e com
  a ampliação aberta.

### T049–T050 — Implementação

- `src/components/previa/folha.tsx`:
  - um `<article aria-label="Página X de Y">`; cada elemento de `paginar` é posicionado
    em mm via `--mm`;
  - o texto usa `white-space: pre`, com o topo calculado a partir da linha de base
    (`deslocamentoBase`), e o texto alinhado à direita fica preso à borda direita;
  - `data-largura` guarda a largura medida para o PDF;
  - a cor de destaque vem de `--cor-documento`;
  - kerning e ligaduras ficam desligados, como no jsPDF.
- `src/components/previa/previa.tsx`:
  - "A4 · N página(s)", o botão "Ampliar pré-visualização" (só ícone, 48 × 48), a folha
    e o selo "Exemplo";
  - o selo fica centrado na borda de cima, sobre a margem em branco: não cobre nenhum
    texto, nem em 320 px;
  - a página atual é `min(escolhida, total)`;
  - a paginação (`paginar`) roda aqui, num `useMemo`.
- `src/components/previa/paginacao.tsx`: "Página anterior" e "Próxima página" (ícones,
  `aria-disabled` nos limites) e "Página X de Y" em `role="status"`. É usado na prévia e
  na ampliação.
- `src/components/previa/ampliacao.tsx`: o diálogo "Pré-visualização ampliada". A folha
  tem `clamp(800px, 100%, 900px)` e o diálogo rola nas duas direções em telas estreitas
  (documento em duas dimensões, exceção do WCAG 1.4.10).
- `src/components/previa/cabecalho.tsx`: o título "Pré-visualização" e a reserva da
  prévia, com o mesmo tamanho da folha.
- `globals.css`:
  - `.folha` e `.folha-moldura`, e o estilo do diálogo;
  - a prévia fica `sticky` só com `@media (min-width: 1024px) and (min-height: 760px)`.

Desvio de desenho (JS inicial, research §22). Com a prévia no lote inicial, o JS inicial
foi a **201,2 KB**, acima da meta de 200 KB. Por isso:

- a prévia, com `paginar`, o layout e as métricas da fonte, virou um chunk à parte
  (`lazy`);
- `gerarPdf` importa `paginar` dinamicamente: o PDF já era assíncrono;
- a altura do A4 em `pdf.ts` ficou presa a `PAGINA.altura` por importação só de tipo;
- a ampliação é outro chunk, pré-carregado no primeiro `pointerenter` ou `focus` de
  "Ampliar".

O HTML estático e a hidratação mostram a reserva da prévia, com o mesmo tamanho da folha
(sem deslocamento de layout); a prévia aparece quando o chunk chega, logo depois da
hidratação.

A primeira tentativa renderizava a prévia preguiçosa no servidor. O HTML estático
passava a trazê-la num trecho oculto (`S:0`), revelado depois, em lote, por script. Ela
falhou 2 vezes em 264 execuções: o `#previa-paginas` aparecia duplicado quando a
hidratação vinha antes da revelação. A versão final não tem esse trecho (`S:0`/`$RC`: 0
no `index.html`; a CSP voltou a 4 hashes) e passou 96 de 96 repetições dos cenários 1, 2
e 5 e do axe.

### T051 — Desempenho da prévia (NFR-003)

Script temporário (fora do repositório), no build de produção:

- 1440 px, CPU 4× mais lenta pelo CDP (`Emulation.setCPUThrottlingRate`);
- 15 alterações do nome do fornecedor;
- cada medida vai do evento `input` até o texto novo na folha mais a pintura seguinte
  (`requestAnimationFrame` + `setTimeout`);
- itens com descrição de duas linhas, duplicados até o total.

| Itens | Páginas | Mediana | Máximo  |
| ----- | ------- | ------- | ------- |
| 20    | 2       | 12,3 ms | 18,6 ms |
| 100   | 6       | 32,3 ms | 39,7 ms |

As duas medidas ficam bem abaixo de 100 ms, então `useDeferredValue` não foi aplicado
(research §22). A CPU 4× mais lenta é uma aproximação do celular de referência, não uma
medida nele.

### Verificação da fase

```text
$ node scripts/check-boundaries.mjs
check-boundaries: 8 pacote(s) verificado(s), nenhuma violação.
$ pnpm run lint          # eslint . (sem erros)
$ pnpm run typecheck     # tsc --noEmit (sem erros)
$ pnpm exec vitest run
 Test Files  14 passed (14)
      Tests  359 passed (359)
$ pnpm run build
csp-estatica: 4 páginas, 4 hashes
$ pnpm exec playwright test e2e/us4-previa.spec.ts --project=celular --project=celular-390 --project=computador --repeat-each=8 -g "cenário 1|cenário 2|escuro|axe"
  96 passed (23.7s)
$ pnpm exec playwright test --project=celular --project=celular-390 --project=computador --repeat-each=2
  6 skipped
  258 passed (1.2m)
$ pnpm exec prettier --check "src/**/*.{ts,tsx}" "e2e/**/*.ts"
All matched files use Prettier code style!
```

JS inicial (scripts de `out/index.html`, gzip nível 9): 9 scripts e **196,5 KB** (meta
≤ 200 KB). Na fase 5 eram 198,9 KB; tirar `paginar` e as métricas do lote inicial deu
folga de 3,5 KB. Fora do inicial ficam:

- o chunk da prévia: 6,0 KB gzip, carregado logo depois da hidratação;
- o da ampliação: 0,7 KB, carregado no primeiro pedido;
- o jsPDF.

Capturas de conferência (fora do repositório; as evidências da research §28 são da fase
de polimento): a ampliação em 1440 px e a prévia em 320 px no tema escuro.

## Phase 7 — US5: usar pelo celular

Guias consultados em 2026-12-07: `form-factor-adaptation` e
`content-first-noise-reduction`.

- A barra fixa é afastada das bordas pela área segura (`env(safe-area-inset-*)`).
- O `scroll-padding-bottom` tem a altura da barra: um elemento focado nunca fica atrás
  dela (WCAG 2.4.11).
- A barra é uma só linha, com menos de 12% da altura da janela.

O padrão da barra é o do ReciboJá, reescrito no OrçaPro, sem importar código de outro
produto.

### T052 — Testes primeiro (vistos falhando)

```text
$ pnpm exec playwright test e2e/us5-celular.spec.ts          # antes de T053
  10 failed (celular e celular-390)          # barra "Ações do orçamento" inexistente
  1 passed (computador: sem barra)
  7 skipped
```

`e2e/us5-celular.spec.ts` (6 testes; os do celular rodam no `celular` e no
`celular-390`):

- **Cenário 1.** Nenhum elemento visível passa da largura da janela, e o
  `scrollWidth` não passa dela. A conferência é feita três vezes:
  - na abertura;
  - com todas as seções abertas, três itens e um endereço longo;
  - depois de baixar o PDF pela barra fixa, sem rolar até a prévia (o PDF tem os três
    itens).
- **Cenário 2.** Com um campo em foco, a barra some, inclusive ao passar de um campo
  para outro, e não sobra nenhum elemento fixo visível. A mensagem de erro do campo
  anterior aparece. Sem campo em foco, a barra volta.
- **Cenário 3.** "Ver prévia" rola até a prévia e põe o foco nela. Com a prévia na
  janela, a barra some; de volta ao topo, a barra reaparece.
- **Medidas da barra.** Tem no máximo 12% da altura da janela e fica encostada no fim
  dela. Os dois alvos têm pelo menos 44 px de altura. Abaixo do rodapé sobra pelo menos
  a altura da barra.
- **axe** com a barra visível.
- **Computador:** não há barra, e a prévia fica na janela, ao lado do formulário.

### T053 — Implementação

- `src/components/acoes.tsx`, `BarraAcoes`:
  - é uma região "Ações do orçamento" com o link "Ver prévia" (`href="#previa"`, que rola
    e foca sem mudar o endereço) e "Baixar PDF";
  - "Baixar PDF" usa o mesmo estado de geração e mostra "Gerando PDF…" com `aria-busy`;
  - fica `fixed` embaixo, com `lg:hidden` e o atributo `hidden` quando não deve
    aparecer.
- `src/components/gerador.tsx`: a barra aparece com `!previaVisivel && !campoEmFoco`.
  - `previaVisivel` vem de um `IntersectionObserver` na `#previa`.
  - `campoEmFoco` vem de `focus`/`blur` no grupo do formulário, só para `input`,
    `select` e `textarea`.
  - `verPrevia` faz `scrollIntoView({ block: "start" })` e
    `focus({ preventScroll: true })`.
- `globals.css`:
  - a barra tem margem interna com `env(safe-area-inset-*)`;
  - abaixo de 1024 px, `scroll-padding-bottom` no `html` e `padding-bottom` no `body`
    reservam 5rem mais a área segura.
- `page.tsx` não mudou: o layout de uma coluna abaixo de 1024 px já vinha da grade do
  gerador (`lg:grid-cols-[7fr_5fr]`), na ordem de contracts/ui.md (apresentação,
  seções, prévia, ações, rodapé). A reserva de espaço ficou no CSS global, e não em
  `page.tsx`, porque precisa valer depois do rodapé.

### Verificação da fase

```text
$ node scripts/check-boundaries.mjs
check-boundaries: 8 pacote(s) verificado(s), nenhuma violação.
$ pnpm run lint          # eslint . (sem erros)
$ pnpm run typecheck     # tsc --noEmit (sem erros)
$ pnpm exec vitest run
 Test Files  14 passed (14)
      Tests  359 passed (359)
$ pnpm run build
csp-estatica: 4 páginas, 4 hashes
$ pnpm exec playwright test e2e/us5-celular.spec.ts          # depois de T053
  7 skipped
  11 passed (4.0s)
$ pnpm exec playwright test --project=celular --project=celular-390 --project=computador --repeat-each=2
  20 skipped
  280 passed (1.3m)
$ pnpm exec prettier --check "src/**/*.{ts,tsx}" "e2e/**/*.ts"
All matched files use Prettier code style!
```

Os 20 pulados, contados nas duas repetições, são os 6 de antes mais os 14 desta fase:
cada teste do US5 roda só no celular ou só no computador.

O JS inicial ficou com 9 scripts e **196,9 KB** (gzip nível 9; meta ≤ 200 KB). Na fase 6
eram 196,5 KB, então a barra somou 0,4 KB. A conferência visual foi feita numa captura
fora do repositório: a barra em 320 px, com "Ver prévia" e "Baixar PDF".

## Phase 8 — US6: proteger os meus dados e os do cliente

Guias consultados em 2026-12-07: nenhum guia do Modern Web Guidance trata do aviso de
saída (buscas "unsaved changes leave page warning" e "beforeunload bfcache"). O guia
`performance` fala do bfcache só pelo cabeçalho `no-store`, que não se aplica. Segue o
research §9: o ouvinte `beforeunload` existe só enquanto há alterações, para não tirar a
página do back/forward cache.

O teste segue o padrão do `us6-privacidade` do ReciboJá, reescrito no OrçaPro, sem
importar código de outro produto.

### T054 — Testes primeiro (vistos falhando)

```text
$ pnpm exec playwright test e2e/us6-privacidade.spec.ts      # antes de T055
  9 failed     # aviso de saída com alterações (2 testes) e mensagem de FR-064, × 3 projetos
  6 skipped    # test.fixme das partes de US7–US9
  18 passed    # proteções que já existiam (rede, armazenamento, recarga, texto literal)
```

`e2e/us6-privacidade.spec.ts` (11 testes por projeto: `celular`, `celular-390`,
`computador`), com valores fictícios e incomuns, para que qualquer vazamento seja
reconhecível:

- **Cenário 1 (rede).** O fluxo é preencher tudo, baixar o PDF, passar o foco e rolar a
  página. Nenhuma requisição contém os valores, nem codificados para URL, nem só os
  dígitos, nem palavras soltas: o teste confere URL, cabeçalhos e corpo. Nenhuma
  requisição vai para outra origem, todas são `GET` ou `HEAD`, e nenhuma CSP é violada
  (nem pelo evento `securitypolicyviolation`, nem pelo console).
- **Cenário 2 (armazenamento).** O endereço da página fica sem busca e sem `#`. O
  `localStorage` só pode ter `orcapro-tema`. O `sessionStorage`, o IndexedDB, o Cache
  Storage e os cookies ficam vazios. Recarregar, fechar e reabrir, ou sair e voltar pelo
  histórico, mostra o formulário vazio, e a prévia não traz nenhum dado.
- **Cenário 3 (aviso de saída).**
  - Sem alterações, recarregar e fechar não avisam.
  - Com alterações, fechar avisa; cancelando, a página e os dados ficam. Recarregar
    também avisa; aceitando, a página volta vazia.
  - Voltar o campo ao valor original tira o aviso: a comparação é pelos dados, não por
    "já editou".
  - Baixar o PDF não conta como salvar, então o aviso continua (FR-061).
- **Cenário 4.** A mensagem de processamento local está na prévia, com o aviso de perda
  de FR-064.
- **Texto literal.** `<script>` e `<img onerror>` digitados aparecem como texto na folha
  e no PDF, sem nenhum elemento criado, sem diálogo e sem violação de CSP.

**Partes adiadas, em `test.fixme`.** Ainda não existem o logotipo, salvar e abrir o
arquivo e a impressão (US7–US9). Duas verificações dependem deles:

- a rede nesses fluxos;
- o aviso que não deve aparecer depois de salvar.

Elas serão completadas pelas fases que criam esses recursos (T056, T059, T062). É a
ordem prevista nas dependências do `tasks.md`: rodar T054 por inteiro depois de T058 e
T061.

### T055 — Implementação

- **`src/lib/saida.ts`.** `avisarAoSair()` registra o ouvinte `beforeunload` e devolve a
  função que o remove. O ouvinte chama `preventDefault()`, sem texto próprio.
- **`gerador.tsx`.**
  - `EstadoTela.referencia` é `null` no estado inicial. A referência inicial é a
    `impressaoDigital` do estado inicial com o "hoje" do navegador.
  - `alterado` compara as impressões digitais do estado atual e da referência.
  - Um `useEffect` liga o aviso enquanto `alterado` for verdadeiro.
  - Baixar o PDF não mexe na referência. US7 vai gravá-la ao salvar e ao abrir.
- **`acoes.tsx`.** A mensagem de processamento local ganhou a frase: "Nada fica guardado
  no navegador: fechar ou recarregar a página sem salvar o arquivo do orçamento apaga os
  dados." (FR-064).

```text
$ pnpm exec playwright test e2e/us6-privacidade.spec.ts      # depois de T055
  6 skipped
  27 passed (5.7s)
$ pnpm exec playwright test e2e/us6-privacidade.spec.ts --repeat-each 5
  30 skipped
  135 passed (26.4s)
$ pnpm lint                     # check-boundaries + eslint, exit 0
$ pnpm exec turbo run typecheck test --filter=@nativcode/orcapro-web
 Test Files  14 passed (14)
      Tests  359 passed (359)
$ pnpm exec turbo run test:e2e --filter=@nativcode/orcapro-web    # build + E2E, 2 vezes
csp-estatica: 4 páginas, 4 hashes
  16 skipped
  167 passed (46.8s)
  16 skipped
  167 passed (45.7s)
```

São 183 testes, 61 por projeto. Os 16 pulados se dividem assim:

- os 6 `fixme` desta fase;
- os 10 que só rodam no celular ou só no computador (fases 6 e 7).

O JS inicial ficou com 9 scripts e **197,8 KB** (gzip nível 9; meta ≤ 200 KB). Na fase 7
eram 196,9 KB, então o aviso de saída e a impressão digital no lote inicial somaram
0,9 KB.

O `pnpm format:check` da raiz acusa só `specs/006-reciboja-mvp/validation.md`, que já
estava assim (último commit 9213a50) e não foi alterado nesta fase. Os arquivos desta
fase passam no Prettier.

## Phase 9 — US7: salvar e reabrir um orçamento

Guias consultados em 2026-12-07 (Modern Web Guidance), buscas "confirmation modal
dialog", "file input cancel event" e "accessible status message announcement":

- **`dialog`**: `<dialog>` com `showModal()` e `<form method="dialog">`; `autofocus` em
  "Cancelar" (ação segura); decisão pelo `returnValue`, lido no `close` e zerado em
  seguida; `Esc` vale como cancelar. Sem `role`, `aria-modal`, foco preso manual nem
  tratamento de `Esc`.
- **`toolbar`**, seção "Action buttons and feedback": o resultado de uma ação sem estado
  visível (salvar) vai para uma região `role="status"` que existe sempre no DOM. A
  página já tem a região `#anuncio`. As três ações ficaram como botões simples, sem
  `role="toolbar"`: não são controles de um editor, e a navegação por setas não se
  aplica.

Nenhum guia trata do evento `cancel` do `<input type="file">`. Cancelar a escolha não
dispara `change` com arquivo, e o app não faz nada nesse caso (E30).

### T056 — Testes (vistos falhando)

Os testes foram escritos junto com a implementação. Para ver a falha, rodei o spec
contra o build da fase 8 (`git stash` só de `src/` e `pnpm build`):

```text
$ pnpm exec playwright test e2e/us7-arquivo.spec.ts --project=computador --timeout=8000
PASS (0) FAIL (14)    # barra, selo e botões inexistentes
```

`e2e/us7-arquivo.spec.ts` tem 14 testes por projeto (`celular`, `celular-390`,
`computador`), com download real do JSON e abertura pelo seletor de arquivo:

- **Cenário 1.**
  - Orçamento completo: arquivo canônico (indentação de 2, chaves na ordem do contrato,
    números como texto canônico, sem `id`) e nome `orcamento-ORC-77.json`.
  - Retorno em linha e anunciado "Arquivo do orçamento gerado. Confira a pasta de
    downloads.", sem "salvo no disco". O selo passa a "Salvo em arquivo".
  - Rascunho com obrigatórios vazios e sem itens: salva, sem erro visível, com nome pela
    emissão.
  - E-mail com formato inválido bloqueia: nenhum download, foco e `aria-invalid` no
    campo, anúncio "Revise 1 campo antes de salvar o orçamento.".
- **Cenário 2.**
  - Salvar, "Novo orçamento" (sem pergunta, porque está salvo; foco em "Nome ou razão
    social") e abrir o arquivo salvo: todos os controles do formulário e o texto da
    prévia, inclusive os totais, voltam idênticos. Salvar de novo gera o mesmo arquivo,
    byte a byte.
  - As fixtures `valido-completo` (ida e volta igual à fixture), `valido-rascunho` e
    `valido-com-logotipo` abrem. O logotipo é reprocessado e gravado de novo como PNG.
- **Cenário 3.**
  - Com alterações, abrir pede "Substituir o orçamento atual?", com foco em "Cancelar" e
    axe sem violações. Cancelar pelo botão ou por `Esc` não muda nada e devolve o foco a
    "Abrir orçamento". "Substituir" aplica o arquivo.
  - O mesmo arquivo pode ser aberto duas vezes seguidas.
  - Cancelar a escolha não muda nada (E30).
- **Cenário 4.**
  - Cada fixture inválida é recusada com a mensagem de FR-053, sem diálogo e sem mudar
    nenhum controle nem a prévia: não JSON, formato, número, cor, limite, caractere e
    logotipo. A versão futura recebe a mensagem específica (E26).
  - O arquivo acima de 4 MB é gerado no teste e também é recusado.
  - O aviso some na próxima alteração.
  - `prototipo.json` abre sem poluir `Object.prototype`.
- **Cenário 5.** "Novo", "Abrir" e "Salvar" têm fundo diferente do de "Baixar PDF". O
  aviso de perda aparece na barra. Axe sem violações.
- **Cenário 6.**
  - Alterar depois de salvar volta o selo a "Alterações não salvas" e tira o retorno.
  - Baixar o PDF não marca como salvo.
  - "Novo" e "Abrir" pedem confirmação, e recarregar avisa.
  - Logo depois de salvar ou de abrir, recarregar não avisa.

Também deixou de ser `test.fixme` o teste do us6 "depois de salvar o arquivo, sair não
avisa", como previsto na fase 8. O `fixme` do cenário 1 do us6 (rede com logotipo,
arquivo e impressão) continua até US8 e US9.

### T057 e T058 — Implementação

- **`src/lib/ler-arquivo.ts`** (chunk carregado só ao escolher um arquivo). A ordem é a
  de contracts/arquivo.md:
  1. Recusa acima de 4 MB pelo `file.size`, antes de ler.
  2. Lê o texto. **Ajuste em relação ao `tasks.md`**: em vez de `file.text()`, usa
     `TextDecoder("utf-8", { fatal: true })` sobre `arrayBuffer()`. O `file.text()`
     trocaria bytes inválidos por U+FFFD, e o contrato pede "JSON válido em UTF-8".
  3. Valida com `lerArquivoOrcamento`.
  4. Reprocessa o logotipo como um upload. `createImageBitmap` precisa dar as mesmas
     dimensões do cabeçalho; o PNG é redesenhado em canvas (lado maior ≤ 800 px) e
     conferido de novo por `lerLogotipoDataUrl`. Qualquer falha recusa o arquivo
     inteiro (E29).
- **`src/domain/abrir-arquivo.ts`** (novo). A leitura (`lerArquivoOrcamento`,
  `ResultadoArquivo` e as mensagens de recusa) saiu de `domain/arquivo.ts` sem nenhuma
  mudança de lógica; `arquivo.ts` ficou com o formato, os limites e a serialização. O
  motivo é o JS inicial: com o mesmo módulo importado pelo gerador e pelo chunk de
  abertura, o Turbopack passou a pôr a leitura inteira no lote inicial (+4,3 KB, total
  202,1 KB). `arquivo.test.ts` e `salvamento.test.ts` só mudaram o import.
- **`src/components/confirmar.tsx`**: `useConfirmacao()` devolve `confirmar(pedido)`,
  uma `Promise<boolean>`, e o elemento a renderizar. O `<dialog>` fica em
  `confirmar-dialogo.tsx`, carregado no primeiro pedido, pelo mesmo motivo de JS
  inicial.
- **`src/components/barra-orcamento.tsx`**:
  - `<h2 id="seu-orcamento">` "Seu orçamento", que saiu de `page.tsx` porque depende do
    estado do gerador.
  - Selo "Exemplo", "Alterações não salvas" ou "Salvo em arquivo".
  - "Novo orçamento" (fantasma) e "Abrir orçamento" e "Salvar orçamento" (contornadas),
    com ícones. Nenhuma usa a cor primária.
  - Input de arquivo oculto (`accept=".json,application/json"`), com `value` zerado
    depois de cada escolha.
  - Retorno em linha (erro com ícone, em Destructive) e o aviso de perda.
- **`gerador.tsx`**:
  - Ações novas do reducer:
    - `salvo` grava a referência.
    - `aberto` substitui o orçamento. A emissão passa a ser a do arquivo, e editados,
      tocados, `tentouGerar` e o aviso de desfazer são zerados. A referência passa a ser
      o orçamento aberto.
    - `revelar` mostra só os campos com formato inválido que impediram o salvamento,
      sem mostrar os obrigatórios vazios do rascunho.
    - `novo` volta ao estado inicial.
  - O retorno em linha guarda a impressão digital do orçamento em que foi dado e só
    aparece enquanto ela não muda ("some na próxima alteração").
- **"Novo orçamento" ligado nesta fase.** O botão faz parte da barra (T058), e o diálogo
  e o reducer já existiam. A confirmação, a volta ao estado inicial e o foco em "Nome ou
  razão social" estão prontos e cobertos aqui pelos cenários 2 e 6. T064 e T065 (US10)
  continuam abertos para os testes próprios e o registro da história.

```text
$ pnpm exec playwright test e2e/us7-arquivo.spec.ts --timeout=20000
PASS (42) FAIL (0)
$ pnpm exec playwright test e2e/us7-arquivo.spec.ts --repeat-each 5
  210 passed (43.2s)
$ pnpm exec playwright test e2e/us7-arquivo.spec.ts e2e/us6-privacidade.spec.ts --repeat-each 5
PASS (360) FAIL (0)
$ pnpm lint                     # check-boundaries (nenhuma violação) + eslint, exit 0
$ pnpm exec turbo run typecheck test test:e2e --filter=@nativcode/orcapro-web --force
 Test Files  14 passed (14)
      Tests  359 passed (359)
csp-estatica: 4 páginas, 4 hashes
  13 skipped
  212 passed (51.7s)
```

São 225 testes, 75 por projeto. Os 13 pulados se dividem assim:

- 3 `fixme` (cenário 1 do us6, um por projeto);
- 10 que só rodam no celular ou só no computador (fases 6 e 7).

O JS inicial ficou com 9 scripts e **199,5 KB** (204.291 bytes, gzip nível 9; meta
≤ 200 KB). Na fase 8 eram 197,8 KB. A barra, o salvamento e a abertura no gerador
somaram 1,7 KB; a leitura do arquivo e o diálogo ficam em chunks à parte. A folga é de
0,5 KB: as fases 10 e 11 (logotipo e impressão) precisam carregar o que for novo sob
demanda.

O Prettier passa em `apps/orcapro/**/*.{ts,tsx}` e `specs/007-orcapro-mvp/*.md`.

## Phase 10 — US8: personalizar o documento

Guias consultados em 2026-12-07 (Modern Web Guidance), buscas "image file upload
preview", "color swatch radio group" e "brand consistent forms":

- **`brand-consistent-forms`**: rádios e caixas nativos com a `accent-color` da
  interface, que `ui/opcao.tsx` já aplica (primária, ≥ 3:1 nos dois temas). Nenhum
  controle redesenhado, então o fallback com o input escondido do guia não se aplica. A
  cor do documento nunca vira `accent-color`: ela é só do documento (FR-030).
- **`browser-ui-theming`**, "Multiple choice controls": cada cor é um
  `<input type="radio">` dentro do `<label>`, com a amostra e o nome visíveis. "Outra
  cor" é o `<input type="color">` nativo, com rótulo próprio.

Nenhum guia trata da miniatura de imagem enviada. Ela é um `<img>` com a `data:` URL
gerada no dispositivo, com `width` e `height` reais (sem salto de layout).

### T059 — Testes (vistos falhando)

Rodei o spec contra o build da fase 9, antes de qualquer mudança em `src/`:

```text
$ pnpm exec playwright test e2e/us8-personalizacao.spec.ts --project=computador
  18 failed            # seção 7 sem conteúdo
```

`e2e/us8-personalizacao.spec.ts` tem 18 testes por projeto. As imagens são geradas no
próprio teste: canvas do navegador para PNG, JPEG e WebP, e bytes montados à mão para
os cabeçalhos inválidos. Nenhuma imagem de terceiros.

- **Cenário 1.**
  - PNG, JPEG e WebP de 300 × 100: miniatura, "Logotipo carregado." anunciado,
    "Substituir" e "Remover". Na prévia, a imagem é PNG com proporção 3:1 natural e
    exibida; na miniatura também, descontados o respiro e a borda. O PDF tem
    `/Subtype /Image`.
  - PNG transparente: canto com alfa 0 e centro com alfa 255 depois do reencode.
  - E24: 2400 × 600 vira 800 × 200.
  - "Substituir" troca a proporção na prévia. "Remover" tira da miniatura e da prévia,
    anuncia "Logotipo removido." e põe o foco em "Enviar logotipo".
  - Nenhuma requisição (URL ou corpo) traz trechos da `data:` URL nem dos bytes
    originais, nem depois de baixar o PDF.
- **Cenário 2.** Com um logotipo carregado, cada recusa mostra a mensagem do contrato em
  linha e anunciada, ligada a "Substituir" por `aria-describedby`, e a miniatura e a
  prévia continuam com o logotipo anterior:
  - SVG e texto renomeado para `.png`: "Formato não aceito. Envie PNG, JPEG ou WebP.";
  - acima de 2 MB: "Arquivo acima de 2 MB.";
  - 7000 px num lado: "Imagem grande demais (máximo de 6000 px por lado).";
  - E25, cabeçalho PNG com conteúdo inválido: "Não foi possível ler a imagem.".

  Sem logotipo anterior, a recusa deixa sem logotipo (axe sem violações), e uma imagem
  válida depois disso limpa o erro.

- **Cenários 3 e 4.**
  - Oito rádios, "Laranja (padrão)" marcado e a nota "A cor muda só o orçamento, não o
    OrçaPro.".
  - "Azul" muda `--cor-documento` da folha e a cor dos textos em destaque. `--primaria`,
    `--secundaria`, o fundo da página e o fundo de "Baixar PDF" ficam iguais.
  - "Outra cor" escura (`#14532d`) é aceita e desmarca as sugeridas.
  - `#FDE68A` é recusada com a mensagem de FR-029, em linha e anunciada. A folha continua
    em "Roxo", o rádio continua marcado e o seletor volta a `#6d28d9`. Escolher outra
    cor limpa a mensagem. Axe sem violações.
- **Cenário 5.**
  - As duas opções começam desligadas.
  - Ligadas, a prévia e o PDF terminam com as assinaturas depois do total. Na última
    página do PDF ficam o nome do fornecedor, "Assinatura do fornecedor", "Aceite do
    cliente", o nome do cliente e "Data: ****/****/______".
  - Desligadas, nada disso aparece. Com só o aceite, aparece só o aceite.
- **FR-009.** A seção fechada resume "Com logotipo · cor verde-petróleo · assinatura do
  fornecedor". Axe sem violações com tudo preenchido.

O `fixme` do cenário 1 do us6 continua: ele junta logotipo, arquivo e impressão, e a
impressão chega na US9. A parte do logotipo na rede está coberta pelo us8.

### T060 e T061 — Implementação

- **`src/lib/logotipo.ts`** (chunk à parte). `carregarLogotipo(arquivo)` segue a ordem
  de research §13:
  1. recusa acima de 2 MB pelo `file.size`, antes de ler;
  2. `identificarImagem` (assinatura e cabeçalho, 6000 px e 24 MP) antes de decodificar;
  3. `createImageBitmap` com o tipo da assinatura, não o do arquivo;
  4. `redesenhar`: canvas com o lado maior até 800 px, PNG conferido por
     `lerLogotipoDataUrl`, `bitmap.close()` e canvas zerado ao terminar.

  As quatro mensagens são as de contracts/ui.md. `lib/ler-arquivo.ts` passou a usar o
  mesmo `redesenhar` para o logotipo de um arquivo aberto, depois de conferir as
  dimensões do cabeçalho como antes.

- **`src/components/secoes/personalizacao.tsx`** (chunk à parte, carregado logo depois
  da hidratação, como a prévia):
  - Logotipo: grupo "Logotipo (opcional)", com miniatura (`alt="Logotipo carregado"`),
    o mesmo botão como "Enviar logotipo" ou "Substituir" (o foco não se perde ao
    carregar), "Remover", a ajuda "PNG, JPEG ou WebP, até 2 MB." e a recusa em linha.
    Se a pessoa escolher outro arquivo antes do primeiro terminar, só o último conta.
  - Cor: `<fieldset>` "Cor de destaque do documento", com os oito rádios em grade
    `auto-fill` (uma coluna em 320 px, três no computador), "Outra cor" e a nota. A cor
    livre é conferida no `change`, não a cada `input` do arraste. Recusada, o seletor
    volta à cor anterior. A mensagem vem de `mensagemDeErro` (a mesma da validação).
  - `<fieldset>` "Espaços no fim do documento" com as duas caixas.
- **`gerador.tsx`**: a seção 7 com o ícone de paleta, o resumo da seção fechada
  (`Com logotipo` ou `Sem logotipo`, o nome da cor, e as assinaturas ligadas) e a ação
  `personalizacao` no reducer. Mudar a personalização marca o orçamento como alterado,
  pela impressão digital.

Duas mudanças para caber no JS inicial (a seção somou 669 bytes; total de 200,16 KB):

- **`src/domain/documento-previa.ts`** (novo): `documentoDaPrevia` saiu de
  `orcamento.ts` sem mudança de lógica, e a prévia passou a montar o documento a partir
  do formulário e do "hoje". Assim o exemplo vai no chunk da prévia. `interpretar`
  passou a ser exportado de `orcamento.ts`. `orcamento.test.ts` e `pdf.test.ts` só
  mudaram o import.
- **`src/components/previa/icones-previa.tsx`** (novo): `IconeSetaEsquerda`,
  `IconeSetaDireita`, `IconeAmpliar` e `IconeFechar`, usados só pela prévia e pela
  ampliação, saíram de `icones.tsx`. Importados do mesmo módulo que o gerador usa, eles
  iam para o lote inicial. `Icone`, a base, passou a ser exportada.

Ajuste de teste, fora do us8: `verificarAcessibilidade` (e2e/helpers.ts) agora espera
as animações e transições em curso terminarem antes do axe. Com a seção 7 existindo,
o teste de axe do us3, que abre a seção 6 e audita na hora, falhou em 9 de 30
repetições. No meio da abertura, a área de texto da seção 6 ainda está recortada sob o
resumo da seção 7, e o `target-size` a acusava de encoberta. Com a espera, foram 30 de 30. O resultado com a tela parada não muda.

```text
$ pnpm exec playwright test e2e/us8-personalizacao.spec.ts
  54 passed (13.3s)
$ pnpm exec playwright test e2e/us8-personalizacao.spec.ts --repeat-each 5
  270 passed (54.6s)
$ pnpm exec playwright test e2e/us3-desconto.spec.ts -g "acessibilidade" --repeat-each 10
  30 passed (15.5s)
$ pnpm lint                     # check-boundaries (nenhuma violação) + eslint, exit 0
$ pnpm exec turbo run typecheck test build test:e2e --filter=@nativcode/orcapro-web --force
 Test Files  14 passed (14)
      Tests  359 passed (359)
csp-estatica: 4 páginas, 4 hashes
  13 skipped
  266 passed (1.1m)
 Tasks:    4 successful, 4 total
```

São 279 testes, 93 por projeto. Os 13 pulados são os mesmos da fase 9.

Conferência visual: a seção 7 aberta, com logotipo carregado e uma cor recusada, em
320 px no tema claro e em 1280 px no tema escuro. Nada transborda, os nomes das cores
não quebram e a recusa aparece com ícone.

O JS inicial ficou com 9 scripts e **199,98 KB** (204.776 bytes, gzip nível 9; meta
≤ 200 KB). Na fase 9 eram 199,5 KB. A folga agora é de **24 bytes**, então a fase 11
(impressão) precisa abrir espaço antes de acrescentar código ao lote inicial. Por
exemplo, pode levar a impressão para um chunk carregado no clique.

## Phase 11 — US9: imprimir o orçamento

Guias consultados em 2026-12-07 (Modern Web Guidance), buscas "print stylesheet page
breaks" e "print media page size": nenhum trata de CSS de impressão. O desenho segue
contracts/documento.md, "Prévia e impressão".

### T062 — Testes (vistos falhando)

Rodei o spec contra o build da fase 10, antes de qualquer mudança em `src/`:

```text
$ pnpm exec playwright test e2e/us9-imprimir.spec.ts --project=computador
  7 failed             # sem "Imprimir orçamento"
```

`e2e/us9-imprimir.spec.ts` tem 7 testes por projeto. `window.print` é trocado por um
registro que guarda, em cada chamada, quantas folhas estavam prontas e se as imagens
já tinham carregado. Sem o `afterprint`, as folhas ficam no DOM e
`emulateMedia({ media: "print" })` mostra o que seria impresso. O `page.pdf()` do
Chromium imprime de fato, com o CSS de impressão.

- **Posição.** "Imprimir orçamento" é o botão logo depois de "Baixar PDF".
- **Cenário 1, 3 páginas.** 30 itens de descrição longa dão 3 páginas, conforme a sonda:
  2 páginas a partir de 12 itens, 3 a partir de 25 e 4 a partir de 39.
  - `window.print` é chamado uma vez, com 3 folhas prontas.
  - Na tela, as folhas de impressão não aparecem.
  - Na impressão, só as 3 folhas aparecem: nenhum campo, botão, cabeçalho, prévia ou
    selo "Exemplo".
  - Cada folha mede 210 × 297 mm, tem fundo branco e `break-after: page`, menos a
    última (`auto`), para não sobrar folha em branco.
  - O `page.pdf()` dá 3 páginas de 595 × 842 pt, com o mesmo texto do PDF baixado,
    página a página.
- **Cenário 1, outros casos.**
  - No tema escuro, a folha impressa continua branca, com o texto `#292524`.
  - Com logotipo, a imagem já está carregada quando `window.print` é chamado.
- **Cenário 2.** Inválido, imprimir faz a mesma validação do PDF:
  - foco no primeiro campo, `aria-invalid` e "Adicione pelo menos um item.";
  - "Revise 3 campos antes de gerar o orçamento." anunciado;
  - nenhuma chamada a `window.print` e nenhuma folha no DOM.

  Com dois campos ainda faltando, anuncia "Revise 2 campos…". Válido, imprime uma vez.

- **Depois.** O `afterprint` tira as folhas do DOM e o foco continua no botão. Imprimir
  não conta como salvar (FR-061): sair da página ainda mostra o aviso.
- **axe.** Sem violações.

O `test.fixme` do cenário 1 do us6 virou teste. Logotipo, salvar, recarregar, abrir o
arquivo salvo e imprimir: nenhum dado em URL, cabeçalho ou corpo de requisição, nada
para outra origem, só `GET`/`HEAD` e nenhuma violação de CSP. A conferência da rede
virou a função `conferirRede`, usada pelos dois testes do cenário 1.

### T063 — Implementação

- **`components/acoes.tsx`.** "Imprimir orçamento" (`secundaria`, largura total, ícone
  de impressora) vem logo depois de "Baixar PDF". A barra fixa do celular não muda:
  ela continua com "Ver prévia" e "Baixar PDF" (contracts/ui.md).
- **`components/gerador.tsx`.** `imprimir()` usa o mesmo `preparar()` do PDF. Se for
  válido, guarda o documento no estado e renderiza `Impressao` (lazy) dentro de
  `Suspense`. Não mexe na referência de salvamento.
- **`components/previa/impressao.tsx`** (chunk à parte).
  - Pagina o documento validado com `paginar` e desenha todas as folhas com a mesma
    `Folha` da prévia.
  - As folhas vão para um portal direto no `<body>`.
  - `window.print()` só é chamado depois de `document.fonts.ready` e do `decode()` das
    imagens. O `afterprint` limpa o estado.
  - O `limpar` é o `set` do estado, que é estável: uma nova renderização do gerador não
    imprime de novo. Uma chamada cancelada não imprime, inclusive no Strict Mode.
- **`app/globals.css`.**
  - `@page { size: A4; margin: 0 }`.
  - `.impressao` fica oculto na tela. Na impressão, tudo o que não é `.impressao` some
    do `<body>`, inclusive o espaço da barra do celular.
  - Folhas em 1:1 (`--mm: 1mm`, 210 × 297 mm, sem sombra) com
    `print-color-adjust: exact`.
  - `break-after: page` em todas as folhas, menos a última.

JS inicial (research §22). Só a impressão levaria o JS inicial a 200,18 KB, acima da
meta. Duas mudanças abriram espaço:

- **Textos dos diálogos.** Os textos de "Novo" e "Substituir" foram para o chunk do
  diálogo (`confirmar-dialogo.tsx`). `confirmar()` agora recebe `"novo"` ou
  `"substituir"`.
- **`lib/pdf.ts`.** O módulo era importado de forma estática por `acoes.tsx` e por isso
  entrava no lote inicial, com o carregamento de fontes e a conversão para base64.
  Agora ele é carregado no pré-carregamento de "Baixar PDF" ou no pedido. Uma falha ao
  carregá-lo vira a mesma mensagem de falha (FR-047). O limite de 20 s continua valendo
  para a geração.

O JS inicial ficou com 9 scripts e **199,2 KB** (203.987 bytes, gzip nível 9; meta
≤ 200 KB). Na fase 10 eram 199,98 KB. A folga agora é de 813 bytes.

Conferência visual:

- Ações em 320 px no tema claro e em 1440 px no tema escuro: os dois botões em largura
  total e a hierarquia primária e secundária legível.
- O PDF de `page.pdf()` com 26 itens: 2 páginas A4 (594,96 × 841,92 pt), só o
  documento, com a faixa da tabela.

```text
$ pnpm exec playwright test e2e/us9-imprimir.spec.ts
  21 passed (10.4s)
$ pnpm exec playwright test e2e/us9-imprimir.spec.ts e2e/us6-privacidade.spec.ts --repeat-each 4
  216 passed (1.2m)
$ pnpm lint                     # check-boundaries (nenhuma violação) + eslint, exit 0
$ pnpm exec turbo run typecheck test build test:e2e --filter=@nativcode/orcapro-web --force
  Test Files  14 passed (14)
  Tests  359 passed (359)
  290 passed, 10 skipped (1.2m)
  Tasks:    4 successful, 4 total
```

Os 10 testes pulados são `test.skip` por projeto (us2 e us5: medidas que valem só em
320 px, só no layout de duas colunas etc.). Na fase 10 eram 13: o `fixme` do us6, um
por projeto, agora roda e passa. Não sobra nenhum `fixme` nos E2E.

## Phase 12 — US10: começar um novo orçamento

Sem mudança de interface: o botão "Novo orçamento" e o diálogo já existiam desde a fase 9
(T057, T058). Por isso a skill `modern-web-guidance` não foi consultada de novo. O
diálogo segue o guia `dialog` registrado na fase 9.

### T064 — Testes

`e2e/us10-novo.spec.ts` tem 6 testes por projeto:

- **Cenário 1.** Com alterações não salvas, o diálogo mostra o título e o texto de
  contracts/ui.md, com o foco em "Cancelar", e passa no axe. "Cancelar" e `Esc` não
  mudam nada: campos, aviso de desfazer, seção aberta e selo ficam como estavam, e o
  foco volta ao botão.
- **Cenário 2.** "Começar novo" leva ao estado inicial:
  - campos vazios e um só item;
  - sem aviso de desfazer (`Removido` descartado);
  - seções 1 a 4 abertas e 5 a 7 fechadas;
  - selo "Exemplo" na barra e na prévia, sem retorno de arquivo;
  - foco em "Nome ou razão social" do fornecedor.

  Um segundo "Novo" não pergunta nada, e recarregar não dispara o aviso ao sair.

- **Cenário 3.** Nada é perguntado em três casos: página vazia, dado apagado de volta ao
  vazio, e depois de salvar.

Os testes não foram vistos falhando. O comportamento já estava implementado pela fase 9
(`novo()` em `gerador.tsx`, ação `novo` no reducer, pedido `"novo"` em `confirmar.tsx`),
então passaram na primeira execução.

### T065 — Implementação

Nenhuma mudança em `src/`. Conferi a ligação existente contra FR-055 e data-model.md
(Referencia):

- `novo()` só chama `confirmar("novo")` se `alterado`.
- Depois, despacha `{ tipo: "novo" }` com `flushSync`. O reducer devolve `criarEstado()`:
  formulário inicial, `referencia: null` (volta à referência inicial), `removido: null`
  e seções 1 a 4.
- Por fim, limpa o retorno do arquivo e põe o foco em `fornecedor.nome`.

```text
$ pnpm exec playwright test e2e/us10-novo.spec.ts e2e/us7-arquivo.spec.ts \
    --project=celular --project=celular-390 --project=computador
  60 passed
$ pnpm exec playwright test e2e/us10-novo.spec.ts --project=celular \
    --project=celular-390 --project=computador --repeat-each 4
  72 passed
$ pnpm lint                     # check-boundaries (nenhuma violação) + eslint, 6 tasks, exit 0
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/orcapro-web
  Test Files  14 passed (14)
  Tests  359 passed (359)
  Tasks:    4 successful, 4 total
$ pnpm exec turbo run test:e2e --filter=@nativcode/orcapro-web
  308 passed, 10 skipped (2.0m)
```

Os 10 pulados são os mesmos `test.skip` por projeto da fase 11.

## Phase 13 — US11: escolher o tema

Guias consultados em 2026-12-07 (Modern Web Guidance), busca "dark mode toggle": guia
`dark-mode-toggle`.

- **Seguido.** Dois estados: o sistema e o oposto dele. O alvo é o oposto do tema
  exibido, e a chave sai quando o alvo é o do sistema. A comparação com o sistema só
  acontece no clique, e nunca é refeita depois. Script inline mínimo antes da primeira
  pintura, com `try/catch`. Sincronização pelo evento `storage`. Os dois nomes do botão
  ficam no HTML, e o CSS esconde o do tema que não está exibido, sem depender de JS.
- **Divergência mantida.** O guia hoje aplica a escolha num `<meta name="color-scheme">`.
  O OrçaPro mantém o atributo `data-color-scheme` no `<html>`, que é a decisão de
  research §18, o padrão do site e do ReciboJá, e o que o `globals.css` já tratava. O
  efeito é o mesmo: a base continua `light dark` e, sem JavaScript, a página segue o
  sistema.
- **Botão no cabeçalho.** O guia desaconselha um alternador sempre visível. Ele fica no
  cabeçalho porque é o que contracts/ui.md ("Estrutura e marcos") define.

**Exceção de lint autorizada.** O script de tema precisa estar inline no `<head>`, e no
React isso exige `dangerouslySetInnerHTML`. A regra de research §23 proíbe esse atributo.
O responsável autorizou em 2026-12-07 uma única exceção, igual à do ReciboJá e do site:
`SCRIPT_TEMA` é uma constante do código, sem texto do usuário nem do arquivo. Há um
`eslint-disable-next-line` comentado em `layout.tsx`, e research §23 foi atualizado.

### T066 — Testes (vistos falhando)

Rodei o spec contra o build da fase 12, antes de qualquer mudança em `src/`:

```text
$ pnpm exec playwright test e2e/us11-tema.spec.ts --project=computador
  4 passed, 7 failed       # sem alternador de tema nem script
```

Os 4 que passavam são os três axe e o de valor salvo desconhecido, que valem sem tema.

`e2e/us11-tema.spec.ts` tem 11 testes por projeto:

- **Primeira visita.** Segue o sistema, sem escolha salva (cenário 1).
- **Troca e volta.** Trocar grava `light`/`dark` e mantém dados e prévia; recarregar
  preserva a escolha. Voltar ao tema do sistema remove a chave (cenário 2).
- **Sem piscar.** Com os bundles bloqueados, a escolha salva vale na primeira pintura, e
  o nome certo do botão já vem do HTML estático (cenário 2).
- **Armazenamento bloqueado.** A troca vale na visita, sem erro no console.
- **Outra aba.** A escolha feita lá é aplicada pelo evento `storage`.
- **Valor desconhecido.** Um valor salvo fora de `light`/`dark` é ignorado.
- **Documento.** A folha fica branca, com texto `#292524`, no escuro do sistema e no
  escuro escolhido.
- **Acessibilidade.** axe nos temas claro e escuro do sistema, e no escuro escolhido com
  o sistema claro.

Duas correções fora do spec novo:

- **`e2e/helpers.ts`.** `verificarAcessibilidade` passou a usar `esperarAnimacoes`, que
  espera só as animações de elementos renderizados. Depois da troca de tema, os botões
  dentro de seções fechadas (`content-visibility: hidden`) e da barra oculta do celular
  ficam com transições de cor que o Chromium nunca avança, e a espera antiga travava até
  o tempo limite.
- **`e2e/us6-privacidade.spec.ts`.** A verificação do valor da chave de tema esperava
  `claro`/`escuro`, mas data-model.md define `light`/`dark`. Ela não rodava antes, porque
  nenhum tema era salvo naquele teste.

### T067 — Implementação

- **`components/theme-script.ts`.** `CHAVE_TEMA = "orcapro-tema"` e `SCRIPT_TEMA`. O
  script só aceita `light` ou `dark`, e uma falha ao ler o armazenamento é ignorada.
- **`components/theme-toggle.tsx`.** Botão de 44 × 44 px com sol ou lua e o nome da
  ação ("Usar tema escuro" ou "Usar tema claro"). Ouve o evento `storage` (`key` nulo
  vale como armazenamento limpo).
- **`app/layout.tsx`.** O script entra no `<head>`, com `suppressHydrationWarning` no
  `<html>`.
- **`app/page.tsx`.** O botão fica no fim do cabeçalho. Marca e assinatura passaram para
  um grupo próprio: em 320 px, a assinatura quebra a linha e o botão fica na primeira.
- **`app/globals.css`.** `.alternar-tema` mostra o nome do tema exibido, pela escolha
  salva ou por `prefers-color-scheme`.
- **CSP.** `csp-estatica: 4 páginas, 5 hashes`. O SHA-256 de `SCRIPT_TEMA` está em
  `out/index.html`, `out/404.html` e `out/_not-found/index.html`.

O JS inicial ficou com 9 scripts e **199,68 KB** (204.475 bytes, gzip nível 9; meta
≤ 200 KB). Na fase 11 eram 199,2 KB. A folga agora é de 325 bytes.

Conferência visual do cabeçalho: em 320 px nos temas claro e escuro, e em 1440 px.

```text
$ pnpm exec playwright test e2e/us11-tema.spec.ts --project=celular \
    --project=celular-390 --project=computador
  33 passed
$ pnpm lint                     # check-boundaries (nenhuma violação) + eslint, 6 tasks, exit 0
$ pnpm exec turbo run typecheck test build test:e2e --filter=@nativcode/orcapro-web
  Test Files  14 passed (14)
  Tests  359 passed (359)
  341 passed, 10 skipped (1.3m)
  Tasks:    4 successful, 4 total
```

Os 10 pulados são os mesmos `test.skip` por projeto das fases anteriores.

## Phase 14 — Páginas legais, SEO e marca

Guias consultados (`modern-web-guidance`): `typography` (texto em `<article>` com até
60ch, entrelinha 1,5 sem unidade, `text-wrap: pretty` nos parágrafos e `balance` nos
títulos, `overflow-wrap` no `code`) e `html` (um `<h1>` por página, marcos `header`,
`main` e `footer`). O padrão do ReciboJá (T055–T057 da spec 006) foi reescrito no app,
sem importar código de outro produto.

### T070 — Teste primeiro (visto falhando)

`e2e/paginas.spec.ts` cobre:

- nas três páginas: cabeçalho e rodapé, título, `lang`, `<h1>` único, canônica, Open
  Graph, `twitter:card`, ícones, CSP sem violações ao trocar o tema, e axe nos dois
  temas;
- a descrição e o JSON-LD `WebApplication` da inicial;
- os textos de FR-065 na política e o trecho "não é contrato nem documento fiscal" nos
  termos;
- a 404: status, `noindex`, volta ao gerador, axe e CSP;
- os links internos (só `/`, `/privacidade/` e `/termos/`, todos com 200);
- `robots.txt`, `sitemap.xml`, `opengraph-image.png` (1200 × 630), `apple-icon.png`
  (180 × 180) e `icon.svg`.

Antes da implementação, no projeto `computador`: 11 falharam e 4 passaram. Os quatro que
passaram eram os de axe e CSP, que rodaram sobre a 404 do servidor de teste.

### T068 — Textos legais (aguardam a aprovação de T069)

- `app/privacidade/page.tsx` e `app/termos/page.tsx`, redigidos só a partir do
  funcionamento real (research §23, §25 e §27).
- **Política.** Cobre:
  - processamento no dispositivo;
  - nada do orçamento guardado no navegador e perda ao fechar ou recarregar sem salvar
    (FR-065), com o aviso do navegador;
  - o arquivo salvo, que fica com a pessoa e contém dados do cliente;
  - o tema como único dado guardado (`orcapro-tema`);
  - sem cookies, cadastro, anúncios, analytics ou terceiros;
  - registro de visitas sem IP, mantido por cerca de um ano.
- **Termos.** Cobrem:
  - serviço gratuito e sem cadastro;
  - o que o OrçaPro não faz (não guarda, não envia ao cliente, confere só o formato de
    CPF e CNPJ);
  - o orçamento não é contrato nem documento fiscal;
  - responsabilidade pelo conteúdo e pelos dados do cliente;
  - sem garantia de aceitação por terceiros.
- `<h1>` "Política de Privacidade" e "Termos de uso" (contracts/publicacao.md). O link do
  rodapé continua "Termos de Uso".

### T070 — Implementação

- **`app/metadados.ts`.** Nome, URL pública, título e descrição, mais duas peças:
  - `metadadosDaRota`, com a canônica e o Open Graph de cada rota; a imagem vem do
    `parent`;
  - `JSON_LD`, com `<` trocado por `<`, passado como filho de
    `<script type="application/ld+json">`, sem `dangerouslySetInnerHTML` e fora da CSP.
- **`app/layout.tsx`.** Recebeu:
  - `metadataBase` e o modelo de título "%s — OrçaPro";
  - Open Graph comum e `summary_large_image`;
  - cabeçalho e rodapé em todas as páginas;
  - o `body` em coluna flexível, para o rodapé ficar no fim da tela nas páginas curtas.
- **Componentes novos.** `components/cabecalho.tsx` e `components/rodape.tsx` saíram de
  `page.tsx` sem mudar o visual. `components/pagina-de-texto.tsx` é a moldura das
  páginas legais: `<article>`, data em `<time>` e "Voltar para o gerador".
- **Rotas novas.** `app/not-found.tsx` gera `out/404.html`. `robots.ts` e `sitemap.ts`
  usam `force-static`.
- **`globals.css`.**
  - `.texto-legal`: os links do texto usam a primária, com 4,96:1 no tema claro e
    7,73:1 no escuro.
  - Regra de impressão nova: a regra existente mostra só as folhas do orçamento, o que
    deixaria as páginas legais em branco ao imprimir. A nova usa
    `body:has(.texto-legal)` para as páginas legais imprimirem o próprio texto. Sem
    `:has()`, ela é descartada e nada muda.
- **Ícones e imagem de compartilhamento.**
  - `icon.svg`: a marca do cabeçalho (research §14) com as cores do tema claro.
  - `apple-icon.png` (180 × 180, fundo inteiro na primária) e `opengraph-image.png`
    (1200 × 630, 61.697 bytes) foram gerados uma vez com o Chromium do Playwright e a
    Inter do app, por um script temporário fora do repositório, e conferidos
    visualmente.
  - A imagem traz a marca, "Simples do início ao PDF", "Orçamentos profissionais em
    PDF, grátis e sem cadastro", "Os dados ficam só no seu dispositivo." e o domínio.
  - O texto alternativo fica em `opengraph-image.alt.txt`.
- **CSP.** `csp-estatica: 6 páginas, 7 hashes` (inicial, privacidade, termos, 404 e
  `_not-found`).
- **Conferência visual.** `/privacidade/` em 320 px no tema escuro (página inteira),
  `/termos/` em 1280 px no tema claro e a 404 em 390 px.

O JS inicial ficou com 10 scripts e **199,96 KB** (204.754 bytes, gzip nível 9; meta
≤ 200 KB). Eram 204.475 bytes na fase 13. A folga agora é de **46 bytes**: qualquer
código novo no carregamento inicial precisa compensar com redução em outro lugar.

### T071 — Verificação da fase

```text
$ pnpm exec playwright test e2e/paginas.spec.ts   # celular, celular-390, computador
  45 passed (7.4s)
$ pnpm lint                     # check-boundaries (nenhuma violação) + eslint, 6 tasks, exit 0
$ pnpm exec turbo run typecheck test --filter=@nativcode/orcapro-web
  Test Files  14 passed (14)
  Tests  359 passed (359)
$ pnpm exec turbo run test:e2e --filter=@nativcode/orcapro-web   # build + E2E
  csp-estatica: 6 páginas, 7 hashes
  386 passed, 10 skipped (1.4m)
```

Os 10 pulados são os mesmos `test.skip` por projeto das fases anteriores.

### T069 — Aprovação dos textos (aprovados)

**Aprovação do responsável: textos aprovados em 2026-12-07**, depois de revisados no
build local (`http://127.0.0.1:4176/privacidade/` e `/termos/`), sem alterações.

## Phase 15 — Entregáveis de design (evidências)

### T072 — `e2e/evidencias.spec.ts`

- Projeto Playwright `evidencias`, fora do `test:e2e` (que nomeia os três projetos). Roda
  com `pnpm --filter @nativcode/orcapro-web evidencias` sobre o build e grava em
  `specs/007-orcapro-mvp/evidencias/`.
- **Dados fictícios fixos.** O orçamento de "Conceição Reformas Ltda." para "Mário
  Araújo" é montado no teste como arquivo do OrçaPro (contracts/arquivo.md) e aberto
  por "Abrir orçamento". O conteúdo fica igual a cada rodada e o teste não depende de
  digitar 45 itens.
- **Data simulada.** `page.clock.setFixedTime` em 2026-12-07 10:00, fuso
  `America/Sao_Paulo` e `locale` `pt-BR`. Só `Date` fica parado; os temporizadores
  correm.
- **Capturas.** Saem sem animações e sem cursor de texto. Os recortes são feitos por
  componente (`locator.screenshot`).
- **Gerados (27 arquivos):**
  - quatro capturas de página inteira: `pagina-1440-claro`, `pagina-1440-escuro`,
    `pagina-390-claro` e `pagina-390-escuro`;
  - 21 capturas de estado: `estado-01` a `estado-19`, mais `estado-08b` e `estado-10b`
    (logotipo e cor na prévia);
  - `orcamento-simples.pdf` (1 página, 5 itens) e `orcamento-varias-paginas.pdf`
    (3 páginas, 45 itens). O teste confere o número de páginas e o texto, lidos com
    `pdfjs-dist`.
- **Correção no próprio teste.** Na primeira rodada falhou o estado "confirmação de novo
  orçamento" (15 passaram, 1 falhou). O teste editava o título antes de a abertura do
  arquivo terminar, e o app pedia, corretamente, a confirmação de substituição.
  `abrirArquivo` passou a esperar o selo "Salvo em arquivo".
- **Reprodutibilidade.** Rodei duas vezes seguidas e comparei com `md5`. As 25 imagens
  saíram idênticas. Nos PDFs só mudam 64 bytes: os dois identificadores `/ID` aleatórios
  que o jsPDF grava no trailer. `/CreationDate` segue a data simulada
  (`D:20261207100000-03'00'`).
- **Conferência visual.** Conferi as quatro capturas, campos inválidos, gerando PDF,
  ampliação, remoção com desfazer, arquivo inválido e cor recusada.
- **Captura de 390 px.** A barra fixa do celular aparece no fim da primeira tela, sobre
  um campo. É como a captura de página inteira do Chromium desenha um elemento fixo, e
  está explicado no `componentes.md`.
- **"Abrindo arquivo".** Não tem tela própria: a leitura termina sem estado
  intermediário visível. A evidência é o orçamento aberto (`estado-12`), com a
  explicação no `componentes.md`.

### T073 — `evidencias/componentes.md`

Inclui:

- a tabela dos oito entregáveis;
- os tokens Orange & Stone com os valores claro e escuro e os principais pares de
  contraste de T032 (a tabela completa continua aqui, em T032);
- as cores fixas do documento;
- 14 componentes, com os estados e a captura correspondente;
- a lista dos estados de contracts/ui.md, cada um com o arquivo.

```text
$ pnpm --filter @nativcode/orcapro-web evidencias
  16 passed (22.9s)
$ pnpm lint                     # check-boundaries (nenhuma violação) + eslint, 6 tasks, exit 0
$ pnpm exec turbo run typecheck --filter=@nativcode/orcapro-web
  Tasks:    1 successful, 1 total
$ pnpm exec prettier --check "apps/orcapro/web/e2e/*.ts" "specs/007-orcapro-mvp/**/*.md"
  All matched files use Prettier code style!
```

Arquivos em `specs/007-orcapro-mvp/evidencias/` (bytes):

| Arquivo                                       | Bytes   |
| --------------------------------------------- | ------- |
| `componentes.md`                              | 13.377  |
| `pagina-1440-claro.png`                       | 406.449 |
| `pagina-1440-escuro.png`                      | 407.866 |
| `pagina-390-claro.png`                        | 357.718 |
| `pagina-390-escuro.png`                       | 359.730 |
| `estado-01-vazio-exemplo.png`                 | 117.031 |
| `estado-02-preenchido.png`                    | 147.923 |
| `estado-03-secoes-abertas-e-fechadas.png`     | 158.963 |
| `estado-04-cinco-itens.png`                   | 86.919  |
| `estado-05-remocao-com-desfazer.png`          | 77.223  |
| `estado-06-campos-invalidos.png`              | 117.795 |
| `estado-07-desconto-invalido.png`             | 52.921  |
| `estado-08-logotipo-carregado.png`            | 56.216  |
| `estado-08b-logotipo-na-previa.png`           | 46.915  |
| `estado-09-logotipo-recusado.png`             | 61.019  |
| `estado-10-cor-personalizada.png`             | 53.527  |
| `estado-10b-cor-na-previa.png`                | 46.089  |
| `estado-11-cor-recusada.png`                  | 58.562  |
| `estado-12-orcamento-aberto.png`              | 23.838  |
| `estado-13-arquivo-invalido.png`              | 28.951  |
| `estado-14-confirmacao-de-substituicao.png`   | 139.833 |
| `estado-15-gerando-pdf.png`                   | 79.274  |
| `estado-16-falha-na-geracao.png`              | 87.719  |
| `estado-17-documento-com-3-paginas.png`       | 91.894  |
| `estado-18-ampliacao.png`                     | 211.089 |
| `estado-19-confirmacao-de-novo-orcamento.png` | 149.017 |
| `orcamento-simples.pdf`                       | 40.755  |
| `orcamento-varias-paginas.pdf`                | 77.539  |

### T074 — Aprovação das evidências e do logotipo (aprovadas)

**Aprovação do responsável: evidências e logotipo aprovados em 2026-12-07**, sem
ajustes. A revisão cobriu as evidências de `specs/007-orcapro-mvp/evidencias/` e o
logotipo do produto (`marca.tsx`, `icon.svg`, `apple-icon.png` e
`opengraph-image.png`), contra a referência visual e os tokens Orange & Stone. SC-011
está cumprido para a primeira publicação.

### Evidências fora do repositório (2026-12-07)

Por decisão do responsável, depois da aprovação de T074, as 25 capturas e os 2 PDFs
saíram do repositório (`git rm`) e passaram a ser ignorados
(`specs/007-orcapro-mvp/evidencias/*.png` e `*.pdf` no `.gitignore`).

- O `componentes.md` e o teste `e2e/evidencias.spec.ts` continuam no repositório.
- Os arquivos aprovados ficam no commit `bd10085`.
- `pnpm --filter @nativcode/orcapro-web evidencias` gera os mesmos arquivos de novo: as
  imagens saem idênticas, e nos PDFs só muda o `/ID`.
- research §28 e plan.md foram ajustados.

## Phase 16 — Publicação (unidade `orcapro`)

Parte do repositório (T075–T081), em 2026-12-07. Os passos do servidor e do GitHub
(T082–T084) são do responsável e continuam pendentes. Nada foi publicado nem aplicado no
servidor.

### T075 e T076 — Testes primeiro (vistos falhando)

Os casos novos rodaram antes de qualquer mudança nos scripts, com
`node --test <arquivo>`:

| Arquivo                                       | Antes de T077/T078/T079/T080 |
| --------------------------------------------- | ---------------------------- |
| `infra/ci/precisa-publicar.test.mjs`          | 9 passaram, 18 falharam      |
| `infra/ci/empacotar.test.mjs`                 | 18 passaram, 1 falhou        |
| `infra/ci/smoke.test.mjs`                     | 40 passaram, 11 falharam     |
| `infra/ci/workflow.test.mjs`                  | 8 passaram, 5 falharam       |
| `infra/servidor/publicar.test.mjs`            | 49 passaram, 5 falharam      |
| `infra/servidor/visitas.test.mjs` (renomeado) | 6 passaram, 19 falharam      |

- Em `precisa-publicar`, as decisões por unidade falharam porque `orcapro` era recusada
  (código 2).
- Em `visitas.test.mjs`, só os testes do ReciboJá (Nginx e logrotate, que já existiam)
  passaram.

Casos novos:

- **`precisa-publicar`**: o `orcapro` entra nas decisões de todas as mudanças, com as
  mesmas dependências `workspace:` do `package.json` real (`eslint-config`,
  `shared-csp-estatica`, `typescript-config`). Testes novos:
  - "só `apps/orcapro/web` → só orcapro";
  - "orcapro sem mudança → não publica".
- **`empacotar`**: exige `index.html`, `privacidade/index.html`, `termos/index.html` e
  `404.html`.
- **`smoke`**:
  - `orcapro` passa com as páginas, legais, 404 do app, fonte do PDF, estático, 301 e
    certificado;
  - falha sem o texto da página inicial, sem `/termos/` ou sem "Termos de uso", sem
    `/privacidade/`, sem a fonte, com a 404 genérica do Nginx, com a 404 do ReciboJá ou
    com um 301 errado;
  - `User-Agent` `nativcode-smoke/1`;
  - `SMOKE_FALHAR=orcapro` falha só o orcapro.
- **`publicar`**:
  - recusa (código 6) o pacote sem as páginas legais ou sem a 404;
  - `receber`, `ativar`, `reverter` e `estado` funcionam sem pm2 nem saúde, sem tocar o
    ReciboJá;
  - `estado` inicial com `orcapro: null`.
- **`workflow`**:
  - job `publicar-orcapro` (production, grupo `producao-orcapro`, passos
    compartilhados);
  - `workflow_dispatch` e `reverter` aceitam `orcapro`;
  - E2E, pacote e artefato do orcapro no `verificar`;
  - `shellcheck infra/servidor/visitas.sh`;
  - nenhuma citação a `visitas-reciboja`.
- **`visitas.test.mjs`** (`git mv` de `visitas-reciboja.test.mjs`):
  - unidade ausente ou fora da lista (`site`, `precifica`, `Reciboja`, `../reciboja`,
    `orcapro;id`, número no lugar da unidade) → uso e código 2;
  - para cada unidade, contagem em logs atuais e rotacionados (`.gz`), `[dias]`, sem logs
    e dias inválidos (`0`, `-1`, `abc`, vazio, `123456`, argumento a mais);
  - Nginx sem `$remote_addr`, `$http_referer`, `$args` nem `$http_user_agent` fora do
    `map`, com `access_log` próprio em cada `server`, e o arquivo de uma unidade sem
    citar a outra;
  - logrotate com as mesmas opções;
  - o script antigo não existe mais.

### T077 a T080 — Implementação

- **T077**: `orcapro` entrou nas listas de quatro scripts, sem abstração nova (FR-071):
  - `precisa-publicar.mjs`: pasta `apps/orcapro/web`;
  - `empacotar.mjs` e `publicar.mjs`: o mesmo conteúdo mínimo do ReciboJá;
  - `smoke.mjs`: as verificações de contracts/publicacao.md, com
    `SMOKE_BASE_ORCAPRO` e `SMOKE_BASE_HTTP_ORCAPRO`.
- **T078**: `git mv` de `visitas-reciboja.sh` para `visitas.sh`.
  - Uso: `visitas.sh <reciboja|orcapro> [dias]`, com a unidade de uma lista fechada
    (`case`) e a pasta `/var/log/nginx/$unidade`.
  - O filtro `awk` e o formato da saída são os mesmos; só o nome no cabeçalho muda por
    unidade.
- **T079**:
  - `infra/nginx/orcapro.nativcode.com.br.conf` é uma cópia do arquivo do ReciboJá com o
    nome trocado, e o diff mostra só nomes e comentários. Muda o comentário do
    `try_files`, porque o OrçaPro exporta com barra no fim.
  - `infra/servidor/logrotate-orcapro` tem as mesmas opções do ReciboJá.
- **T080**: `principal.yml` ganhou:
  - `--filter=@nativcode/orcapro-web` no E2E;
  - `shellcheck infra/servidor/visitas.sh`;
  - o pacote e o artefato `pacote-orcapro`;
  - o job `publicar-orcapro`;
  - `orcapro` nas opções do `workflow_dispatch` e no `case` do `reverter`.

  Nenhuma action nova: as que já estavam continuam fixadas pelo SHA (ADR 0003).

Resultados:

```text
$ node --test "infra/**/*.test.mjs"
ℹ tests 195
ℹ pass 195
ℹ fail 0
$ node --test scripts/check-boundaries.test.mjs
# pass 14
# fail 0
$ shellcheck infra/servidor/levantamento.sh infra/servidor/visitas.sh   # sem avisos
$ actionlint .github/workflows/principal.yml                            # sem avisos
$ node infra/ci/empacotar.mjs orcapro apps/orcapro/web/out <tmp>/orcapro.tar.gz
empacotar: orcapro orcapro.tar.gz 604256 bytes sha256=e6b02af1…
```

Os textos que o smoke procura estão no `out/` do build atual:

- "Orçamentos profissionais, sem complicação." em `index.html`;
- "Privacidade" em `privacidade/index.html`;
- "Termos de uso" em `termos/index.html`;
- "OrçaPro" em `404.html`;
- `fontes/Inter-Regular.ttf` existe.

### T081 — Documentação

- **`infra/README.md`**:
  - seção "OrçaPro" com os passos 1–12 de contracts/publicacao.md, cada um com fazer,
    conferir e desfazer, e a ordem obrigatória (`publicar.mjs` novo antes do merge);
  - seção "Métrica de visitas" única, com `visitas.sh` para as duas unidades;
  - árvore de arquivos e unidades do rollback manual atualizadas.
- **Referências ao script antigo** trocadas em `CLAUDE.md`, no `README.md` da raiz e em
  `apps/reciboja/web/README.md`. A atualização geral desses arquivos continua em T087.
- **Formatação**: `prettier --check` passa nos arquivos alterados. O `pnpm format:check`
  acusa só `specs/006-reciboja-mvp/validation.md`, que já estava assim antes desta fase
  (sem alteração aqui).

### T082 — Preparação do servidor (concluída em 2026-12-08)

Servidor: o mesmo VPS da Hostinger (KVM 2) das outras unidades. Passos executados por
SSH de administrador, liberado pelo responsável, com os arquivos de `infra/` da `main`
(merge do PR #23, `68b4a74`) em `/tmp/nativcode-infra`. Sem IP, chave, e-mail nem nomes
do outro sistema.

- **Passo 1 (levantamento "antes")**:

  ```text
  # head -n 1 ~/levantamento-antes-orcapro.txt
  # levantamento — 2026-12-08T00:27:32Z
  # grep -c '^## ' ~/levantamento-antes-orcapro.txt
  9
  ```

- **Passo 2 (DNS), 2026-12-07**: registro `A` `orcapro` criado pelo responsável e
  conferido com `dig`:

  ```text
  $ dig +short orcapro.nativcode.com.br A      # o mesmo IPv4 de reciboja e precifica
  $ dig +short orcapro.nativcode.com.br AAAA   # vazio
  ```

- **Passo 3 (pasta)**: `nativcode:nativcode 755 /srv/nativcode/orcapro`.
- **Passo 4 (`publicar.mjs`)**: SHA-256 igual no computador e no servidor,
  `83189d1ad1b66f29c657494ee43f2545e9501e908caab9b94da65135d8cd5b51`. O `estado` passou a
  mostrar `"orcapro": { "no_ar": null, "desde": null, "anterior": null, "guardadas": [] }`,
  e as outras quatro unidades continuaram em `68b4a74` (as mesmas de antes da troca).
- **Passo 5 (certificado)**: `server` temporário da porta 80 com `nginx -t` ok; `certbot
certonly --webroot` emitiu `orcapro.nativcode.com.br` (válido até 2027-03-07). A lista
  de `certbot certificates` só ganhou o novo. `certbot renew --dry-run --cert-name
orcapro.nativcode.com.br`: "all simulated renewals succeeded".
- **Passo 6 (pasta de registros)**: `root:adm 755 /var/log/nginx/orcapro`.
- **Passo 7 (Nginx)**: `nginx -t` ok e reload. O hash do `nginx -T` mudou, e a lista de
  arquivos só trocou o `server` temporário pelo do OrçaPro:

  ```text
  < # configuration file /etc/nginx/conf.d/nativcode-acme-orcapro.conf:
  > # configuration file /etc/nginx/sites-enabled/orcapro.nativcode.com.br.conf:
  ```

  `open_file_cache` não está ativo. De fora: `http://orcapro.nativcode.com.br/x?y=1` →
  `301` para `https://orcapro.nativcode.com.br/x?y=1`; `https://orcapro.nativcode.com.br/`
  → `404` (antes da primeira publicação) com `Strict-Transport-Security` e
  `X-Frame-Options: DENY`. Site, Precifica e ReciboJá com `200`; os domínios do outro
  sistema com o mesmo status de sempre. Registro de visitas sem IP:
  `2026-12-08T00:37:51+00:00 HEAD /404.html 404 1`.

- **Passo 8 (logrotate)**: `logrotate -d` do arquivo novo mostra
  `/var/log/nginx/orcapro/visitas.log weekly (53 rotations)` sem `error:`; o
  `logrotate -d /etc/logrotate.conf` não mostra `error:` nem `duplicate`.
- **Passo 9 (script de visitas)**: `diff` entre `visitas-reciboja.sh 7` e
  `visitas.sh reciboja 7` (sem a primeira linha) vazio; `visitas.sh orcapro 7` só com o
  cabeçalho; `visitas.sh precifica` mostra o uso e sai com código 2. Cópia antiga
  apagada.

### T083 — Merge e primeira publicação (2026-12-08)

- PR #23: o `verificar` reprovou três vezes antes do merge. Correções: `visitas.sh` sem
  `A && B || C` (shellcheck SC2015); `text-rendering: geometricPrecision` na folha da
  prévia (no Chromium do Linux o hinting arredondava a largura das letras e as linhas
  passavam da medida do PDF); o `retrato` do `us7-arquivo` espera a prévia e a
  personalização, que chegam por `lazy()`. Depois disso, `verificar` verde e merge
  (`68b4a74`).
- O merge aconteceu antes dos passos no servidor: `publicar-orcapro` falhou com
  `pedido recusado (código 2)` (`publicar.mjs` antigo), e as outras quatro unidades
  foram publicadas normalmente.
- Com o T082 pronto, o merge do PR #24 (`929fed0`) fez a primeira publicação. Run
  `47955578609`: `verificar`, `publicar-site`, `publicar-site-api`, `publicar-precifica`,
  `publicar-reciboja` e `publicar-orcapro` com `success`. Smoke de fora:

  ```text
  $ node infra/ci/smoke.mjs orcapro
    ok GET https://orcapro.nativcode.com.br/nao-existe-… 404 text/html, cabeçalhos, no-cache e <meta> de CSP
    ok GET https://orcapro.nativcode.com.br/fontes/Inter-Regular.ttf 200 application/octet-stream, cabeçalhos
    ok GET http://orcapro.nativcode.com.br/smoke-…?v=1 redireciona 301 → https://orcapro.nativcode.com.br/smoke-…?v=1
    ok certificado de orcapro.nativcode.com.br válido até 2027-03-07 (89 dias)
  smoke orcapro: ok
  ```

### T084 — Rollback de verificação e levantamento "depois" (2026-12-08)

- **Segunda versão**: o merge do PR #28 (`914b422`, run `47982582518`) mudou
  `apps/orcapro/web/README.md` e publicou uma nova versão do `orcapro`. O servidor passou
  a guardar duas: `914b422` (no ar) e `929fed0` (anterior).
- **Antes**: `site=b56efe1 site-api=68b4a74 precifica=68b4a74 reciboja=68b4a74
orcapro=914b422` (`publicar.mjs estado`).
- **`reverter orcapro`**, sem versão (run `47985363430`): só o job `reverter` rodou, com
  smoke `success` (`smoke orcapro: ok`). Depois: `orcapro=929fed0`, as outras unidades
  nas mesmas versões.
- **`publicar orcapro`** (run `47985504000`): `verificar` e `publicar-orcapro` com
  `success`, os outros `publicar-*` pulados; `smoke orcapro: ok`. Depois:
  `orcapro=914b422` de novo, as outras unidades nas mesmas versões.
- **Visitas e registro sem IP**: `visitas.sh orcapro 7` mostra a contagem, e a busca de
  IPv4 nas 229 linhas do registro deu 0 (T089).
- **Levantamento "depois"** (passo 12), comparado com o "antes": só mudaram a data, o hash
  do `nginx -T`, o `server_name` `orcapro.nativcode.com.br`, o certificado novo e a
  memória. Nenhuma outra diferença.

SC-016 atendido: a unidade foi publicada e revertida sem republicar nem afetar as outras,
com smoke test em produção.

### T085 — OrçaPro no registro de produtos do site (2026-12-08)

Pedido pelo responsável com a T084 ainda pendente: o rollback de verificação precisa de
uma segunda versão do `orcapro`, e a publicação já foi verificada pelo smoke (T083).

- `apps/site/web/src/content/produtos.ts`: entrada `orcapro` com os dados da research
  §26 (nome "OrçaPro", categoria "Documentos e produtividade", `BusinessApplication`,
  `https://orcapro.nativcode.com.br`, cor `#c2410c`, `situacao` `disponivel`). Descrição
  "Crie orçamentos profissionais em PDF gratuitamente, sem cadastro, e salve para editar
  depois." e benefício "Contas certas e documento pronto para enviar ao cliente." foram
  aprovados pelo responsável em 2026-12-08 (T086).
- Ícone `"orcamento"` em `IconeProduto`, `OrcamentoIcon` em `icons.tsx` (folha com o
  canto dobrado, itens e a linha do total) e no mapa do `product-card.tsx`. SVG inline
  decorativo (`aria-hidden`), como os outros. Branco sobre `#c2410c` tem contraste de
  cerca de 5,2:1, acima do mínimo de 3:1 para ícones (guia `icons` da Modern Web
  Guidance).
- Testes do site para três produtos: `derive.test.ts` (ordem, dados de FR-069,
  `makesOffer`), `render.test.tsx` (card completo), `e2e/us2-produtos.spec.ts` (card,
  link e rodapé), `e2e/seo.spec.ts` (JSON-LD) e o comentário do `e2e/us3-acessar.spec.ts`
  ("sem cadastro" também na descrição do OrçaPro).
- Verificação (`@nativcode/site-web`): `lint`, `typecheck`, `test` (51 testes, 5
  arquivos) e `build` com `Tasks: 4 successful, 4 total`; `test:e2e` com `207 passed`
  (13 pulados pelo projeto, como antes). `pnpm format:check` acusa só
  `specs/006-reciboja-mvp/validation.md`, como antes desta fase.
- Conferência visual do `out/` em 1280 px (tema claro) e 390 px (tema escuro): os três
  cards na ordem Precifica, ReciboJá e OrçaPro, com ícone, selo "Gratuito" e "Acessar
  OrçaPro".

### T086 — Card do OrçaPro publicado no site (2026-12-08)

- Descrição e benefício aprovados pelo responsável; merge do PR #26 (`b56efe1`).
- Run `47964886508` na `main`: `verificar`, `publicar-site`, `publicar-site-api`,
  `publicar-precifica`, `publicar-reciboja` e `publicar-orcapro` com `success`;
  `node infra/ci/smoke.mjs site` → `smoke site: ok`.
- Conferência em produção (Chromium, `https://nativcode.com.br/`):

  ```text
  cards: Precifica, ReciboJá, OrçaPro
  card href: https://orcapro.nativcode.com.br
  rodapé href: https://orcapro.nativcode.com.br
  destino: https://orcapro.nativcode.com.br/ | OrçaPro — Orçamentos profissionais em PDF, grátis e sem cadastro
  ```

  SC-018 atendido: o card aparece depois da verificação em produção, o link funciona e
  os testes do site continuam passando.

## Final Phase — Polish & Cross-Cutting Concerns

### T087 — Documentação (2026-12-08)

- `README.md` da raiz: OrçaPro na tabela de aplicações (no ar em
  `orcapro.nativcode.com.br`), na lista de pacotes com as tarefas do Turborepo, nos
  comandos de E2E e na estrutura do monorepo. A seção "Publicação" já citava a unidade
  `orcapro` (fase 16).
- `CLAUDE.md`: já tinha a estrutura, os comandos do OrçaPro, a porta 4176 e o
  `visitas.sh` (commit `c1f6fa5` e fase 16); nada a mudar.
- `apps/orcapro/web/README.md`: um teste isolado (Vitest e Playwright), telemetria do
  Next.js, build (chunks sob demanda e o `geometricPrecision` da prévia), evidências,
  publicação, limitações (com os limites do código: 100 itens, valores, logotipo, arquivo
  de 4 MB, 20 s de geração) e estrutura.

### T088 — Evidências no ADR 0010 (2026-12-08)

Seção "Evidências da implementação" no fim de `docs/adr/0010-orcapro-architecture.md`,
com cada decisão e risco ligados à evidência deste arquivo, inclusive o risco 1 visto na
CI (hinting do Linux) e as pendências (T084 e T090).

### T089 — Verificação completa (2026-12-08)

Sem cache do Turborepo (`TURBO_FORCE=true`), Node 24.23.0, pnpm 11.25.0, a partir da
`main` em `7ef691a` com as mudanças desta fase:

```text
$ pnpm lint                      # Tasks: 6 successful, 6 total (0 cached); fronteiras sem violação
$ pnpm typecheck                 # Tasks: 6 successful, 6 total (0 cached)
$ pnpm test                      # Tasks: 6 successful, 6 total (0 cached)
  scripts: 14 de 14; infra/: 195 de 195 (node:test)
  shared-csp-estatica 18 · precifica-web 177 · site-web 51 · site-api 83
  reciboja-web 251 · orcapro-web 359 (14 arquivos)
$ pnpm build                     # Tasks: 4 successful, 4 total (0 cached)
  precifica-web: csp-estatica: 3 páginas, 4 hashes
  reciboja-web:  csp-estatica: 6 páginas, 7 hashes
  site-web:      csp-estatica: 8 páginas, 9 hashes
  orcapro-web:   csp-estatica: 6 páginas, 7 hashes
$ pnpm audit --prod --audit-level high
  No known vulnerabilities found
$ pnpm exec turbo run test:e2e --filter=@nativcode/precifica-web   # 130 passed
$ pnpm exec turbo run test:e2e --filter=@nativcode/reciboja-web    # 184 passed, 6 skipped
$ pnpm exec turbo run test:e2e --filter=@nativcode/orcapro-web     # 386 passed, 10 skipped
$ pnpm exec turbo run test:e2e --filter=@nativcode/site-web        # 207 passed, 13 skipped
$ pnpm format:check
  [warn] specs/006-reciboja-mvp/validation.md
```

Os pulados são os mesmos de antes (testes que só valem para um projeto). O
`format:check` acusa só o `validation.md` da spec 006, que já estava assim antes desta
spec. JS inicial do OrçaPro (scripts de `out/index.html`, gzip nível 9): 10 scripts e
**199,96 KB** (204.754 bytes; meta ≤ 200 KB); maior chunk sob demanda, o do jsPDF, com
130,5 KB.

Produção, só leitura: `visitas.sh orcapro 7` mostra a contagem (ainda só o cabeçalho: os
acessos até agora foram de robôs, do smoke e de navegadores automatizados), e a busca de
IPv4 nas 229 linhas de `/var/log/nginx/orcapro/visitas.log*` deu `0` (SC-017).

### T091 — Cobertura da spec (2026-12-08)

Cada FR, NFR e SC de `spec.md` (71 FR, 24 NFR, 19 SC; conferido por script contra as
marcações `**FR-…**`, `**NFR-…**` e `**SC-…**`) com a tarefa que o entrega e a evidência
neste arquivo. "E2E" = `apps/orcapro/web/e2e/`; "unit" = Vitest em `src/`. Os E2E rodam
nos projetos `celular` (320 px), `celular-390` e `computador`, com axe (WCAG 2.2 AA,
`target-size`).

**Requisitos funcionais**

| Requisitos                                                                              | Tarefas                          | Evidência                                                                                                                               |
| --------------------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| FR-001–FR-004 (páginas, sem cadastro, cabeçalho, apresentação)                          | T009, T068, T070                 | E2E `inicial`, `paginas` (3 rotas, cabeçalho, textos); nenhum formulário de cadastro                                                    |
| FR-005–FR-007 (duas colunas, celular, ações do arquivo)                                 | T049–T053, T058                  | E2E `us4-previa` (prévia ao lado), `us5-celular` (barra fixa sem cobrir o campo), `us7-arquivo` (barra do orçamento)                    |
| FR-008–FR-010 (sete seções, resumos, abertura)                                          | T038                             | E2E `us1-gerar`, `us2-itens`, `us3-desconto`, `us8-personalizacao` (resumos), `us10-novo` (seções no estado inicial)                    |
| FR-011–FR-014 (fornecedor, cliente, CPF/CNPJ, identificação)                            | T013, T017, T024, T038           | unit `documento.test.ts`, `contato.test.ts`, `datas.test.ts`, `orcamento.test.ts`; E2E `us1-gerar`                                      |
| FR-015–FR-021 (itens)                                                                   | T011, T017, T039, T043–T045      | unit `contas.test.ts`, `orcamento.test.ts`; E2E `us2-itens` (editar, duplicar, remover com "Desfazer", mover, 100 itens, celular)       |
| FR-022–FR-026 (desconto, despesas, resumo, arredondamento)                              | T010–T011, T046–T047             | unit `numeros.test.ts`, `contas.test.ts` (meio para cima); E2E `us3-desconto`                                                           |
| FR-027 (condições)                                                                      | T014, T047                       | unit `texto.test.ts`; E2E `us3-desconto`                                                                                                |
| FR-028–FR-031 (logotipo, cor, assinaturas)                                              | T015–T016, T059–T061             | unit `imagem.test.ts`, `cor.test.ts`; E2E `us8-personalizacao` (formatos, recusas, cor só no documento, assinaturas)                    |
| FR-032–FR-034 (validação, foco, salvar rascunho)                                        | T037, T041, T057                 | E2E `us1-gerar` (erro ao sair do campo e ao pedir PDF, foco no primeiro), `us7-arquivo`; unit `arquivo.test.ts`                         |
| FR-035–FR-039 (prévia, exemplo, páginas, ampliação)                                     | T018, T029, T048–T050            | unit `paginar.test.ts`; E2E `us4-previa` (exemplo nunca no PDF, páginas = PDF, ampliação com Esc e foco)                                |
| FR-040–FR-043 (documento, campos vazios, marca, texto)                                  | T029, T035, T040                 | unit `paginar.test.ts`, `pdf.test.ts` (A4, numeração, "Criado com OrçaPro", texto com acentos)                                          |
| FR-044–FR-047 (baixar PDF, nome, andamento, falha)                                      | T035–T036, T040–T041             | E2E `us1-gerar` (download, nome, "Gerando PDF…", falha com "Tentar de novo")                                                            |
| FR-048 (impressão)                                                                      | T062–T063                        | E2E `us9-imprimir` (só as folhas, A4, inválido não abre)                                                                                |
| FR-049 (processamento local)                                                            | T041, T055                       | E2E `us6-privacidade` (mensagem junto às ações)                                                                                         |
| FR-050–FR-055 (salvar, abrir, confirmar, inválido, entrada não confiável, novo)         | T019, T030, T056–T058, T064–T065 | unit `arquivo.test.ts`; E2E `us7-arquivo` (reabertura idêntica, fixtures inválidas, 4 MB, texto literal), `us10-novo`                   |
| FR-056 (tema)                                                                           | T066–T067                        | E2E `us11-tema` (sistema, troca lembrada, sem piscar, outra aba)                                                                        |
| FR-057–FR-058, FR-065 (rodapé, textos legais)                                           | T068–T070                        | E2E `paginas`; textos aprovados pelo responsável (T069)                                                                                 |
| FR-059–FR-064 (sem armazenamento, alterações, aviso de saída, retorno)                  | T020, T031, T054–T055, T058      | unit `salvamento.test.ts`; E2E `us6-privacidade` (armazenamento, aviso de saída, mensagem de FR-064), `us7-arquivo` (retorno anunciado) |
| FR-066, FR-068, FR-070–FR-071 (publicação, servidor, registro sem IP, reaproveitamento) | T075–T083                        | `infra/**/*.test.mjs` (195); T082 (servidor), T083 (run `47955578609`), T089 (0 IPs)                                                    |
| FR-067 (visitas por dia)                                                                | T076, T078, T089                 | `visitas.test.mjs`; contagem mostrada em produção (T089)                                                                                |
| FR-069 (card no site)                                                                   | T085–T086                        | testes do site (T085); card e link em produção (T086)                                                                                   |

**Requisitos não funcionais**

| Requisito | Tarefas                | Evidência                                                                                                          | Estado       |
| --------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------ |
| NFR-001   | T090                   | Lighthouse ainda não medido                                                                                        | **pendente** |
| NFR-002   | T051, T090             | prévia em ≤ 39,7 ms com CPU 4× (aproximação); LCP, INP e CLS no celular de referência                              | **pendente** |
| NFR-003   | T051                   | máx. 18,6 ms com 20 itens e 39,7 ms com 100, CPU 4× (meta 100 ms)                                                  | ok           |
| NFR-004   | T040–T041, T090        | E2E `us1-gerar` (andamento, sem travar); 3 páginas em ≤ 3 s no celular de referência                               | **pendente** |
| NFR-005   | T040, T042, T057, T060 | JS inicial sem jsPDF, leitura de arquivo e logotipo em chunks à parte (T089)                                       | ok           |
| NFR-006   | T043, T048, T090       | E2E com teclado (Tab, Esc, mover itens, paginar a prévia); percurso completo só pelo teclado na verificação manual | **pendente** |
| NFR-007   | T038–T039              | E2E `us1-gerar`, `us2-itens` (rótulos visíveis, "Item N" nos campos)                                               | ok           |
| NFR-008   | T041, T044, T057       | E2E: anúncios da lista, da geração, da abertura e das recusas; leitor de tela real na T090                         | **pendente** |
| NFR-009   | T032                   | tabela de contraste dos dois temas, com ajustes (T032); axe nos dois temas                                         | ok           |
| NFR-010   | T033, T053             | axe com `target-size`; E2E `us2-itens` (44 × 44 px no celular)                                                     | ok           |
| NFR-011   | T038, T044             | sem transição com `prefers-reduced-motion: reduce` (T038, T044)                                                    | ok           |
| NFR-012   | T050, T057, T065       | E2E `us4-previa`, `us7-arquivo`, `us10-novo` (`<dialog>` modal, Esc, foco devolvido)                               | ok           |
| NFR-013   | T090                   | axe sem violações em todos os E2E; leitor de tela manual                                                           | **pendente** |
| NFR-014   | T090                   | Chromium nos E2E; Safari, Firefox, Android e iOS manuais                                                           | **pendente** |
| NFR-015   | T052, T072             | E2E em 320 px e 390 px sem rolagem horizontal; entregáveis em 1440 e 390 px (T074)                                 | ok           |
| NFR-016   | T054                   | E2E `us6-privacidade` (rede observada no fluxo completo)                                                           | ok           |
| NFR-017   | T054                   | E2E `us6-privacidade` (só `orcapro-tema`)                                                                          | ok           |
| NFR-018   | T054                   | E2E `us6-privacidade` (nenhuma requisição para outra origem)                                                       | ok           |
| NFR-019   | T009, T077             | `csp-estatica` sem `'unsafe-inline'` em scripts; E2E `paginas`; smoke de produção                                  | ok           |
| NFR-020   | T014, T016, T019, T057 | unit `texto.test.ts`, `imagem.test.ts`, `arquivo.test.ts`; E2E `us7-arquivo` (4 MB recusado antes de ler)          | ok           |
| NFR-021   | T004, T089             | `pnpm audit --prod --audit-level high` sem vulnerabilidades                                                        | ok           |
| NFR-022   | T009                   | página estática sem variáveis de ambiente nem chaves                                                               | ok           |
| NFR-023   | T010–T031              | domínio em `src/domain/` sem React, 359 testes                                                                     | ok           |
| NFR-024   | T003                   | `scripts/check-boundaries.mjs` sem violação (T089)                                                                 | ok           |

**Critérios de sucesso**

| Critério | Evidência                                                                                      | Estado       |
| -------- | ---------------------------------------------------------------------------------------------- | ------------ |
| SC-001   | teste de usabilidade com ≥ 5 pessoas (T090)                                                    | **pendente** |
| SC-002   | FR-002; nenhum cadastro, login ou pagamento                                                    | ok           |
| SC-003   | unit `contas.test.ts`, `numeros.test.ts`; E2E `us3-desconto` (formulário, prévia e PDF iguais) | ok           |
| SC-004   | NFR-016                                                                                        | ok           |
| SC-005   | E2E `us7-arquivo` e unit `arquivo.test.ts` (reabertura idêntica, inválidos recusados)          | ok           |
| SC-006   | E2E `us4-previa` (nenhuma linha transborda, inclusive com 40 itens); unit `paginar.test.ts`    | ok           |
| SC-007   | E2E `us4-previa` e unit `pdf.test.ts` (texto do PDF = prévia)                                  | ok           |
| SC-008   | NFR-001 e NFR-002                                                                              | **pendente** |
| SC-009   | axe sem violações; verificação manual na T090                                                  | **pendente** |
| SC-010   | 320 e 390 px no Chromium; aparelhos e navegadores reais na T090                                | **pendente** |
| SC-011   | oito entregáveis aprovados pelo responsável (T074)                                             | ok           |
| SC-012   | T089 (os quatro apps e a API sem mudança de resultado)                                         | ok           |
| SC-013   | NFR-021                                                                                        | ok           |
| SC-014   | exportação estática, sem backend nem banco                                                     | ok           |
| SC-015   | unit e E2E por cenário crítico (tabelas acima)                                                 | ok           |
| SC-016   | publicação (T083) e rollback de verificação (T084) sem afetar as outras unidades, smoke ok     | ok           |
| SC-017   | contagem em produção e 0 IPs no registro (T089)                                                | ok           |
| SC-018   | card publicado depois da verificação, link conferido (T086)                                    | ok           |
| SC-019   | E2E `us6-privacidade` (aviso de saída no Chromium, nada guardado)                              | ok           |

Pendência: T090 (verificações manuais). O rollback de verificação (T084) foi feito
depois deste registro. A T092 (Definition of Done) é do responsável.
