# Validação — 006 ReciboJá MVP

Registro da saída real de cada verificação de `tasks.md`. Caminhos absolutos da máquina
local foram substituídos por caminhos relativos à raiz do repositório. Nenhum segredo,
endereço do servidor, chave ou dado pessoal é registrado; os testes usam só dados
fictícios.

- **Data de início**: 2026-12-05
- **Branch**: `006-reciboja-mvp`
- **Commit base**: `e3a1daf` (main); `d853517` (spec, plano, tarefas e ADR 0009) é o HEAD
  no início da implementação.
- **Executor**: agente (Claude Code)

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

### T001 — ADR 0009 aceito

O responsável aceitou o ADR 0009 em 2026-12-05 (resposta "Aceito" à pergunta de aceite,
com o resumo da decisão) e confirmou, na mesma ocasião, o ajuste da spec para o CNPJ
alfanumérico (FR-003, FR-004, E7, E8a). Status atualizado em
`docs/adr/0009-reciboja-architecture.md` e no índice `docs/adr/README.md`.

### T002 — Este arquivo

Criado com o ambiente acima.

### T003 — App criado

`apps/reciboja/web` com `package.json` (`@nativcode/reciboja-web`, mesmos scripts e
`engines` do Precifica), `next.config.ts` (`output: "export"`), `tsconfig.json`,
`eslint.config.mjs`, `postcss.config.mjs`, `vitest.config.ts`, `turbo.json` (mesmo padrão
do Precifica: `$TURBO_EXTENDS$` + `.next/**` e `out/**`; `test:e2e` depende de `build`;
conferido em `docs/reference/package-configurations.mdx` do turbo 2.11.13) e `README.md`
inicial.

Achado no lint: o preset compartilhado só lê `.js/.mjs` por padrão (não lê JSX), então os
`.ts/.tsx` dos apps não eram lintados. O ReciboJá acrescenta um bloco para `src/**/*.{ts,tsx}`
com o plugin de sintaxe `jsx` do próprio `@babel/parser` (sem dependência nova) e as
regras `no-console` (erro) e `no-restricted-syntax` contra `dangerouslySetInnerHTML`.
`no-undef` e `no-unused-vars` ficam desligadas nesse bloco (não entendem tipos); em troca,
o `tsconfig.json` do app ativa `noUnusedLocals` e `noUnusedParameters`. Prova das regras
com um arquivo temporário (apagado depois):

```text
$ pnpm exec eslint src/app/_sonda.tsx
  2:3   error  Unexpected console statement                                           no-console
  3:15  error  Proibido no ReciboJá: texto do usuário nunca vira HTML (research §15)  no-restricted-syntax
```

(O Precifica e o site seguem sem lint de TSX; registrado aqui como achado, fora do
escopo desta spec.)

### T004 — Dependências

Versões da tabela de `plan.md`, exatas (`saveExact`), instaladas com a política de
supply chain do workspace (`minimumReleaseAge` 1440, `trustPolicy`), sem alerta:
`next` 16.4.6, `react`/`react-dom` 19.3.1, `jspdf` 4.2.1, `class-variance-authority`
0.7.1, `clsx` 2.1.1, `tailwind-merge` 3.7.3; dev: `@axe-core/playwright` 4.14.1,
`@playwright/test` 1.65.2, `tailwindcss`/`@tailwindcss/postcss` 4.3.5, `@types/*`,
`eslint` 10.16.0, `eslint-plugin-react-hooks` 7.1.1, `vite` 8.4.1, `vitest` 5.1.2,
`pdfjs-dist` 6.5.438 e os três pacotes `workspace:*`.

`pnpm-workspace.yaml` ganhou `ignoredOptionalDependencies` (`html2canvas`, `dompurify`,
`canvg`, `core-js`):

```text
$ ls node_modules/.pnpm | grep -cE '^(html2canvas|dompurify|canvg|core-js)@'
0
$ ls node_modules/.pnpm | grep -E '^(jspdf|fflate|fast-png|@babel\+runtime|iobuffer|pako)@'
@babel+runtime@7.29.17/  fast-png@6.4.0/  fflate@0.8.3/  iobuffer@5.4.0/  jspdf@4.2.1/  pako@2.2.0/

$ pnpm audit --prod --audit-level high
No known vulnerabilities found
```

Observação: `pdfjs-dist` (só desenvolvimento, extração de texto nos testes) trouxe a
dependência opcional `@napi-rs/canvas` 1.2.1 (binário pré-compilado, sem script de
instalação). Não entra no build do app.

### T005 — Playwright e servidor estático

`playwright.config.ts` igual ao do Precifica com a porta 4175 (projetos `celular`
320 × 640 e `computador` 1280 × 800); `e2e/serve-static.mjs` igual ao do Precifica, com
porta padrão 4175 e os tipos `.ttf`, `.png`, `.ico` e `.xml` (fontes do PDF, ícones e
sitemap).

### T006 — Fonte da página

```text
$ shasum -a 256 apps/reciboja/web/src/app/fonts/* apps/site/web/src/app/fonts/*
3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62  apps/reciboja/web/src/app/fonts/InterVariable.woff2
3b0a5fca3d17942cde889069889dedbbbd075e9b599968c82a95f4d944e9b345  apps/reciboja/web/src/app/fonts/OFL.txt
3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62  apps/site/web/src/app/fonts/InterVariable.woff2
3b0a5fca3d17942cde889069889dedbbbd075e9b599968c82a95f4d944e9b345  apps/site/web/src/app/fonts/OFL.txt
```

### T007 — Fontes do PDF

- **Origem**: `https://github.com/rsms/inter/releases/download/v4.1/Inter-4.1.zip`
  (release oficial). O GitHub não publica digest para esse release (anterior ao
  recurso); conferido o tamanho contra a API (`33707794` bytes, igual) e registrado o
  SHA-256 para reprodução.
- **Ferramenta**: fonttools 4.62.1 (`pyftsubset`), num ambiente Python temporário fora do
  repositório.

```text
9883fdd4a49d4fb66bd8177ba6625ef9a64aa45899767dde3d36aa425756b11e  Inter-4.1.zip
40d692fce188e4471e2b3cba937be967878f631ad3ebbbdcd587687c7ebe0c82  extras/ttf/Inter-Regular.ttf   (411640 bytes)
78a843fade9d4612a5567302fb595b56976eb5fcebf4fea5a5912d638bafcde3  extras/ttf/Inter-SemiBold.ttf  (419744 bytes)

$ pyftsubset Inter-<peso>.ttf \
    --unicodes="U+0020-007E,U+00A0-00FF,U+0100-017F,U+2010-2014,U+2018-201A,U+201C-201E,U+2022,U+2026" \
    --layout-features='' --no-hinting --notdef-outline \
    --output-file=apps/reciboja/web/public/fontes/Inter-<peso>.ttf

6c22ccb5f673712aa3b07017e528b71c446b464c08d449e61ad66e250af137b1  public/fontes/Inter-Regular.ttf   (21.5 KB)
9dabdf05fbb6d15b166d6778d136f18c3b851a2795eed550123c357e415e562b  public/fontes/Inter-SemiBold.ttf  (21.4 KB)
262481e844521b326f5ecd053e59b98c8b2da78c8ee1bdbb6e8174305e54935a  public/fontes/OFL.txt (LICENSE.txt do zip, igual ao OFL.txt do site)

cmap regular 330 semibold 330 iguais True
tem R$ º ª · – — ç: True
```

Sem recursos de layout (o jsPDF não aplica GSUB/GPOS; ligaduras atrapalhariam a extração
de texto) e sem hinting. A Inter não tem U+00AD (hífen suave) nem U+0149; eles ficam fora
da lista. `src/domain/caracteres.ts` foi gerado do `cmap` (9 faixas) e tem teste próprio
(`caracteres.test.ts`, 3 testes).

### T008 — Página mínima e primeira verificação

`src/app/layout.tsx` (`lang="pt-BR"`, Inter por `next/font/local`, título e descrição de
contracts/ui.md), `src/app/page.tsx` com o `<h1>`, `globals.css` mínimo,
`e2e/helpers.ts` (axe com `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, que
inclui `target-size`) e `e2e/inicial.spec.ts`.

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/reciboja-web --force
@nativcode/reciboja-web:test:  ✓ src/domain/caracteres.test.ts (3 tests)
@nativcode/reciboja-web:build: ┌ ○ /
@nativcode/reciboja-web:build: └ ○ /_not-found
@nativcode/reciboja-web:build: csp-estatica: 3 páginas, 4 hashes
 Tasks:    4 successful, 4 total

$ pnpm exec turbo run test:e2e --filter=@nativcode/reciboja-web
  ✓  1 [computador] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade
  ✓  2 [celular] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade
  2 passed (1.1s)

$ ls apps/reciboja/web/out/fontes
Inter-Regular.ttf  Inter-SemiBold.ttf  OFL.txt
```

Verificação completa da raiz (outros produtos sem mudança de resultado):

```text
$ pnpm lint && pnpm typecheck && pnpm test && pnpm build
check-boundaries: 7 pacote(s) verificado(s), nenhuma violação.
lint      Tasks: 5 successful, 5 total
typecheck Tasks: 5 successful, 5 total
ℹ tests 14 / pass 14 (fronteiras)   ℹ tests 132 / pass 132 (infra)
@nativcode/precifica-web:test:   Tests  177 passed (177)
@nativcode/reciboja-web:test:    Tests  3 passed (3)
@nativcode/site-web:test:        Tests  47 passed (47)
@nativcode/site-api:test:        Tests  83 passed (83)
@nativcode/shared-csp-estatica:test: Tests  18 passed (18)
@nativcode/reciboja-web:build: csp-estatica: 3 páginas, 4 hashes
@nativcode/site-web:build: csp-estatica: 8 páginas, 9 hashes
@nativcode/precifica-web:build: csp-estatica: 3 páginas, 4 hashes

$ pnpm format:check
All matched files use Prettier code style!
```

Atenção para o merge: esta fase altera `pnpm-lock.yaml` e `pnpm-workspace.yaml`, que estão
entre os arquivos da raiz que disparam a publicação de todas as unidades
(`infra/ci/precisa-publicar.mjs`). Sem mudança de conteúdo, mas o merge vai republicar
`site`, `site-api` e `precifica` (com smoke e rollback).

## Phase 2 — Foundational

### T009–T014 — Testes do domínio, escritos antes

Escritos antes dos módulos e vistos falhando (módulos inexistentes):

```text
$ pnpm exec vitest run
 FAIL  src/domain/data.test.ts
 FAIL  src/domain/documento.test.ts
 FAIL  src/domain/extenso.test.ts
 FAIL  src/domain/recibo.test.ts
 FAIL  src/domain/texto.test.ts
 FAIL  src/domain/valor.test.ts
 Test Files  6 failed | 1 passed (7)
```

- `valor.test.ts`: aceitos, recusados e limites (E1–E6), cada recusa com o `TipoErro`.
  Decisão de classificação: ponto + exatamente 3 dígitos sem centavos (`1.234`) e
  formato americano (`1,234.56`) são `valor-ambiguo`; vírgula + 3 ou mais dígitos
  (`10,505`, `1,234`) é `valor-casas` (a vírgula é decimal no Brasil, então não há
  ambiguidade). `formatarValor` usa espaço não separável depois de `R$`.
- `extenso.test.ts`: a tabela da spec, 11–19, centenas, "cem"/"cento", "e" depois de
  "mil", milhões com e sem "de", o máximo.
- `documento.test.ts`: os números de teste foram calculados à parte (script Python
  independente do código do app); `12ABC34501DE35` confere com o exemplo publicado pela
  Receita para o CNPJ alfanumérico.

```text
cpf("529982247") → 52998224725    cnpj("112223330001") → 11222333000181
cnpj("12ABC34501DE") → 12ABC34501DE35    cnpj("A1B2C3D4E5F6") → A1B2C3D4E5F668
cpf("123456789") → 12345678909
```

Correção de teste durante a implementação: `AAAAAAAAAAAAAA` estava na lista "todos
iguais" (esperando `documento-digitos`), mas os dígitos verificadores do CNPJ são
sempre números, então é erro de estrutura (`documento-tamanho`); o caso saiu dessa
lista (o caso `12ABC34501DEAB` já cobre DV com letras).

- `texto.test.ts`: espaços, NFC, controles, quebras, limites, caracteres fora da fonte.
- `data.test.ts`: `hojeLocal` com `TZ` trocado no próprio teste (São Paulo 23h30 e
  Tóquio 0h05), datas inexistentes, futuras, anteriores a 1900, 29/02.
- `recibo.test.ts`: `validarRecibo`, `montarRecibo` (preenchido, omissões, exemplos de
  contracts/documento.md, inválidos usando exemplo só no bloco) e `nomeDoArquivo`.

### T015–T019 — Implementação do domínio

`tipos.ts` (tipos de data-model.md; `Campo` inválido carrega `detalhe` para o limite, o
caractere ou o tipo de documento), `valor.ts`, `extenso.ts`, `documento.ts`, `texto.ts`,
`data.ts` e `recibo.ts` (também `interpretarCampos` e `errosDoFormulario`, usados pela
interface para mostrar o erro de cada campo).

Ajustes de lint: o ` ` nos fontes ficou como escape (o caractere literal é
`no-irregular-whitespace`); a regex que remove controles tem `eslint-disable-next-line
no-control-regex` com o motivo; o teste de datas desliga `turbo/no-undeclared-env-vars`
(só troca `TZ` dentro do processo de teste); um genérico em arrow function virou função
(conflita com o JSX no parser).

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/reciboja-web --force
 ✓ src/domain/caracteres.test.ts (3 tests)
 ✓ src/domain/documento.test.ts (33 tests)
 ✓ src/domain/texto.test.ts (10 tests)
 ✓ src/domain/data.test.ts (24 tests)
 ✓ src/domain/extenso.test.ts (62 tests)
 ✓ src/domain/valor.test.ts (63 tests)
 ✓ src/domain/recibo.test.ts (19 tests)
 Test Files  7 passed (7)
      Tests  214 passed (214)
csp-estatica: 3 páginas, 4 hashes
 Tasks:    4 successful, 4 total
```

### T020 — Tokens e contraste

Guias consultados de novo antes da tarefa (modern-web-guidance `2026_11_26-0b45137d`):
`component-specific-light-dark-theme` e `dark-mode-toggle`. Mantido o atributo
`data-color-scheme` do site em vez do `<meta>` do guia (o React 19 duplica o meta na
hidratação, validation.md da spec 004, T042); a base continua `light dark` e funciona
sem JavaScript. Fallback para navegadores sem `light-dark()` por `prefers-color-scheme`
e pelo atributo. O documento usa `color-scheme: only light` com fundo e cores próprios.

Contraste (WCAG 2.x), calculado com a fórmula de luminância relativa:

| Par                            | Claro | Escuro | Mínimo  | Resultado             |
| ------------------------------ | ----- | ------ | ------- | --------------------- |
| texto / fundo                  | 15,28 | 17,06  | 4,5     | ok                    |
| texto / cartão                 | 15,99 | 13,98  | 4,5     | ok                    |
| texto suave / fundo            | 4,55  | 6,96   | 4,5     | ok                    |
| texto suave / cartão           | 4,76  | 5,71   | 4,5     | ok                    |
| texto da primária / primária   | 6,29  | 5,98   | 4,5     | ok                    |
| primária / fundo (foco, links) | 6,01  | 5,98   | 3 / 4,5 | ok                    |
| primária / cartão              | 6,29  | 4,90   | 4,5     | ok                    |
| secundária / cartão            | 9,93  | 7,34   | 4,5     | ok (escuro: #A5B4FC)  |
| secundária / destaque          | 8,88  | 5,73   | 4,5     | ok                    |
| texto / destaque               | 14,30 | 10,92  | 4,5     | ok                    |
| erro / cartão                  | 4,83  | 5,29   | 4,5     | ok                    |
| erro / fundo                   | 4,62  | 6,45   | 4,5     | ok                    |
| sucesso / cartão               | 3,30  | 8,40   | 4,5     | **ajustado** no claro |
| aviso / cartão                 | 5,02  | 8,76   | 4,5     | ok                    |
| borda / cartão                 | 1,23  | 1,41   | 3       | só decorativa         |
| documento: texto / branco      | 15,99 | —      | 4,5     | ok                    |
| documento: secundário / branco | 4,76  | —      | 4,5     | ok                    |

Ajustes registrados (spec "Identidade visual" permite):

- Sucesso claro `#16A34A` → `#15803D` (5,02 sobre o cartão, 4,79 sobre o fundo).
- Novo token `--controle` para a borda dos campos (componente, 3:1): `#64748B` no claro
  (4,76 sobre o cartão, 4,55 sobre o fundo) e `#78859B` no escuro (3,92 sobre o
  cartão, 4,78 sobre o fundo). A `--borda` da spec fica só nas divisórias decorativas.
- Secundária escura (a spec não define): `#A5B4FC`.

### T021 — Componentes e ícones

`components/ui/` com `Button` (primária, secundária, fantasma; mínimo de 44 px),
`Input`, `Label`, `Select` (nativo) e `Textarea`, sobre `lib/utils.ts` (`cn`) e classes
comuns de campo (`campo-base.ts`). `components/icones.tsx` com 12 ícones do Lucide
1.88.0 (release mais recente, baixado pela API do GitHub com o `LICENSE`, ISC, copiado no
topo do arquivo): recibo, cadeado, olho, baixar, impressora, desfazer, enviar, sol, lua,
calendário, alerta e fechar. O `circle-alert` não está no repositório com esse nome nessa
versão; o ícone de alerta segue o desenho dele (círculo, traço e ponto).

### T022 — Verificação da fase

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/reciboja-web --force
 Test Files  7 passed (7)
      Tests  214 passed (214)
csp-estatica: 3 páginas, 4 hashes
 Tasks:    4 successful, 4 total

$ pnpm exec turbo run test:e2e --filter=@nativcode/reciboja-web
  ✓  1 [computador] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade
  ✓  2 [celular] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade
  2 passed (1.2s)

$ pnpm format:check
All matched files use Prettier code style!
```

## Phase 3 — US1: gerar um recibo (T023–T030)

Base: `9e9df3c`. Node v24.23.0, pnpm 11.25.0. Guias modern-web-guidance consultados antes
da tela (versão `2026_11_26-0b45137d`): `forms`, `accessible-error-announcement`,
`validate-input-after-interaction`.

### T023–T024 — Testes primeiro

- `src/domain/layout-pdf.test.ts` (10 testes) falhou antes da implementação com
  `Cannot find module './layout-pdf'`.
- `e2e/us1-gerar.spec.ts` (9 cenários × 2 projetos) falhou antes: 18 falhas
  (`toHaveAttribute`, `toBeVisible`).
- O medidor falso do teste de layout usa 0,62 em por caractere, mais largo que a Inter
  real: com todos os campos no limite, logotipo de 48 × 20 mm e valor máximo, o
  recibo coube em 265 mm.

### T025–T029 — Implementação

- `layout-pdf.ts`: função pura que devolve as operações de desenho em mm (blocos na
  ordem de contracts/documento.md, quebra por palavra sem quebrar no espaço não
  separável, logotipo contido em 48 × 20 mm sem distorcer).
- `lib/pdf.ts`: `import("jspdf")` e as fontes de `/fontes/` só no primeiro pedido, com
  cache em memória e nova tentativa depois de falha; texto como texto (Inter do
  subconjunto); metadados só com `title: "Recibo de pagamento"` e `creator: "ReciboJá"`.
  `lib/baixar.ts`: link temporário com `download` e `URL.revokeObjectURL` depois de 10 s.
- `next.config.ts`: `turbopack.resolveAlias` aponta `html2canvas`, `dompurify` e `canvg`
  (os `import()` opcionais do jsPDF, não instalados) para `lib/modulo-ausente.ts`, que só
  falha se for chamado. Conferido na documentação do Next 16.4.6
  (`dist/docs/.../turbopack.md`, "Resolving aliases").
- Formulário (`gerador.tsx`, `formulario/*`): estado com `useReducer`; "hoje" por
  `useSyncExternalStore` (vazio no HTML estático, data local depois da hidratação); erro
  visível depois de editar e sair do campo ou de pedir o PDF, e some no `input` quando o
  valor fica válido; `aria-invalid="false"` até o erro aparecer; a mensagem entra no
  `aria-describedby` só enquanto existe; CPF/CNPJ válido ganha a máscara ao sair do campo.
  Pedido com erro: foco no primeiro campo inválido na ordem da página e anúncio
  "Corrija N campos para gerar o recibo." numa região `role=status`.
- `acoes.tsx`: "Baixar PDF" com `aria-busy` e texto "Gerando PDF…"; cliques durante a
  geração ignorados (`useRef`); falha mostra a mensagem e "Tentar de novo" sem mexer nos
  dados; nada vai para o console.

Ajustes durante a implementação:

1. A conferência final do PDF comparava a altura da página com `!== 297`, e o jsPDF guarda
   297,000… mm: todo PDF era recusado. Passou a aceitar diferença de até 0,5 mm.
2. O axe acusou `label-content-name-mismatch` (WCAG 2.5.3) nas 27 opções de estado:
   o `aria-label` só com o nome ("Acre") não contém o texto visível ("AC"). O
   `aria-label` passou a ser "AC (Acre)", sem mudar o que aparece.
3. Controles e botões com altura mínima de 48 px (`min-h-12`), como pede o guia `forms`;
   a NFR-010 pede 44 px nas ações, e 48 px atende aos dois.
4. Sem typecheck: `let y = AREA_UTIL.y` herdava o tipo literal `16`; virou `number`.

Conferência visual de um PDF gerado pelo E2E (renderizado com `sips`): uma página A4,
blocos na ordem do contrato, acentos corretos, CPF formatado, número à direita.

### T030 — Verificação

| Verificação                               | Resultado                                    |
| ----------------------------------------- | -------------------------------------------- |
| `pnpm format:check` (raiz)                | "All matched files use Prettier code style!" |
| `pnpm lint` (app)                         | sem erros                                    |
| `pnpm typecheck` (app)                    | sem erros                                    |
| `vitest run` (app)                        | 8 arquivos, 224 testes passando              |
| `pnpm build` (app)                        | `csp-estatica: 3 páginas, 4 hashes`          |
| `playwright test` (app, os dois projetos) | 20 passed (inicial + US1)                    |

Tamanho medido no `out/` (referência para a T033): JavaScript do carregamento inicial
189,8 KB com gzip (8 arquivos); o jsPDF fica num chunk separado de 129,3 KB com gzip,
que só é baixado no primeiro "Baixar PDF".

## Phase 4 — US2: visualizar o recibo (T031–T033)

Base: `63e8344`. Node v24.23.0, pnpm 11.25.0. Guias modern-web-guidance consultados antes
da tela (versão `2026_11_26-0b45137d`): `fluid-scaling`,
`component-specific-light-dark-theme`.

### T031 — Teste primeiro

- `e2e/us2-previa.spec.ts` (6 cenários × 2 projetos) falhou antes da implementação:
  `"unexpected": 12` (`element(s) not found`: não havia documento na prévia).
- Cenários: página nova com o selo "Dados de exemplo" e os exemplos de
  contracts/documento.md em itálico e cor secundária (`rgb(100, 116, 139)`); cada campo
  substitui o exemplo na hora (nome, pagador, valor e extenso, forma, descrição, local,
  data); valor inválido mantém o exemplo; opcionais vazios sem rótulo ("CPF", "CNPJ",
  "Nº", logotipo); selo some com todos os obrigatórios válidos e volta ao esvaziar um;
  blocos da prévia na ordem do contrato e o texto do PDF baixado (extraído com
  `pdfjs-dist`, helper `textoDoPdf` em `e2e/helpers.ts`) igual ao da prévia, bloco a
  bloco e na ordem, sem nada além (comparação sem espaços em branco, porque as quebras de
  linha diferem, research §6).
- Teste de domínio novo em `recibo.test.ts` (`declaracaoTrechos`), visto falhando antes:
  `TypeError: Cannot read properties of undefined (reading 'map')`.

### T032 — Implementação

- `components/previa/documento.tsx`: renderiza o `ReciboDocumento` (os textos vêm
  prontos do modelo). Cada trecho que vem de um dado leva `data-item`; o que ainda é
  exemplo leva `data-exemplo` (itálico, `--documento-secundario`). Logotipo como `<img>`
  da data URL (a CSP já permite `img-src 'self' data:`). Antes da hidratação (data local
  desconhecida), uma folha vazia com a mesma proporção reserva o espaço.
- `components/previa/previa.tsx`: título, "Atualizada enquanto você preenche", selo
  "Dados de exemplo" (também no HTML estático, que é sempre o estado inicial), documento,
  "1 página · Formato A4", ações e notas de contracts/ui.md. Fixa ao rolar
  (`lg:data-fixa:sticky`) só quando a altura da coluna + 48 px cabe na janela
  (`ResizeObserver` + `resize`); senão, rola junto.
- `globals.css`: moldura com `container-type: inline-size`; folha com
  `aspect-ratio: 210 / 297`, `--mm: calc(100cqi / 210)` e `--pt` derivado; margens,
  tamanhos e espaçamentos iguais aos de `layout-pdf.ts` (entrelinha 1,3), caixa do valor
  com a borda do PDF (0,3 mm, raio 2 mm), linha de assinatura de 80 mm com nome na
  largura toda. Documento em `color-scheme: only light` com as cores declaradas de novo
  (guia `component-specific-light-dark-theme`). Container queries são Baseline amplo
  (2023): sem fallback.
- Domínio: `ReciboDocumento.declaracaoTrechos` (a declaração em trechos, cada dado com o
  item). `declaracao` passou a ser a junção deles, então os dois nunca divergem; a prévia
  marca o exemplo dentro da frase sem recompor o texto.
- `layout-pdf.ts`: o número do recibo continua medido antes do nome (limita a largura),
  mas é desenhado depois. Antes, o texto do PDF saía "Nº 042 ESTÚDIO…" e a prévia
  "ESTÚDIO… Nº 042": a comparação de ordem do T031 acusaria. Posições não mudaram; os 10
  testes de layout continuam passando.

Decisão de interface registrada: a folha é uma miniatura fiel (sem `clamp()` mínimo nas
fontes, ao contrário da sugestão geral do guia `fluid-scaling`), como decidido em
research §6 e FR-044 ("documento inteiro ajustado à largura, legível com o zoom do
sistema"). Em 320 px o corpo do texto fica com ~4 px e só é legível com o zoom por
pinça; o zoom do navegador (Ctrl +) não aumenta o texto da folha, porque a coluna encolhe
junto. Fica para a verificação manual de acessibilidade (VoiceOver e zoom) do
responsável; o texto da folha continua acessível ao leitor de tela.

Conferência visual (Chromium, 1280 px e 320 px, renderização do PDF com `sips`): prévia
e PDF com os mesmos blocos, posições e quebras de linha no caso conferido (emitente com
CPF, número, descrição em duas linhas).

### T033 — Medições

**JS inicial** (soma gzip nível 9 dos `<script src>` de `out/index.html`, 8 arquivos):
**195.737 bytes = 191,1 KB — meta ≤ 200 KB atingida** (US1 media 189,8 KB: +1,3 KB). CSS
4.730 bytes gzip.

**Tempo da prévia por alteração** (Event Timing API, da entrada até a pintura seguinte;
Chromium do Playwright com `Emulation.setCPUThrottlingRate` 4×; 113 teclas com 120 ms
entre elas em nome, pagador, valor, descrição e cidade; 2 execuções por tamanho):

```text
celular 360×740:     eventos ≥16 ms: 41 | 29; máx 40 ms (keydown máx 32 ms)
computador 1280×800: eventos ≥16 ms: 31 | 35; máx 40 ms (keydown máx 32 ms)
```

**Máximo 40 ms (cliques de foco); digitação ≤ 32 ms — meta ≤ 100 ms (NFR-003)
atingida.** Sem `useDeferredValue` (research §14). Medido por script com o mesmo
estrangulamento do DevTools, não pelo painel Performance manual.

**Lighthouse preliminar** (12.8.2 do cache local do npx, `--form-factor=mobile`,
throttling simulado padrão, Chromium do Playwright `--headless=new`, servidor descartável
com gzip no scratchpad da sessão, fora do repositório, como na spec 002):

```text
run1 performance=99 accessibility=100 best-practices=96 seo=100 LCP=2.2 s CLS=0 TBT=20 ms FCP=0.8 s scriptTransfer=158308
run2 performance=99 accessibility=100 best-practices=96 seo=100 LCP=2.2 s CLS=0 TBT=10 ms FCP=0.8 s scriptTransfer=158308
run3 performance=98 accessibility=100 best-practices=96 seo=100 LCP=2.3 s CLS=0 TBT=10 ms FCP=0.8 s scriptTransfer=158308
```

**As quatro categorias ≥ 95 (NFR-001).** O único item de Best Practices é o
`errors-in-console` causado pelo 404 de `/favicon.ico`, que a T057 resolve (`icon.svg`).
Elemento de LCP: o parágrafo de apresentação (texto). Medição preliminar; a final é a da
fase de polimento, no domínio.

### Verificação da fase

| Verificação                               | Resultado                                    |
| ----------------------------------------- | -------------------------------------------- |
| `pnpm format:check` (raiz)                | "All matched files use Prettier code style!" |
| `pnpm lint` (app)                         | sem erros                                    |
| `pnpm typecheck` (app)                    | sem erros                                    |
| `vitest run` (app)                        | 8 arquivos, 225 testes passando              |
| `pnpm build` (app)                        | `csp-estatica: 3 páginas, 4 hashes`          |
| `playwright test` (app, os dois projetos) | 32 passed (inicial + US1 + US2)              |

## Phase 5 — US3: valor por extenso (T034–T035)

Base: `fdeb3e8`. Node v24.23.0, pnpm 11.25.0. Guia modern-web-guidance consultado antes
da tela (versão `2026_11_26-0b45137d`): `forms` (sem orientação específica para campo
calculado; seguido contracts/ui.md).

### T034 — Teste primeiro

- `e2e/us3-extenso.spec.ts` falhou antes da implementação: 6 falhas (3 cenários × 2
  projetos; `toHaveJSProperty`, `element(s) not found`).
- Cenários: `output` com rótulo "Valor por extenso (automático)", `aria-live="off"`, sem
  `contenteditable`, digitar nele não muda o texto; para cada uma das 16 linhas da tabela
  "Cenários do valor por extenso" da spec, o mesmo extenso no campo, na caixa do valor da
  prévia, na declaração da prévia (minúsculo) e no PDF baixado (caixa e declaração,
  `pdfjs-dist`); `abc`, `0`, `0,00`, `1.234`, `1,234` e vazio deixam o campo vazio e a
  prévia com o exemplo (`data-exemplo`).

Ajuste no teste: a primeira versão percorria a tabela numa só página e baixava 16 PDFs
seguidos. Na suíte completa, o 11º download (R$ 1.000,00, projeto computador) nunca
chegava: o trace mostra 10 downloads em ~0,5 s e depois o clique com "PDF gerado." na
página, mas sem evento de download. Isolado, passava. É o limite do Chromium para
downloads seguidos da mesma página, não comportamento do app (`baixar.ts` inalterado).
Virou um teste por linha, com página nova e um download cada.

### T035 — Implementação

- `formulario/pagamento.tsx`: `<output id="valor-extenso" for="valor" aria-live="off">`
  com `<label>`, entre a forma de pagamento e "Referente a" (ordem de contracts/ui.md).
  Texto = `valorPorExtenso(interpretarValor(valor))` quando válido, senão vazio; as mesmas
  funções do domínio que alimentam a prévia e o PDF (SC-003). Altura mínima de 48 px
  também vazio (sem salto de layout), fundo e borda decorativa para não parecer
  editável.

### Verificação da fase

| Verificação                               | Resultado                                    |
| ----------------------------------------- | -------------------------------------------- |
| `pnpm format:check` (raiz)                | "All matched files use Prettier code style!" |
| `pnpm lint` (app)                         | sem erros                                    |
| `pnpm typecheck` (app)                    | sem erros                                    |
| `vitest run` (app)                        | 8 arquivos, 225 testes passando              |
| `pnpm build` (app)                        | `csp-estatica: 3 páginas, 4 hashes`          |
| `playwright test` (app, os dois projetos) | 68 passed, duas execuções seguidas           |

## Phase 6 — US4: baixar o recibo em PDF (T036–T039)

Data: 2026-12-05. Node 24.23.0, pnpm 11.25.0. Skill `modern-web-guidance` consultada
antes de mexer em `acoes.tsx` (versão `2026_11_26-0b45137d`): `break-up-long-tasks`
(ceder o quadro antes do trabalho pesado; `setTimeout` como fallback onde não há
`scheduler.yield`), coerente com research §14 (`requestAnimationFrame` + `setTimeout`).

### T036 — `src/lib/pdf.test.ts`

- Vitest em ambiente `node` com o jsPDF real; `fetch` substituído por leitura de
  `public/fontes/`. PDF lido de volta com `pdfjs-dist` (legacy).
- Cenários: recibo mínimo (1 página, 595 × 842 pt, textos e `ç`, `ã`, `é`, `º`, `·`,
  nenhum exemplo); metadados com "Recibo de pagamento"/"ReciboJá" e sem nome, documento,
  valor, descrição ou cidade; todos os campos no limite (nomes 120, descrição 6 linhas /
  300, cidade 60, número 20, "Outros" 40, R$ 999.999.999,99, CNPJ alfanumérico e CPF):
  continua em 1 página A4 com valor, documentos e "Assinatura do emitente" presentes;
  documento com exemplo recusado.
- **Não falhou antes da implementação**: `pdf.ts` já existia desde a T026 (US1), e a
  T036 caracteriza esse comportamento. Primeira execução: 1 falha no próprio teste
  (cabeçalho e rótulos com espaçamento entre letras saem do `pdfjs` com um espaço entre
  cada caractere, ex.: `J O S É C O N C E I Ç Ã O`); passou a compará-los sem espaços,
  como `us2-previa.spec.ts`. Depois: 4 passed.

### T037 — `e2e/us4-pdf.spec.ts`

Cenários (dois projetos): "Gerando PDF…" + `aria-busy="true"` + anúncio "Gerando o PDF…"
com as fontes seguradas por `page.route`, depois "PDF gerado."; clique triplo e mais dois
cliques durante a geração → 1 download; fontes com `abort` → aviso com "Tentar de novo",
anúncio, nenhum download, campos intactos; nova tentativa baixa, foco no botão
principal; durante a geração só `/fontes/Inter-{Regular,SemiBold}.ttf` (2 pedidos) e
`/_next/static/chunks/*.js` da própria origem, todos `GET`; foco no botão pré-carrega um
script sem buscar fontes.

Antes da implementação (build da T035): 4 falhas de 10. Pré-carregamento (2): nenhum
script pedido no foco (`expect(received).toBeGreaterThan(expected)`). Falha (2): o
localizador do teste casava também a região `role=status` (`strict mode violation`);
corrigido no teste para excluir `[role=status]`, sem mudança no app.

### T038 — Implementação

- `lib/pdf.ts`: `preCarregarPdf()` importa só o chunk do jsPDF; erro ignorado (o pedido
  tenta de novo, e o cache volta a `null` na falha, como antes).
- `components/acoes.tsx`: `onPointerEnter`/`onFocus` pré-carregam uma vez; depois de
  `setGeracao("gerando")` e do anúncio, `await depoisDaPintura()`
  (`requestAnimationFrame` → `setTimeout(0)`) antes de `gerarPdf`; "Tentar de novo"
  move o foco ao botão principal antes de o aviso sumir. Pedidos durante `gerando`
  continuam ignorados pelo `useRef` (FR-056).

### T039 — Build

Medido no `out/` do build final:

| Item                                                | Resultado                                                                                                          |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| JS inicial (8 scripts de `out/index.html`, gzip -9) | 191,3 KB (meta ≤ 200 KB)                                                                                           |
| jsPDF no JS inicial                                 | não; o único script inicial com `addFileToVFS` é o código do app (`pdf.ts`), sem `%PDF`, `PDF-1.3` nem `jsPDF.API` |
| Chunk do jsPDF (`3jgfrz-0dexe1.js`, sob demanda)    | 130,5 KB gzip                                                                                                      |
| Fontes do PDF (sob demanda)                         | `Inter-Regular.ttf` 21,5 KB, `Inter-SemiBold.ttf` 21,4 KB                                                          |
| `html2canvas`, `dompurify`, `canvg`                 | nenhum código dessas bibliotecas no build                                                                          |

Sobre os nomes: o chunk do jsPDF ainda contém as palavras `html2canvas`, `DOMPurify` e
`canvg`, mas só no carregador opcional do próprio jsPDF (`nU.html2canvas ?
Promise.resolve(…) : t.A(33658)`) e nas mensagens "Could not load …". Os três
`import()` apontam para o módulo 33658, cujo chunk (`3_v5lvwgxlm74.js`) é
`src/lib/modulo-ausente.ts` (contém "Recurso do jsPDF não incluído no ReciboJá."). Não
há referência a arquivo dessas bibliotecas; o app nunca chama `html()` nem `addSvg`.

Tempo de geração (clique → evento de download, Chromium do Playwright, build servido por
`e2e/serve-static.mjs`, 3 gerações por página; a 1ª inclui chunk e fontes):

| CPU               | 1ª (fria) | 2ª    | 3ª    |
| ----------------- | --------- | ----- | ----- |
| sem redução       | 87 ms     | 44 ms | 49 ms |
| reduzida 4× (CDP) | 147 ms    | 59 ms | 58 ms |

Meta de 3 s em celular de referência (NFR-004) fica para a T076 (aparelho real).

### Verificação da fase

| Verificação                               | Resultado                           |
| ----------------------------------------- | ----------------------------------- |
| `prettier --write` nos arquivos da fase   | formatados                          |
| `pnpm lint` (app)                         | sem erros                           |
| `pnpm typecheck` (app)                    | sem erros                           |
| `vitest run` (app)                        | 9 arquivos, 229 testes passando     |
| `pnpm build` (app)                        | `csp-estatica: 3 páginas, 4 hashes` |
| `playwright test` (app, os dois projetos) | 78 passed, duas execuções seguidas  |

## Phase 7 — US5: usar pelo celular (T040–T041)

Data: 2026-12-05. Node 24.23.0, pnpm 11.25.0. Skill `modern-web-guidance` consultada
antes da tela (versão `2026_11_26-0b45137d`): `scroll-position-aware-elements` (barra
flutuante mostrada só quando útil, espaço reservado embaixo para não cobrir o fim da
página, cuidado com perda de foco quando o controle some). As consultas de estado de
rolagem não servem aqui (a condição é "prévia visível", não a posição da rolagem); usado
o `IntersectionObserver` da estratégia de fallback do guia.

### T040 — `e2e/us5-celular.spec.ts` (projeto `celular`, 320 × 640)

Cenários: sem rolagem horizontal no início, com os 7 erros e com todos os textos no
limite (sem espaços), inclusive na prévia; "Ver prévia" no bloco 02 → prévia em foco e
na janela, endereço sem `#`; barra visível no início, some com foco num campo e volta
ao sair dele, some com a prévia na janela, "Ver prévia" da barra põe o foco na prévia;
"Baixar PDF" da barra com erros → foco no primeiro inválido, barra oculta, campo e
mensagem livres, o mesmo ao percorrer outros campos; fim da página com a barra oculta e
a última nota visível; texto a 200% sem rolagem horizontal no formulário e na prévia,
documento inteiro na largura e sem corte (`scrollWidth/Height` ≤ `client*`,
"Assinatura do emitente" dentro da folha) (FR-044); PDF baixado pela barra.

Antes da implementação: 5 falhas de 6. Link e barra inexistentes (timeouts e
`element(s) not found`) e, **defeito real**, rolagem horizontal com texto a 200% já no
estado inicial: `scrollWidth` 469 > 320. Ajustes no próprio teste durante a fase:
`test.skip` passou para o `beforeEach` (o callback de `test.skip` não recebe
`testInfo`), e o fim do cenário de erros deixou de medir a barra durante a troca do
`IntersectionObserver` (corrida) e passou a esperar a barra oculta.

### T041 — Implementação

- `acoes.tsx`: o estado da geração virou o hook `useGeracaoPdf`, único na página, usado
  pelas ações da prévia e pela `BarraAcoes` (as duas mostram "Gerando PDF…" e respeitam
  o mesmo bloqueio de cliques). `LinkPrevia` (`<a href="#previa">` funciona sem JS; com
  JS, `scrollIntoView` + `focus`, sem `#` no endereço). `BarraAcoes`: `role=region`
  "Ações do recibo", fixa embaixo só abaixo de 1024 px (`lg:hidden`), `hidden` quando a
  prévia está visível ou um campo tem foco, `env(safe-area-inset-bottom)` no padding.
- `gerador.tsx`: `IntersectionObserver` na prévia; `focus`/`blur` do formulário marcam
  se o foco está num `input`, `select` ou `textarea`; espaço reservado `pb-24` abaixo de
  1024 px.
- `previa.tsx`: `tabIndex={-1}` para receber o foco. `pagamento.tsx`: link "Ver prévia"
  no fim do bloco 02 (`lg:hidden`).
- Correção dos 200%: o texto ampliado tem palavras mais largas que os 256 px úteis
  (ex.: "profissionais" em `text-lg`), e as colunas `auto` dos grids cresciam até elas.
  `globals.css`: `overflow-wrap: break-word` no `html` (como no Precifica) e
  `.grid > * { min-width: 0 }` em `@layer base`; colunas `minmax(0, 1fr)` no `<main>`,
  no gerador e no formulário; `min-w-0` no texto do cabeçalho das seções (item flex).
- E2E anteriores (`us1`–`us4`): o botão "Baixar PDF" passou a ser localizado dentro de
  `#previa`, porque no celular a barra tem outro botão com o mesmo nome.

### Verificação da fase

| Verificação                               | Resultado                                                |
| ----------------------------------------- | -------------------------------------------------------- |
| `pnpm format:check` (raiz)                | "All matched files use Prettier code style!"             |
| `pnpm lint` (app)                         | sem erros                                                |
| `pnpm typecheck` (app)                    | sem erros                                                |
| `vitest run` (app)                        | 9 arquivos, 229 testes passando                          |
| `pnpm build` (app)                        | `csp-estatica: 3 páginas, 4 hashes`                      |
| JS inicial (gzip -9)                      | 8 scripts, 192,0 KB (meta ≤ 200 KB); sem jsPDF           |
| `playwright test` (app, os dois projetos) | 84 passed, 6 skipped (US5 só no celular), duas execuções |

Pendente para a T076 (responsável): Android e iOS reais (abrir e compartilhar o PDF,
teclado virtual com a barra).

## Phase 8 — US6, proteger minhas informações (T042–T043)

Data: 2026-12-05.

### T042 — `e2e/us6-privacidade.spec.ts` (8 testes, 4 por projeto)

- Fluxo completo com valores únicos e fictícios (todos os campos, forma "Outros",
  número): gera o PDF, emula a mídia `print` (o botão "Imprimir" chega com a US8) e passa
  pelo foco e pela rolagem. Toda requisição é registrada (URL, método, cabeçalhos e
  corpo); nenhuma contém um dos valores (inteiros, codificados para URL, só dígitos dos
  documentos, ou palavras isoladas em maiúsculas e minúsculas); nenhuma vai para outra
  origem; só `GET`/`HEAD`. O logotipo entra na T046.
- Endereço sem busca nem `#`; `localStorage` sem chaves além de `reciboja-tema` (hoje
  vazio, o tema chega com a US10), `sessionStorage`, IndexedDB, Cache Storage e cookies
  vazios.
- Recarregar, reabrir numa aba nova e voltar pelo histórico (bfcache) não recuperam nada.
- E11: `<script>…</script>` no nome e `<img onerror>`/`<b>` na descrição aparecem
  literais na prévia (nenhum `script`, `img` ou `b` criado) e no PDF; o caractere de
  controle `\u0007` na cidade é removido; nenhum diálogo é aberto.
- Os testes passaram na primeira execução: a US6 já era atendida pelo desenho (estado só
  em memória, nada de rede além do app e das fontes). Para confirmar que eles detectam um
  vazamento, duas mutações temporárias em `gerador.tsx`, desfeitas em seguida
  (`git status` limpo):
  - `fetch("/x?n=" + cidade)` → o teste de rede falhou nos dois projetos, listando
    `GET http://127.0.0.1:4175/x?n=Pindamonhangaba`.
  - `localStorage.setItem("vazou", nome)` → o teste de armazenamento falhou nos dois
    projetos.

### T043 — correções e conferência do código

Nada a corrigir: T042 não apontou falhas. `grep` em `apps/reciboja/web/src`:

| Padrão                                                                                      | Resultado                                                    |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write` | nenhum                                                       |
| `console.`                                                                                  | nenhum                                                       |
| `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`, `caches.`                 | nenhum (o tema, único uso permitido, chega com a US10)       |
| `eval(`, `new Function`                                                                     | nenhum                                                       |
| `fetch(`, `sendBeacon`, `XMLHttpRequest`, `WebSocket`, `EventSource`                        | só `lib/pdf.ts`: `fetch` das duas fontes fixas em `/fontes/` |

### Verificação da fase

| Verificação                               | Resultado                                                |
| ----------------------------------------- | -------------------------------------------------------- |
| `pnpm format:check` (raiz)                | "All matched files use Prettier code style!"             |
| `pnpm lint` (app)                         | sem erros                                                |
| `pnpm typecheck` (app)                    | sem erros                                                |
| `vitest run` (app)                        | 229 testes, 229 passando                                 |
| `pnpm build` (app)                        | `csp-estatica: 3 páginas, 4 hashes`                      |
| `playwright test` (app, os dois projetos) | 92 passed, 6 skipped (US5 só no celular), três execuções |

## Phase 9 — US7: personalizar com logotipo (T044–T048)

Ambiente: Node v24.23.0, pnpm 11.25.0, base `1d9792d`.

Já existiam antes desta fase, sem mudança: o desenho da imagem em `layoutPdf` (contida
em 48 × 20 mm, testes de T023), o `addImage` PNG em `lib/pdf.ts`, o `<img>` em
`previa/documento.tsx` (classe `.documento-logotipo`) e a ação `logotipo` do redutor.

### T044 — fixtures

`apps/reciboja/web/e2e/fixtures/`, geradas por script descartável (PNG em Node puro com
`zlib`; JPEG com `sips`; WebP com `cwebp -q 80`). Conferidas com `file` e com
`identificarImagem`:

| Arquivo            | `file`                                | `identificarImagem`                  |
| ------------------ | ------------------------------------- | ------------------------------------ |
| `transparente.png` | PNG 300 × 120, RGBA                   | png 300 × 120                        |
| `foto.jpg`         | JPEG 400 × 300 (com EXIF)             | jpeg 400 × 300                       |
| `logo.webp`        | WebP VP8 400 × 300                    | webp 400 × 300                       |
| `largo.png`        | PNG 1200 × 40                         | png 1200 × 40                        |
| `alto.png`         | PNG 40 × 800                          | png 40 × 800                         |
| `logo.svg`         | SVG                                   | `formato`                            |
| `texto.png`        | texto UTF-8                           | `formato`                            |
| `truncado.png`     | PNG 200 × 100 (só assinatura e IHDR)  | png 200 × 100 (falha ao decodificar) |
| `gigante.png`      | PNG 7000 × 100 (só assinatura e IHDR) | `dimensoes`                          |

O arquivo de 3 MB é gerado no próprio teste (`Buffer.alloc`).

### T045 / T047 — domínio (`imagem.test.ts`, `imagem.ts`)

- Antes da implementação: `vitest run src/domain/imagem.test.ts` → "Test Files 1
  failed (1)" (módulo `./imagem` inexistente).
- Depois: "Tests 12 passed (12)". Cobre PNG `IHDR`; JPEG SOF0 depois de EXIF, SOF2 com
  bytes de preenchimento, DHT (C4) não confundido com SOF; WebP `VP8`, `VP8L`, `VP8X`;
  SVG (com e sem BOM), texto, GIF, vazio e RIFF/WAV → `formato`; cabeçalhos cortados,
  primeiro chunk ≠ IHDR, JPEG sem SOF, chunk WebP desconhecido, dimensão zero →
  `corrompido`; 6001 px, 7000 px, 5000 × 5000 (25 MP), VP8L 16384 px, VP8X 16 M px →
  `dimensoes`; `dimensoesFinais` (lado maior ≤ 1000 px, nunca zero).

### T046 — E2E (`us7-logotipo.spec.ts`, extensão de `us6-privacidade.spec.ts`)

- Antes da implementação (build sem o controle), projeto `computador`: "14 failed".
- `imagensDoPdf` (em `e2e/helpers.ts`) lê, com `pdfjs-dist`, a matriz em vigor em cada
  `paintImageXObject` e devolve o tamanho de cada imagem em mm.
- US6: o fluxo completo carrega `transparente.png`; nenhuma requisição (exceto `data:`,
  que não é transmissão) contém `data:image/png;base64,`, trechos do meio do `data:` URL
  ou do arquivo em base64 (também codificados para URL) ou trecho dos bytes do arquivo.
  Mutação temporária (`fetch("/x?l=" + encodeURIComponent(dataUrl))` em `logotipo.tsx`,
  desfeita em seguida, `git diff` vazio): o teste falhou nos dois projetos ("2 failed"),
  listando `GET http://127.0.0.1:4175/x?l=data%3Aimage%2Fpng%3Bbase64%2C…`.

### T048 — implementação

- `src/lib/logotipo.ts` (`processarLogotipo`): recusa acima de 2 MB antes de ler; lê o
  arquivo inteiro (≤ 2 MB: o SOF de um JPEG pode vir depois de segmentos grandes);
  `identificarImagem`; `createImageBitmap` (falha → `corrompido`); canvas com o lado
  maior ≤ 1000 px; `toDataURL("image/png")`; `bitmap.close()` em `finally`.
- `src/components/formulario/logotipo.tsx`: `input type=file` nativo, visualmente
  escondido e focável, dentro de um rótulo com cara de botão (anel de foco por
  `:has(input:focus-visible)`); nome acessível "Logotipo (opcional) Escolher imagem" /
  "… Trocar"; miniatura sobre branco e nome do arquivo; "Remover" (`aria-label`
  "Remover logotipo") devolve o foco ao controle; recusa em `role=status` junto ao
  controle, sempre no DOM; só o último arquivo escolhido vale.
- Integração: `personalizacao.tsx` e `gerador.tsx`. Skill `modern-web-guidance`
  consultada (guia `forms`: anúncio por `role=status`).
- Regressão encontrada e corrigida: US4/US5 localizavam o anunciador global por
  `p[role=status]`, que passou a achar duas regiões ("5 failed", modo estrito). O
  anunciador ganhou `id="anuncio"` e os testes passaram a usá-lo.

### Verificação da fase

| Verificação                               | Resultado                                                 |
| ----------------------------------------- | --------------------------------------------------------- |
| `pnpm format:check` (raiz)                | "All matched files use Prettier code style!"              |
| `node scripts/check-boundaries.mjs`       | "7 pacote(s) verificado(s), nenhuma violação."            |
| `pnpm lint` (app)                         | sem erros                                                 |
| `pnpm typecheck` (app)                    | sem erros                                                 |
| `vitest run` (app)                        | 241 testes, 241 passando                                  |
| `pnpm build` (app)                        | `csp-estatica: 3 páginas, 4 hashes`                       |
| `playwright test` (app, os dois projetos) | 120 passed, 6 skipped (US5 só no celular), três execuções |

## Phase 10 — US8: imprimir o recibo (T049–T050)

Ambiente: Node v24.23.0, pnpm 11.25.0, base `3cee85d`. Skill `modern-web-guidance`
consultada ("print stylesheet page size"): nenhum guia de impressão no catálogo; seguidos
contracts/documento.md "Impressão" e research §6.

### T049 — teste primeiro (`us8-imprimir.spec.ts`)

- `window.print` trocado por um contador via `addInitScript`.
- Antes da implementação (build da Phase 9): "6 failed".
- Mídia `print`: o documento tem 210 × 297 mm (793,7 × 1122,5 px), começa em (0, 0) da
  página e o `body` não passa de uma folha; nenhum botão, link, campo, formulário,
  cabeçalho, rodapé, `h1`, título da prévia, "1 página · Formato A4", selo ou nota
  visível. De volta à tela, tudo reaparece.
- Inválido: "Imprimir" não chama `window.print`, foco no primeiro campo inválido,
  `aria-invalid`, mensagem e anúncio "Corrija N campos…"; dados mantidos.
- Válido: uma chamada (nenhuma segunda em 300 ms); dados e prévia intactos, sem selo.
- Ajustes do próprio teste durante a implementação: a posição passou a ser medida em
  coordenadas da página (`boundingBox` é relativa à janela rolada) e a altura pelo
  `body` (no celular a janela de layout cresce com a folha, mais larga que a tela:
  `innerHeight` 1588, `body` 1123).

### T050 — implementação

- `globals.css`: `@page { size: A4; margin: 0 }`; em `@media print`, some tudo o que não
  é o documento nem o contém (`:not(:has(.documento-recibo), …)`, Baseline 2023) e os
  ancestrais perdem moldura, espaçamento e grade; moldura com 210 mm (a folha herda
  297 mm da proporção), `print-color-adjust: exact`. O que entrar depois na página
  (rodapé, diálogo) fica fora da impressão sem regra nova.
- `acoes.tsx`: botão secundário "Imprimir" com ícone; `gerador.tsx`: `imprimir()` usa
  a mesma validação de "Baixar PDF" (`preparar`) e só então chama `window.print()`.
- Conferência extra, com teste temporário removido em seguida: `page.pdf({
preferCSSPageSize: true })` no Chromium com todos os obrigatórios e logotipo →
  "paginas=1 folha=209.9x297.0mm imagens=1", texto começando por "JOÃO DA SILVA Recibo
  de pagamento São Paulo, SP · …".

### Verificação da fase

| Verificação                               | Resultado                                                 |
| ----------------------------------------- | --------------------------------------------------------- |
| `pnpm format:check` (raiz)                | "All matched files use Prettier code style!"              |
| `pnpm lint` (app)                         | sem erros                                                 |
| `pnpm typecheck` (app)                    | sem erros                                                 |
| `vitest run` (app)                        | 241 testes, 241 passando                                  |
| `pnpm build` (app)                        | `csp-estatica: 3 páginas, 4 hashes`                       |
| `playwright test` (app, os dois projetos) | 126 passed, 6 skipped (US5 só no celular), três execuções |

## Phase 11 — US9: começar um novo recibo (T051–T052)

Ambiente: Node v24.23.0, pnpm 11.25.0, base `d23cca0`. Skill `modern-web-guidance`
consultada (versão `2026_11_26-0b45137d`): guia `dialog`. Aplicados `<dialog>` modal
aberto com `showModal()`, `aria-labelledby` no `h1`, `autofocus` na ação segura
("Cancelar"), `<form method="dialog">`, `returnValue` lido no `close` e zerado, CSS de
`overscroll-behavior` em `dialog:modal` e `::backdrop`; sem `role`, `aria-modal`, foco
preso manual nem tratamento de `Esc`. `closedby` não usado (research §11).

### T051 — teste primeiro (`us9-limpar.spec.ts`)

- Antes da implementação (build da Phase 10): "PASS (0) FAIL (10)".
- Com dados (todos os obrigatórios, número, outra data e logotipo): "Limpar" abre o
  diálogo "Limpar o recibo?" com o texto do contrato e foco em "Cancelar"; "Cancelar" e
  `Esc` fecham sem mudar nada e devolvem o foco a "Limpar"; um `Esc` depois de reabrir
  não reaproveita uma escolha antiga.
- "Limpar dados" (com erros à mostra antes): textos e seleções vazios, data de hoje,
  logotipo removido (prévia e controle), selo "Dados de exemplo" de volta, nenhum
  `aria-invalid="true"`, foco em "Nome ou razão social" do emitente; o mesmo arquivo de
  logotipo pode ser escolhido de novo.
- No estado inicial (inclusive depois de escrever e apagar), limpa sem diálogo; só um
  logotipo ou só outra data já pedem confirmação.
- axe sem violações com o diálogo aberto.

### T052 — implementação

- `domain/recibo.ts`: `noEstadoInicial(formulario, hoje)` compara só os dados (textos,
  data e logotipo) com `estadoInicial(hoje)`; erros à mostra não contam. 10 testes novos
  em `recibo.test.ts`.
- `confirmar-limpeza.tsx`: o `<dialog>` acima; `globals.css`: `overscroll-behavior` do
  diálogo. Fechado, ele já fica fora da impressão (regra da Phase 10).
- `gerador.tsx`: `limpar()` limpa direto no estado inicial ou abre o diálogo;
  `limparDados()` despacha `limpar` (`EstadoFormulario.logotipo` volta a `null` e o
  `data:` URL anterior fica sem referência), volta a geração a "ocioso" e recria o
  formulário (`key`), zerando o estado interno dos controles; um efeito põe o foco no
  primeiro campo depois de o navegador devolvê-lo a "Limpar". `logotipo.tsx` ignora um
  arquivo ainda em processamento quando o controle sai.
- `acoes.tsx`: botão "Limpar" (variante `ghost`, ícone de desfazer) depois de
  "Imprimir".
- Defeito encontrado pelo teste no projeto "computador" ("5 failed" em
  `--repeat-each=5`): esvaziar o primeiro campo e clicar em "Limpar" não fazia nada. O
  `blur` no `mousedown` mostra o erro acima da janela; a ancoragem de rolagem do
  Chromium, ancorada no formulário, rola a página e tira o botão de debaixo do ponteiro
  antes do `mouseup` (o botão não se mexe sem rolagem: medido 1235,5 px antes e depois
  do `blur`). Correção: `overflow-anchor: none` no formulário a partir de 1024 px (as
  colunas ficam lado a lado; no celular a ancoragem continua útil). Depois: "PASS (30)
  FAIL (0)" em `--repeat-each=3`.
- `us8-imprimir.spec.ts`: o diálogo trouxe um segundo `h1`; a conferência passou de
  `locator("h1")` (modo estrito) para nenhum `h1:visible`, cobrindo também o título do
  diálogo.

### Verificação da fase

| Verificação                               | Resultado                                                 |
| ----------------------------------------- | --------------------------------------------------------- |
| `pnpm format:check` (raiz)                | "All matched files use Prettier code style!"              |
| `pnpm lint` (app)                         | sem erros                                                 |
| `pnpm typecheck` (app)                    | sem erros                                                 |
| `vitest run` (app)                        | 251 testes, 251 passando                                  |
| `pnpm build` (app)                        | `csp-estatica: 3 páginas, 4 hashes`                       |
| `playwright test` (app, os dois projetos) | 136 passed, 6 skipped (US5 só no celular), três execuções |

## Phase 12 — US10: escolher o tema (T053–T054)

Ambiente: Node v24.23.0, pnpm 11.25.0, base `67d092c`. Skill `modern-web-guidance`
consultada (versão `2026_11_26-0b45137d`): guia `dark-mode-toggle`. Aplicados script
inline mínimo antes da primeira pintura, com `try/catch` no `localStorage`; chave
removida ao voltar ao tema do sistema (a divergência só é avaliada na troca); evento
`storage` para sincronizar abas; `<meta name="color-scheme" content="light dark">`; CSS
que funciona sem JavaScript. Como no site, o CSS lê o atributo `data-color-scheme` do
`<html>` em vez do conteúdo do `<meta>` (research §12).

### T053 — teste primeiro (`us10-tema.spec.ts`)

- Antes da implementação (build da Phase 11): "14 failed, 6 passed". Passavam os
  testes do documento branco e do axe nos temas do sistema.
- Sistema escuro: abre escuro, sem escolha salva. A troca para claro grava `light`,
  mantém dados e prévia (E25), vale depois de recarregar, e voltar ao escuro remove a
  chave. A escolha feita em outra aba é aplicada pelo evento `storage`. O documento
  continua com fundo `#FFFFFF` e texto `#1E1B4B`.
- Armazenamento bloqueado (`Storage.prototype` lançando `SecurityError` via
  `addInitScript`): as trocas funcionam na visita; ao recarregar, vale o sistema;
  nenhum `pageerror` nem erro no console.
- Sistema claro: a escolha do escuro é gravada. Com a escolha salva e os bundles
  `_next/static/**/*.js` bloqueados, o `<html>` já tem `data-color-scheme="dark"` e o
  fundo escuro: o tema certo vem antes da hidratação, sem piscar.
- axe sem violações nos temas claro e escuro do sistema e no escuro escolhido com o
  sistema claro. Neste último, o teste espera o fim das transições de cor
  (`document.getAnimations()`). Sem isso, o axe media cores intermediárias da
  transição (por exemplo 2,72:1).

### T054 — implementação

- `components/theme-script.ts`: `CHAVE_TEMA = "reciboja-tema"` e `SCRIPT_TEMA`, constante.
- `components/theme-toggle.tsx`: botão de dois estados, com os nomes "Usar tema escuro"
  e "Usar tema claro" e os ícones sol e lua. O CSS (`globals.css`, `.alternar-tema`)
  mostra o nome do tema exibido sem depender da hidratação; `display: none` tira o
  outro nome da árvore de acessibilidade. A falha de escrita no armazenamento é
  ignorada (FR-073).
- `app/layout.tsx`: `viewport.colorScheme = "light dark"`, `SCRIPT_TEMA` no `<head>` e
  `suppressHydrationWarning` no `<html>`. `app/page.tsx`: botão no cabeçalho, ao lado
  do selo "Gratuito e sem cadastro".
- CSP: o `csp-estatica` passou de 4 para 5 hashes. O hash
  `sha256-DHuvOaHdC+RPJ2S0L0puTnje7rw9DaXGb6S0LAnbWY8=` do script está na CSP de
  `out/index.html`, e o script está dentro do `<head>`.
- Lint: a regra `no-restricted-syntax` contra `dangerouslySetInnerHTML` (research §15)
  acusou o script. **Exceção autorizada pelo responsável** em 2026-12-05 (opção 1): um
  `eslint-disable-next-line no-restricted-syntax` só nessa linha de `layout.tsx`, com a
  justificativa. `SCRIPT_TEMA` é uma constante do código, sem texto do usuário. A regra
  continua valendo no resto do app.

### Verificação da fase

| Verificação                               | Resultado                                    |
| ----------------------------------------- | -------------------------------------------- |
| `pnpm format:check` (raiz)                | "All matched files use Prettier code style!" |
| `pnpm lint` (app)                         | sem erros                                    |
| `pnpm typecheck` (app)                    | sem erros                                    |
| `vitest run` (app)                        | 251 testes, 251 passando                     |
| `pnpm build` (app)                        | `csp-estatica: 3 páginas, 5 hashes`          |
| `us10-tema.spec.ts`, `--repeat-each=3`    | 60 passed                                    |
| `playwright test` (app, os dois projetos) | 156 passed, 6 skipped (US5 só no celular)    |

## Phase 13 — Institucional, textos legais e SEO (T055–T057)

Ambiente: Node v24.23.0, pnpm 11.25.0, base `903bc72`. Skill `modern-web-guidance`
consultada (versão `2026_11_26-0b45137d`): guia `typography`. Aplicados nas páginas
legais: entrelinha 1,5 sem unidade, linhas de até ~65 caracteres, `text-wrap: pretty`
nos parágrafos e itens, `balance` nos títulos, links sublinhados dentro do texto e
nenhum `text-align: justify`.

### T055 — teste primeiro (`paginas.spec.ts`)

- Antes da implementação (build da Phase 12): "20 failed, 8 passed". Passavam o axe e
  a CSP da página inicial, além do axe das rotas legais, que ainda não existiam e caíam
  na 404 padrão do Next.
- Por página (`/`, `/privacidade/`, `/termos/`):
  - Status 200, `<title>`, `lang="pt-BR"` e `h1`.
  - Mesmo cabeçalho: marca com link para `/`, selo "Gratuito e sem cadastro" e botão
    de tema.
  - Rodapé com "ReciboJá", "Gerador gratuito de recibos de pagamento", Privacidade,
    Termos de uso e "Desenvolvido por NativCode", com o link
    `https://nativcode.com.br` (FR-075, FR-076).
  - Canônica e Open Graph: `og:url`, tipo, `pt_BR`, nome do site, título, descrição e
    imagem 1200 × 630 com texto alternativo.
  - Ícones SVG e `apple-touch-icon`.
  - CSP sem violações (evento e console), inclusive ao trocar o tema.
  - axe sem violações nos temas claro e escuro.
- Página inicial: a descrição do contrato, o aviso de nota fiscal junto às ações
  (FR-079) e um único JSON-LD `WebApplication` com `applicationCategory`,
  `offers.price: 0` (BRL) e `inLanguage: pt-BR`. O teste também confere três campos
  fora do contrato:
  - `operatingSystem`;
  - `isAccessibleForFree`;
  - `creator`, com a NativCode.
- Páginas legais: texto em `<article>` e link "Voltar para o gerador" para `/`.
- 404: status 404, título "Página não encontrada — ReciboJá", `noindex`, volta ao
  gerador, rodapé, axe e CSP sem violações.
- FR-080: os links internos das três páginas e da 404 são exatamente `/`,
  `/privacidade/` e `/termos/`, e todos respondem 200. A âncora `#previa` existe na
  página. O único link externo é `https://nativcode.com.br`.
- `robots.txt` permite tudo e aponta o sitemap. `sitemap.xml` lista as três páginas.
  `opengraph-image.png` tem 1200 × 630, `apple-icon.png` tem 180 × 180 e `icon.svg`
  responde.
- O primeiro run depois da implementação achou uma premissa errada do próprio teste:
  ele não previa a âncora `#previa` (atalho da US5). O teste passou a conferir que o
  alvo existe.

### T056 — textos legais (aprovados)

- `app/privacidade/page.tsx` e `app/termos/page.tsx`, redigidos só a partir do
  funcionamento real (research §15 e §17): dados no dispositivo, o tema como único dado
  guardado, nada de cookies, cadastro, anúncios, analytics ou terceiros, e o registro de
  visitas sem IP, user agent, referer nem parâmetros, mantido por cerca de um ano. Nos
  termos: serviço gratuito e sem cadastro, o que o ReciboJá não faz (FR-082),
  responsabilidade pelo conteúdo, sem garantia de aceitação por terceiros e o aviso de
  nota fiscal (FR-079).
- **Aprovação do responsável: textos aprovados em 2026-12-05**, depois de revisados no
  build local (`http://127.0.0.1:4175/privacidade/` e `/termos/`), sem alterações.

### T057 — implementação

- `next.config.ts`: `trailingSlash: true`, para gerar `out/privacidade/index.html` e
  `out/termos/index.html`, que contracts/publicacao.md exige. Sem isso, o build gerava
  `privacidade.html`.
- `app/metadados.ts`:
  - Nome, URL pública, título e descrição do contrato.
  - `metadadosDaRota`: canônica e Open Graph por rota; a imagem é herdada do `parent`
    em `generateMetadata`.
  - `JSON_LD`, com `<` trocado por `<`.
- JSON-LD passado como filho de `<script type="application/ld+json">`, sem
  `dangerouslySetInnerHTML`. No `out/index.html` o JSON sai intacto e o teste lê com
  `JSON.parse`. Não é executável, então não entra na CSP.
- `app/layout.tsx`: `metadataBase`, modelo de título "%s — ReciboJá", Open Graph comum,
  `twitter: summary_large_image`, e cabeçalho e rodapé em todas as páginas. O corpo é
  uma coluna flexível com `min-h-dvh`, para o rodapé ficar no fim da tela nas páginas
  curtas. O cabeçalho saiu de `page.tsx` para `components/cabecalho.tsx`.
- `components/rodape.tsx` e `components/pagina-de-texto.tsx` (moldura das páginas
  legais, com "Última atualização" em `<time>`). As regras `.texto-legal` ficam em
  `globals.css`.
- `app/not-found.tsx` (vira `out/404.html`), `robots.ts` e `sitemap.ts`
  (`force-static`).
- `icon.svg`: o ícone de recibo da marca, em branco sobre `#4F46E5`.
  `apple-icon.png` (180 × 180) e `opengraph-image.png` (1200 × 630, 53.848 bytes;
  marca, "Gerador de recibo de pagamento grátis em PDF", "Sem cadastro. Os dados ficam
  só no seu dispositivo." e o domínio) foram gerados uma vez com o Chromium do
  Playwright e a Inter do app, por um script temporário fora do repositório, e
  conferidos visualmente.
- Conferência visual: `/termos/` e a 404 em 1280 px no tema claro, `/privacidade/` em
  320 px no tema escuro (página inteira) e o rodapé da página inicial.

### Verificação da fase

| Verificação                               | Resultado                                    |
| ----------------------------------------- | -------------------------------------------- |
| `pnpm format:check` (raiz)                | "All matched files use Prettier code style!" |
| `pnpm lint` (app)                         | sem erros                                    |
| `pnpm typecheck` (app)                    | sem erros                                    |
| `vitest run` (app)                        | 251 testes, 251 passando                     |
| `pnpm build` (app)                        | `csp-estatica: 6 páginas, 7 hashes`          |
| `paginas.spec.ts`, `--repeat-each=3`      | 84 passed                                    |
| `playwright test` (app, os dois projetos) | 184 passed, 6 skipped (US5 só no celular)    |

## Phase 14 — Publicação (T058–T068)

### T058–T061 — Testes primeiro

Escritos antes da implementação e vistos falhar (`node --test`): 27 falhas em
`precisa-publicar`, `empacotar` e `smoke` e 9 em `publicar` e `workflow`, todas nos
casos novos do `reciboja` (unidade recusada, job ausente).

- `infra/ci/precisa-publicar.test.mjs`: `apps/reciboja/web` com as mesmas dependências
  `workspace:` do app (eslint-config, csp-estatica, typescript-config). Mudança só no
  app → só `reciboja`; `typescript-config` e `csp-estatica` → também `reciboja`; arquivos
  da raiz e automação → todas; sem mudança → "não".
- `infra/ci/empacotar.test.mjs`: exige `index.html`, `privacidade/index.html`,
  `termos/index.html` e `404.html`; sem qualquer um deles, recusa e não gera nada.
- `infra/ci/smoke.test.mjs`: `/`, `/privacidade/`, `/termos/`, 404 do app,
  `/fontes/Inter-Regular.ttf`, `/_next/static/`, 301 de `http://` (sem `www`) e
  certificado. Falha sem o texto da inicial, sem as páginas legais, sem a fonte ou com a
  404 genérica do Nginx. Todas as requisições (site, site-api e reciboja) chegam com
  `User-Agent: nativcode-smoke/1`. `SMOKE_FALHAR=reciboja` só derruba o reciboja.
- `infra/servidor/publicar.test.mjs`: unidade aceita (receber, ativar, reverter,
  estado), conteúdo mínimo recusado com código 6, sem pm2 e sem consultar a saúde.
  `estado` sem argumento lista as quatro unidades.
- `infra/ci/workflow.test.mjs`: job `publicar-reciboja` (`needs: verificar`,
  `environment: production`, grupo `producao-reciboja`, passos compartilhados), opção
  `reciboja` no `workflow_dispatch` e no `reverter`; E2E, `shellcheck`, pacote e artefato
  do reciboja no `verificar`.
- `infra/servidor/visitas-reciboja.test.mjs` (novo):
  - O script segue as regras de só leitura do levantamento.
  - Conta `GET /` 200 com robô 0 por data, em logs de exemplo: atual, `.1` e `.2.gz`.
  - `[dias]` filtra os últimos N dias; argumentos inválidos terminam com código 2.
  - Nginx: um único `log_format`, igual ao do contrato. Nenhum `$remote_addr`,
    `$http_referer`, `$args`, `$request_uri` nem `$http_user_agent` fora do `map`.
    Cada `server` tem o próprio `access_log`: `off` na porta 80, para não herdar o
    `combined`, que grava o IP.
  - Cabeçalhos em cada `location` e cache igual ao do Precifica.
  - logrotate conforme o contrato.

### T062–T065 — Implementação

- T062: `reciboja` em `UNIDADES` e `CONTEUDO_MINIMO` de `precisa-publicar.mjs`,
  `empacotar.mjs` e `publicar.mjs`. `smoke.mjs` ganhou as conferências do contrato e
  envia `User-Agent: nativcode-smoke/1` em todo `fetch`. A fonte é conferida por status
  e cabeçalhos, sem exigir Content-Type, que depende do `mime.types` do servidor.
- T063: `infra/nginx/reciboja.nativcode.com.br.conf` (`map`, `log_format`,
  `access_log off` na porta 80, `log_not_found off` na 443), `infra/servidor/logrotate-reciboja`
  e `infra/servidor/visitas-reciboja.sh`. `shellcheck` sem avisos. O `nginx -t` não rodou
  localmente (sem Nginx nem Docker ativo) e fica para a T067, no servidor.
- T064: `.github/workflows/principal.yml` ganhou:
  - no `verificar`: `--filter=@nativcode/reciboja-web` no E2E, um passo de `shellcheck`
    para o `visitas-reciboja.sh`, o pacote `reciboja` e o artefato `pacote-reciboja`;
  - o job `publicar-reciboja`;
  - a opção `reciboja` no `workflow_dispatch` e no `reverter`.

  `actionlint` sem erros.

- T065: `infra/README.md` ganhou a seção "ReciboJá": passos 1–8 com fazer, conferir e
  desfazer, "Métrica de visitas" e a ordem (`publicar.mjs` novo antes do merge). Também
  atualizei a árvore de arquivos, a lista de unidades do rollback manual e a tabela da
  chave (4 unidades). O passo 6 manda conferir, com `logrotate -d /etc/logrotate.conf`,
  que a regra `/var/log/nginx/*.log` do pacote do Nginx não pega o arquivo em duplicidade.

### T066 — Verificação (Node 24.23.0)

| Verificação                                     | Resultado                                                                         |
| ----------------------------------------------- | --------------------------------------------------------------------------------- |
| `pnpm format:check`                             | "All matched files use Prettier code style!"                                      |
| `pnpm lint`                                     | 5 tarefas com sucesso (inclui `check-boundaries`)                                 |
| `pnpm typecheck`                                | 5 tarefas com sucesso                                                             |
| `pnpm test` (boundaries)                        | 14 testes, 14 passando                                                            |
| `pnpm test` (`infra/**/*.test.mjs`)             | 161 testes, 161 passando                                                          |
| `pnpm test` (Vitest)                            | csp 18, site-api 83, site 47, precifica 177, reciboja 251                         |
| `pnpm build`                                    | 3 tarefas; reciboja `csp-estatica: 6 páginas, 7 hashes`                           |
| E2E (`turbo run test:e2e`, os três apps)        | precifica 130 passed; reciboja 184 passed, 6 skipped; site 203 passed, 13 skipped |
| `shellcheck infra/servidor/visitas-reciboja.sh` | sem avisos                                                                        |
| `actionlint .github/workflows/principal.yml`    | sem erros                                                                         |

### T067 — Servidor (2026-12-06)

Hostinger KVM 2, com `nativcode.com.br` e `precifica` no ar. Feito pelo responsável;
saídas resumidas sem IP.

| Passo                  | Resultado                                                                                                                                                                    |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. DNS                 | `A reciboja` = mesmo IPv4 de `precifica` (consultado de fora); sem `AAAA`                                                                                                    |
| 0. Levantamento antes  | `~/levantamento-antes-reciboja.txt` (a cópia antiga de `/tmp/nativcode-infra` foi trocada pela desta branch)                                                                 |
| 4. Certificado         | de fora: CN e SAN `reciboja.nativcode.com.br`, cadeia válida, vence em 2027-03-06                                                                                            |
| 5. Nginx               | `nginx -t` ok; `nginx -T` `e7cc4497…` → `3170470a…`; lista de arquivos: sai `nativcode-acme-reciboja.conf`, entra `reciboja.nativcode.com.br.conf`                           |
| 5. Conferência de fora | `http://reciboja…/x?y=1` → 301 `https://reciboja…/x?y=1`; `https://reciboja…/` 404 com HSTS, CSP, XFO, nosniff e `no-cache`; `nativcode.com.br` e `precifica` 200 como antes |
| 5. Registro            | `tail` do log: só `data método caminho status robô` (ex.: `… GET /404.html 404 1`), sem IP                                                                                   |

| Passo                    | Resultado                                                                                                      |
| ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| 2. Pasta                 | `/srv/nativcode/reciboja` criada (o `estado` abaixo a lê sem erro)                                             |
| 3. `publicar.mjs`        | `sha256sum` no servidor `b8cc0beab9b77973e4f18661eeeb418bd6473a0d29d96af33fd38d43509aec37`, igual ao da branch |
| 3. `estado`              | `reciboja`: `no_ar` null, `guardadas` []; `site`, `site-api` e `precifica` com as versões de antes             |
| 6. logrotate (corrigido) | ver abaixo; `logrotate -d /etc/logrotate.conf` sem `error:` nem `duplicate`                                    |
| 8. Levantamento "depois" | `diff` com o "antes": só as diferenças esperadas (tabela abaixo)                                               |

Seções que mudaram no `diff` dos levantamentos:

| Seção        | Diferença                                                            | Esperada? |
| ------------ | -------------------------------------------------------------------- | --------- |
| cabeçalho    | data                                                                 | sim       |
| Nginx        | hash do `nginx -T`; `server_name` `reciboja.nativcode.com.br` a mais | sim       |
| Certificados | `reciboja.nativcode.com.br`, válido até 2027-03-06                   | sim       |
| Memória      | números de uso                                                       | sim       |

Portas, pm2 (inclusive `nativcode-site-api` e o outro sistema), `sshd`, Node do sistema
e unidades com falha: sem diferença.

#### Passo 6: duplicidade no logrotate e correção

Com o registro em `/var/log/nginx/reciboja-visitas.log`, o `logrotate -d
/etc/logrotate.conf` mostrou:

```text
error: nginx:1 duplicate log entry for /var/log/nginx/reciboja-visitas.log
error: found error in file nginx, skipping
```

O `/var/log/nginx/*.log` de `/etc/logrotate.d/nginx` pegava o mesmo arquivo, e o
logrotate pulava a regra do Nginx inteira. Na hora, o arquivo
`/etc/logrotate.d/nativcode-reciboja` foi removido, e o mesmo `logrotate -d` voltou sem
`error:` nem `duplicate`.

Correção, aprovada pelo responsável, com o contrato primeiro:

- O registro mudou para `/var/log/nginx/reciboja/visitas.log`, numa subpasta criada à
  mão (`root:adm 755`) que o glob do Nginx não alcança.
- Contrato (`contracts/publicacao.md`), research §17 e quickstart atualizados.
- Testes antes do código: o caminho novo no Nginx, no logrotate e no script; o registro
  fora de `/var/log/nginx/*.log`; e nenhum arquivo com o caminho antigo. Vistos falhar
  (5 falhas).
- Arquivo do Nginx, `logrotate-reciboja`, `visitas-reciboja.sh` e README ajustados. O
  README ganhou a criação da pasta no passo 5, a explicação no passo 6, a instrução de
  desfazer na hora se aparecer `duplicate` e o filtro `error:`, que não casa com o nome
  `error.log`.
- No servidor:
  - a pasta foi criada (`install -d -o root -g adm -m 755 /var/log/nginx/reciboja`);
  - o arquivo do Nginx foi reinstalado, com `nginx -t` ok, e o `visitas.log` passou a
    ser criado ali;
  - o `logrotate-reciboja` foi reinstalado. O `logrotate -d` da regra nova pega
    `/var/log/nginx/reciboja/visitas.log`, semanal, 53 rotações, e o
    `logrotate -d /etc/logrotate.conf` saiu vazio;
  - o log antigo, só com as linhas de teste, foi apagado.
- Verificação: `pnpm format:check` ok; `pnpm lint` ok; `pnpm test` com boundaries 14/14
  e `infra/**` 162/162; `shellcheck infra/servidor/*.sh` sem avisos. Mudança só em
  `infra/` e na spec, sem efeito no build nem nos E2E.

### T068 — Produção (2026-12-06)

PR [#18](https://github.com/EderAndrew/nativcode-factory/pull/18): o `verificar`
passou e o merge na `main` gerou o commit `a1af037`. Run de publicação:
[47596951540](https://github.com/EderAndrew/nativcode-factory/actions/runs/47596951540),
com todos os jobs em `success`.

| Job                  | Decisão (`precisa-publicar`)                                             | Smoke |
| -------------------- | ------------------------------------------------------------------------ | ----- |
| `verificar`          | —                                                                        | —     |
| `publicar-reciboja`  | `sim: reciboja: nenhuma versão no ar`                                    | ok    |
| `publicar-site-api`  | `sim: … .github/workflows/principal.yml mudou (automação de publicação)` | ok    |
| `publicar-site`      | `sim: … .github/workflows/principal.yml mudou (automação de publicação)` | ok    |
| `publicar-precifica` | `sim: … .github/workflows/principal.yml mudou (automação de publicação)` | ok    |
| `reverter`           | pulado (só no `workflow_dispatch`)                                       | —     |

O `tasks.md` esperava "sem mudança" nas demais unidades. Como este merge muda `infra/`
e o workflow, a regra de `precisa-publicar` republica todas (contracts/publicacao.md,
"Publica quando muda"). As três passaram no smoke test.

Smoke contra produção, rodado de fora (`node infra/ci/smoke.mjs reciboja`, tentativa
1/3, ok):

- `/` 200, com cabeçalhos, `no-cache` e `<meta>` de CSP; arquivo de `/_next/static/`
  imutável.
- `/privacidade/` 200 e `/termos/` 200, com cabeçalhos e `<meta>` de CSP.
- Endereço inexistente: 404 do app.
- `/fontes/Inter-Regular.ttf` 200 com os cabeçalhos. Sai como
  `application/octet-stream`, porque o `mime.types` do servidor não conhece `.ttf`; o app
  lê a fonte como bytes, sem efeito no PDF.
- `http://…/smoke-…?v=1` → 301 para `https://…/smoke-…?v=1`.
- Certificado válido até 2027-03-06 (89 dias).

#### Rollback automático, publicação e reversão manuais (2026-12-06)

O `workflow_dispatch` publica o `GITHUB_SHA` da `main`. Depois do merge do PR #19
(`55aa7bb`, só `specs/`), esse commit era diferente do que estava no ar (`a1af037`), com
o mesmo conteúdo do ReciboJá. Isso deu a segunda versão que faltava para uma troca de
verdade. A variável `SMOKE_FALHAR` tinha sido criada com o valor `true`, que faria o
smoke recusar o pedido (código 2) em todas as unidades. Foi corrigida para `reciboja`
antes do teste e apagada depois.

| Teste                                         | Run                                                                                     | Resultado                                                                                                                                                                                         | Job  |
| --------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| Rollback automático (`SMOKE_FALHAR=reciboja`) | [47598962201](https://github.com/EderAndrew/nativcode-factory/actions/runs/47598962201) | no ar `a1af037` → `receber` e `ativar` `55aa7bb` → smoke "falha provocada" nas 3 tentativas → "Reverter (smoke com falha)": `reverter: no ar` (`a1af037`); job `failure`, outras unidades puladas | —    |
| Variável apagada                              | —                                                                                       | `gh variable list --env production`: só `SITE_ENVIO_CONFIRMADO`; smoke de fora ok                                                                                                                 | —    |
| `publicar reciboja` (`workflow_dispatch`)     | [47599515092](https://github.com/EderAndrew/nativcode-factory/actions/runs/47599515092) | `sim: pedido manual`; no ar `a1af037` → `55aa7bb`; smoke ok                                                                                                                                       | 19 s |
| `reverter reciboja` (sem `versao`)            | [47599922154](https://github.com/EderAndrew/nativcode-factory/actions/runs/47599922154) | `estado` antes `55aa7bb`, depois `a1af037`; `reverter: no ar`; smoke ok                                                                                                                           | 15 s |

Os tempos são os do job, do início ao fim; a troca em si (`ativar` ou `reverter`) leva
menos de 2 s nos logs, abaixo de 1 min (quickstart §4). Estado final: `reciboja` em
`a1af037`, com `55aa7bb` guardado. O conteúdo é o mesmo, e o próximo merge que mudar o
ReciboJá publica a versão nova pela regra de sempre.

#### Cenários em produção e visitas sem IP

Conferidos pelo responsável em 2026-12-06, que informou o resultado sem colar as saídas:

- Cenários 2, 9, 12 e 14 do quickstart em `https://reciboja.nativcode.com.br`: ok.
- `visitas-reciboja.sh` mostrou a contagem por dia, e
  `zcat -f /var/log/nginx/reciboja/visitas.log* | grep -cE '([0-9]{1,3}\.){3}[0-9]{1,3}'`
  deu 0 IPs no registro (SC-017).

O levantamento "depois" da T067 já foi comparado, sem mudanças fora do previsto.

## Phase 15 — Site institucional (T069–T072)

### T069 — Benefício principal (2026-12-06)

Proposto pelo agente com duas alternativas (privacidade; "sem editor de texto nem
modelo"). O responsável aprovou: **"Valor por extenso escrito para você, pronto para
baixar ou imprimir."** A frase não repete a descrição de FR-094 ("gratuitamente, sem
cadastro e em poucos segundos") e destaca o trabalho que o produto poupa.

### T070 — Testes antes (2026-12-06)

- `src/content/derive.test.ts`: o registro real lista `["precifica", "reciboja"]`; a
  entrada do ReciboJá é igual aos dados de FR-094 (nome, categoria, descrição, benefício
  aprovado, `gratuito`, `BusinessApplication`, URL, `disponivel`, cor `#4f46e5`, ícone
  `recibo`) e o link diz "Acessar ReciboJá".
- `src/components/render.test.tsx`: os `<h3>` da seção são `Precifica`, `ReciboJá`, nessa
  ordem; o `article#reciboja` tem categoria, "Gratuito", descrição, benefício, a cor, o
  ícone (`data-icone="recibo"`) e o link `https://reciboja.nativcode.com.br` com o nome
  acessível "Acessar ReciboJá, site externo", sem `target`; o rodapé lista o ReciboJá.
- `e2e/us2-produtos.spec.ts`: dois cards, o conteúdo e o ícone do ReciboJá; o card e o
  rodapé levam a `https://reciboja.nativcode.com.br`.
- `e2e/seo.spec.ts`: o JSON-LD tem as duas ofertas em `makesOffer`.

Antes do código, `vitest run` do site: **5 failed | 44 passed (49)**, todas as falhas nos
testes novos ou atualizados. Ficou de fora da T070 o teste
"estado real: … em makesOffer" do `derive.test.ts`, que também depende do registro: ele
falhou na primeira rodada da T071 e foi atualizado ali para as duas URLs.

### T071 — Registro e ícone (2026-12-06)

- `IconeProduto` = `"etiqueta-preco" | "recibo"`; `ReciboIcon` em
  `src/components/icons.tsx` (SVG inline decorativo, `aria-hidden`, como os outros: um
  recibo com a borda de baixo picotada e três linhas); o card mapeia `recibo` e marca o
  ícone com `data-icone`. Branco sobre `#4f46e5` dá cerca de 6,3:1, acima dos 3:1 de
  ícone.
- Entrada `reciboja` em `src/content/produtos.ts`, depois do Precifica. A chamada
  "Acessar ReciboJá" já sai do `linkDeAcesso` (`Acessar {nome}`), sem mudança no card
  além do ícone (research §18). A vitrine do hero continua só com o Precifica.
- **Ajuste no E2E de US3**: o teste "nenhum pedido de cadastro" procurava "cadastro" no
  texto da página inicial, e a descrição de FR-094 diz "sem cadastro". Só essa expressão
  sai do texto antes da busca; as outras proibições ("cadastre-se", "faça login" etc.)
  continuam valendo.

Verificação (Node 24):

| Comando                                                  | Resultado                                                                                             |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `vitest run` (site)                                      | 5 files, **49 passed**                                                                                |
| `turbo run lint typecheck --filter=@nativcode/site-web`  | 2 successful                                                                                          |
| `turbo run test:e2e --filter=@nativcode/site-web`        | 1ª rodada: 2 failed (US3, "cadastro"), 203 passed; depois do ajuste: **205 passed**, 13 skipped       |
| `pnpm lint && pnpm typecheck && pnpm test && pnpm build` | exit 0; fronteiras 14/14, infra 162/162; builds: site 8 páginas/9 hashes, ReciboJá 6/7, Precifica 3/4 |
| `pnpm format:check`                                      | ok                                                                                                    |

### T072 — Publicação do site (2026-12-06)

PR #20 (T068 e T069–T071) mergeado em `72491d6`. A CI do PR e o push na `main`
([47601958449](https://github.com/EderAndrew/nativcode-factory/actions/runs/47601958449))
falharam no `verificar` pelo mesmo E2E do ReciboJá, sem relação com o PR:
`us10-tema.spec.ts`, "a escolha feita em outra aba é aplicada (evento storage)". Na CI
do PR, a segunda rodada passou; no push da `main`, nada foi publicado. Causa: os botões
de tema vêm no HTML estático, mas o clique e o ouvinte de `storage` só valem depois da
hidratação, e o teste podia clicar antes. O PR #21 (só o teste) passou a esperar
`networkidle` nas duas abas e a conferir a escolha gravada antes de olhar a outra aba.
Localmente: `--repeat-each=15` deu 30 passed, 0 failed; o arquivo inteiro, 20 passed.

PR #21 mergeado em `da7ae52`; run
[47603168731](https://github.com/EderAndrew/nativcode-factory/actions/runs/47603168731):

| Unidade     | Decisão                                                            | Resultado             |
| ----------- | ------------------------------------------------------------------ | --------------------- |
| `site`      | `sim`: a pasta da unidade mudou desde `a1af037`                    | publicado, smoke ok   |
| `reciboja`  | `sim`: `e2e/us10-tema.spec.ts` mudou (o pacote é o mesmo conteúdo) | republicado, smoke ok |
| `precifica` | `não`: sem mudança desde `a1af037`                                 | —                     |
| `site-api`  | `não`: sem mudança desde `a1af037`                                 | —                     |

O `precisa-publicar` olha a pasta inteira da unidade, inclusive `e2e/`: uma mudança só
de teste republica o app com o mesmo conteúdo.

Conferido de fora, em `https://nativcode.com.br/`: 200; os `<h3>` da seção de produtos
são Precifica e ReciboJá, nessa ordem; o `article#reciboja` tem o benefício aprovado, o
ícone `recibo` e o link "Acessar ReciboJá" para `https://reciboja.nativcode.com.br`, que
responde 200; o JSON-LD tem o ReciboJá em `makesOffer`. O responsável abriu o site no
navegador e conferiu o card e o link em produção (SC-018).

## Final Phase — Polish & Cross-Cutting Concerns (T073–T078)

Ambiente: Node v24.23.0, pnpm 11.25.0, base `835155c`.

### T073 — Documentação (2026-12-06)

- `README.md` da raiz: ReciboJá na tabela de aplicações ("No ar em
  `reciboja.nativcode.com.br`"), `apps/reciboja/web` na estrutura, comando do E2E, as
  tarefas declaradas pelo pacote e, em "Publicação", a quarta unidade (`reciboja`), a
  métrica de visitas sem IP e o `shellcheck` do `visitas-reciboja.sh`.
- `CLAUDE.md`: `apps/reciboja/web` na estrutura, "três apps web" no build com
  `csp-estatica`, `reciboja` nas unidades da publicação (com o ADR 0009), seção de
  comandos do ReciboJá (Vitest, E2E na porta 4175, um teste isolado) e `shellcheck` do
  script de visitas. O mesmo Chromium serve aos três apps (`@playwright/test` 1.65.2 em
  todos).
- `apps/reciboja/web/README.md`: o que o app faz, comandos, um teste isolado, como servir
  o `out/`, telemetria, build (jsPDF e fontes sob demanda, opcionais excluídas),
  publicação, limitações (nada guardado, não é nota fiscal, CPF/CNPJ só pela estrutura,
  faixas de valor e data, limites do logotipo, uma página A4, download no iOS, E2E só no
  Chromium) e estrutura.

### T074 — Evidências no ADR 0009 (2026-12-06)

Seção "Evidências da implementação" no fim de `docs/adr/0009-reciboja-architecture.md`,
no formato do ADR 0008: uma linha por decisão com os números e as runs deste arquivo, e
as pendências da T076.

### T075 — Verificação completa (2026-12-06)

Rodada duas vezes: a primeira com o cache do Turborepo (11 tarefas reaproveitadas); a
segunda, registrada abaixo, com `TURBO_FORCE=true` (0 `cache hit`, todas as tarefas
executadas).

| Verificação                                                                                                          | Resultado                                                                                                                                        |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm lint`                                                                                                          | `check-boundaries: 7 pacote(s) verificado(s), nenhuma violação.`; 5 tarefas ok                                                                   |
| `pnpm typecheck`                                                                                                     | 5 tarefas ok                                                                                                                                     |
| `pnpm test` (boundaries)                                                                                             | 14 testes, 14 passando                                                                                                                           |
| `pnpm test` (`infra/**/*.test.mjs`)                                                                                  | 162 testes, 162 passando                                                                                                                         |
| `pnpm test` (Vitest)                                                                                                 | csp 18, site-api 83, site 49, precifica 177, reciboja 251 — todos passando                                                                       |
| `pnpm build`                                                                                                         | 3 tarefas; reciboja 6 páginas / 7 hashes, precifica 3 / 4, site 8 / 9                                                                            |
| `pnpm format:check`                                                                                                  | 1ª: `apps/reciboja/web/README.md` fora do padrão (tabela); corrigido com `prettier --write`; depois "All matched files use Prettier code style!" |
| `turbo run test:e2e --filter=@nativcode/reciboja-web --filter=@nativcode/precifica-web --filter=@nativcode/site-web` | 6 tarefas ok: precifica 130 passed; reciboja 184 passed, 6 skipped; site 205 passed, 13 skipped                                                  |
| `shellcheck infra/servidor/visitas-reciboja.sh infra/servidor/levantamento.sh`                                       | sem avisos                                                                                                                                       |

Os 6 ignorados do ReciboJá são os testes só de celular (US5) no projeto `computador`; os
13 do site são os mesmos de antes (T071). Resultados iguais aos da T066/T071 (a contagem
do site subiu de 47 para 49 testes Vitest e de 203 para 205 E2E com a T070–T071).

### T076 — Verificações manuais (2026-12-06)

**Encerrada pelo responsável** em 2026-12-06, com o relato abaixo. Só o que foi relatado
está registrado aqui; o resto não tem evidência.

- **Computador**: fluxo completo, inclusive o download do PDF, "perfeito".
- **Android + Chrome (aparelho do responsável)**: tudo funcionou, exceto o download do
  PDF. O botão ficou em "Gerando PDF…" e não terminou nem mostrou a mensagem de falha.
  - Não reproduzido pelo agente contra a produção (Chromium com o perfil Pixel 7 do
    Playwright, toque): pelo botão da prévia e pela barra fixa, o PDF baixou em < 1 s;
    com CPU 6× mais lenta e rede de 400 ms / ~50 KB/s, baixou em ~10 s.
  - Servidor conferido: fontes `/fontes/Inter-*.ttf` com 200; CSP permite o chunk do
    jsPDF e as fontes (`script-src 'self'`, `connect-src 'self'`).
  - O responsável atribuiu ao próprio aparelho e não pediu correção. **Limitação
    conhecida, causa não identificada**: uma etapa da geração que nunca termina deixa o
    botão em "Gerando PDF…" sem limite de tempo. Para investigar se voltar a ocorrer:
    depuração remota (`chrome://inspect`) no aparelho.
- **Sem evidência registrada** (não executados ou não relatados): VoiceOver (15),
  Safari e Firefox, iOS, impressão no celular (14), Lighthouse e INP em timespan (16,
  NFR-002), tempo de geração no celular de referência (NFR-004, 18), revisão visual nos
  dois temas e tamanhos (SC-015, 19) e teste de usabilidade com ≥ 5 pessoas (SC-001,
  17). Os critérios ligados a eles continuam **pendentes** na tabela da T077.

### T077 — Cobertura da spec (2026-12-06)

Cada FR, NFR e SC de `spec.md` (95 FR, 24 NFR, 18 SC; conferido por script contra as
marcações `**FR-…**`, `**NFR-…**` e `**SC-…**`) com a tarefa que o entrega e a evidência
neste arquivo. "E2E" = `apps/reciboja/web/e2e/`; "unit" = Vitest em `src/`. Os E2E rodam
nos projetos `celular` (320 px) e `computador`, com axe (WCAG 2.2 AA, `target-size`).

**Requisitos funcionais**

| Requisitos                                                        | Tarefas               | Evidência                                                                                                                                                    |
| ----------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FR-001–FR-009 (emitente e pagador, CPF/CNPJ, sem consulta)        | T011, T017, T027–T028 | unit `documento.test.ts`, `recibo.test.ts`; E2E `us1-gerar` (formatação e erro de CPF); `fetch` só das fontes (T043)                                         |
| FR-010–FR-013, FR-081 (valor, formato, extenso, formas)           | T009, T010, T016      | unit `valor.test.ts`, `extenso.test.ts`; E2E `us1-gerar` (valor inválido, "Outros"), `us3-extenso`                                                           |
| FR-014–FR-022 (descrição, forma, data, local, número)             | T012–T014, T027       | unit `texto.test.ts`, `data.test.ts`, `recibo.test.ts`; E2E `us1-gerar`, `us2-previa`. FR-022 por inspeção: o nº é campo livre, sem sugestão nem contador    |
| FR-023–FR-027 (extenso atualizado, plural, igual, só leitura)     | T010, T034–T035       | unit `extenso.test.ts` (tabela da spec, SC-003); E2E `us3-extenso` (campo, prévia e PDF iguais; não editável)                                                |
| FR-028–FR-037 (logotipo)                                          | T044–T048             | unit `imagem.test.ts`; E2E `us7-logotipo` (válidos, recusas com motivo, trocar, remover, 48 × 20 mm), `us6-privacidade` com logotipo                         |
| FR-038–FR-044 (prévia, exemplos, mesmo conteúdo, fundo branco)    | T031–T032, T040–T041  | E2E `us2-previa` (texto do PDF = prévia), `us10-tema` (documento branco), `us5-celular` (documento inteiro); unit `pdf.test.ts` (recusa exemplos)            |
| FR-045–FR-057 (PDF)                                               | T023–T026, T036–T039  | unit `layout-pdf.test.ts`, `pdf.test.ts` (1 página A4, acentos, texto selecionável, limite); E2E `us1-gerar`, `us4-pdf` (andamento, falha, cliques); T039    |
| FR-058–FR-062 (impressão)                                         | T049–T050             | E2E `us8-imprimir` (só o documento, A4, inválido não abre, dados intactos)                                                                                   |
| FR-063–FR-068 (limpar)                                            | T051–T052             | E2E `us9-limpar`; unit `recibo.test.ts` (`estadoInicial`, `noEstadoInicial`)                                                                                 |
| FR-069–FR-074 (tema)                                              | T053–T054             | E2E `us10-tema` (sistema, troca lembrada, armazenamento bloqueado, outra aba, documento branco)                                                              |
| FR-075–FR-080, FR-082, FR-089, FR-090 (institucional, legal, SEO) | T055–T057             | E2E `paginas.spec.ts`; textos aprovados pelo responsável (T056)                                                                                              |
| FR-083–FR-088 (erros, limites, espaços, texto literal, memória)   | T012, T028, T042–T043 | unit `texto.test.ts`; E2E `us1-gerar` (`aria-describedby`, foco), `us6-privacidade` (E11, armazenamento); `close()`/`revokeObjectURL` no código (T026, T048) |
| FR-091, FR-093, FR-095 (publicação, servidor, log sem IP)         | T058–T068             | `infra/**/*.test.mjs`; T067 (servidor), T068 (run `47596951540`, 0 IPs no registro)                                                                          |
| FR-092 (visitas por dia)                                          | T061, T063, T068      | `visitas-reciboja.test.mjs`; contagem mostrada em produção (T068)                                                                                            |
| FR-094 (card no site)                                             | T069–T072             | testes do site (T070–T071); card em produção (T072)                                                                                                          |

**Requisitos não funcionais**

| Requisito | Tarefas          | Evidência                                                                                                       | Estado       |
| --------- | ---------------- | --------------------------------------------------------------------------------------------------------------- | ------------ |
| NFR-001   | T033, T076       | Lighthouse preliminar no build local: 98–99 / 100 / 96 / 100 (T033); medição final no domínio                   | **pendente** |
| NFR-002   | T033, T076       | LCP 2,2–2,3 s e CLS 0 no Lighthouse preliminar; INP em modo timespan e celular de referência                    | **pendente** |
| NFR-003   | T033             | máx. 40 ms com CPU 4× (meta 100 ms)                                                                             | ok           |
| NFR-004   | T037–T038, T076  | E2E `us4-pdf` (andamento visível, sem travar); tempo ≤ 3 s no celular de referência                             | **pendente** |
| NFR-005   | T038–T039        | JS inicial sem jsPDF; E2E `us4-pdf` (chunk e fontes só sob demanda)                                             | ok           |
| NFR-006   | T028, T051, T076 | E2E com teclado (Tab, Esc) e foco nos erros; percurso completo só pelo teclado na verificação manual            | **pendente** |
| NFR-007   | T027–T028        | E2E `us1-gerar` ("campos obrigatórios identificados no texto")                                                  | ok           |
| NFR-008   | T028, T038, T048 | E2E: `role=status` do resumo, `aria-busy` e anúncio da geração, recusa do logotipo; leitor de tela real na T076 | **pendente** |
| NFR-009   | T020             | tabela de contraste dos dois temas, com ajustes (T020); axe nos dois temas                                      | ok           |
| NFR-010   | T008             | axe com `target-size` em todos os E2E                                                                           | ok           |
| NFR-011   | T020             | `@media (prefers-reduced-motion: reduce)` em `globals.css`                                                      | ok           |
| NFR-012   | T051–T052        | E2E `us9-limpar` (foco em "Cancelar", Esc, foco devolvido)                                                      | ok           |
| NFR-013   | T008, T076       | axe sem violações em todos os E2E; verificação com leitor de tela                                               | **pendente** |
| NFR-014   | T076             | Safari, Firefox, Edge, Android e iOS com download e impressão                                                   | **pendente** |
| NFR-015   | T040–T041        | E2E `us5-celular` (320 px, erros, textos longos, texto a 200%)                                                  | ok           |
| NFR-016   | T042, T046       | E2E `us6-privacidade` com rede observada e logotipo; mutação provocada detectada (T046)                         | ok           |
| NFR-017   | T042, T054       | E2E `us6-privacidade` (só `reciboja-tema`)                                                                      | ok           |
| NFR-018   | T042             | E2E `us6-privacidade` (nada para outra origem); CSP do build                                                    | ok           |
| NFR-019   | T054, T063, T068 | `csp-estatica: 6 páginas, 7 hashes`; E2E "CSP sem violações"; smoke em produção com cabeçalhos                  | ok           |
| NFR-020   | T012, T045, T048 | unit `texto.test.ts`, `imagem.test.ts`; E2E `us7-logotipo` (3 MB recusado antes de ler)                         | ok           |
| NFR-021   | T004, T066       | `pnpm audit --prod --audit-level high` sem vulnerabilidades (T004); `pnpm audit` no `verificar` de cada PR      | ok           |
| NFR-022   | T043             | nenhum segredo nem variável de ambiente no app; busca de chaves privadas no `verificar`                         | ok           |
| NFR-023   | T009–T019        | domínio em `src/domain/` sem React, 251 testes Vitest                                                           | ok           |
| NFR-024   | T003             | `check-boundaries`: nenhuma violação (T075)                                                                     | ok           |

**Critérios de sucesso**

| Critério | Evidência                                                                                                                                         | Estado       |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| SC-001   | teste de usabilidade com ≥ 5 pessoas (T076)                                                                                                       | **pendente** |
| SC-002   | E2E `us1-gerar` ("sem cadastro"); nenhuma rota de conta ou pagamento                                                                              | ok           |
| SC-003   | unit `extenso.test.ts`; E2E `us3-extenso` (campo, prévia e PDF); impressão = mesmo documento da prévia (`us8`)                                    | ok           |
| SC-004   | E2E `us6-privacidade`                                                                                                                             | ok           |
| SC-005   | E2E `us6-privacidade` ("recarregar ou reabrir a página não recupera nada")                                                                        | ok           |
| SC-006   | unit `layout-pdf.test.ts`, `pdf.test.ts` (mínimo, limite, logotipo alto); E2E `us7-logotipo`                                                      | ok           |
| SC-007   | E2E `us2-previa`, `us3-extenso`, `us7-logotipo` (texto e imagem do PDF)                                                                           | ok           |
| SC-008   | ver NFR-001 e NFR-002                                                                                                                             | **pendente** |
| SC-009   | axe sem violações nos E2E (ok); verificação manual (T076)                                                                                         | **pendente** |
| SC-010   | 320 px nos E2E e cenários 2, 9, 12 e 14 em produção (T068); Android, iOS e navegadores de NFR-014 (T076)                                          | **pendente** |
| SC-011   | rollback automático, `publicar` e `reverter` só do `reciboja`, outras unidades intactas (T068)                                                    | ok           |
| SC-012   | E2E do Precifica e do site verdes (T066, T075)                                                                                                    | ok           |
| SC-013   | ver NFR-021                                                                                                                                       | ok           |
| SC-014   | exportação estática, sem backend nem banco (ADR 0009); nenhuma requisição além dos arquivos do app                                                | ok           |
| SC-015   | revisão visual do responsável nos dois temas e tamanhos (T076)                                                                                    | **pendente** |
| SC-016   | um teste automatizado por cenário crítico: tabelas acima (valor, extenso, documentos, datas, logotipo, conteúdo, privacidade, geração, impressão) | ok           |
| SC-017   | contagem por dia e 0 IPs nos registros (T068)                                                                                                     | ok           |
| SC-018   | card publicado depois da T068, link conferido pelo responsável (T072); testes do site verdes                                                      | ok           |

**Observações**

- SC-011: o primeiro merge com a unidade (PR #18) republicou também as outras três,
  porque mudou `infra/` e o workflow; é a regra de `precisa-publicar`
  (contracts/publicacao.md), e as três passaram no smoke. Reversão e republicação do
  ReciboJá não tocaram nas outras.
- FR-022 e FR-087 têm evidência por inspeção do código, não por teste dedicado.

**Pendências explícitas** (todas da T076, do responsável): NFR-001, NFR-002, NFR-004
(tempo), NFR-006 (percurso manual), NFR-008 e NFR-013 (leitor de tela), NFR-014, SC-001,
SC-008, SC-009 (parte manual), SC-010 (aparelhos reais e outros navegadores) e SC-015.
Nenhuma pendência de código.

### T078 — Definition of Done (2026-12-06)

Conferida contra a Constitution ("Definition of Done"); tarefa encerrada pelo
responsável em 2026-12-06, ciente das pendências marcadas abaixo.

| Item                                                     | Evidência                                                                       | Estado       |
| -------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------ |
| Dor resolvida e critérios de aceitação atendidos         | T077 (FR e cenários cobertos); SC-001, SC-008, SC-009, SC-010, SC-015 pendentes | parcial      |
| Escopo mínimo e dependências justificadas                | T004, ADR 0009                                                                  | ok           |
| Identidade própria, fluxo responsivo e acessível         | T020, axe nos E2E, 320 px; verificação manual de acessibilidade não feita       | parcial      |
| Regras críticas e casos limite testados; fluxo verificado | unit + E2E (SC-016); fluxo em produção no computador e no Android (T076)       | ok           |
| Lint, typecheck, testes e build                          | T075                                                                            | ok           |
| Segurança verificada; riscos bloqueadores tratados       | E2E `us6-privacidade`, CSP por página, registro sem IP (T068)                   | ok           |
| Dados, credenciais e dependências isolados               | exportação estática, sem backend, banco nem segredos (ADR 0009)                 | ok           |
| ADRs e instruções de execução/deploy atualizados         | T073, T074                                                                      | ok           |
| Publicação e rollback independentes                      | T068 (SC-011)                                                                   | ok           |
| Métricas mínimas e hipótese comercial, com privacidade   | contagem diária sem IP (SC-017); hipótese na spec                               | ok           |
| Smoke test em produção após a publicação                 | T068, T072                                                                      | ok           |

Pendências que ficam abertas: as da T076 (acima) e a limitação do download no Android do
responsável.
