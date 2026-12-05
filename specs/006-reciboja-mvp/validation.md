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
