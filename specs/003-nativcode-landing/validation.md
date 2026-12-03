# Validação — 003 Landing page institucional da NativCode

Registro da saída real de cada verificação de `tasks.md`. Caminhos absolutos da máquina
local foram substituídos por caminhos relativos à raiz do repositório. Nenhum secret ou
dado pessoal é registrado.

- **Data de início**: 2026-12-03
- **Branch**: `003-nativcode-landing`
- **Commit base**: `1731bb9` (spec 002); `8c9c064` (spec, plano e tarefas da 003) é o HEAD
  no início da implementação
- **Executor**: agente (Claude Code)

```text
$ nvm use
Now using node v24.23.0

$ node -v
v24.23.0

$ pnpm -v
11.25.0
```

## Phase 1 — Setup

### T001 — Este arquivo

Criado em 2026-12-03 com o cabeçalho acima.

### T002 — Documentação empacotada lida

Lida antes de criar o pacote. O Next.js ainda não está instalado em `apps/site/web`; a
versão é a mesma do Precifica (16.4.6), então a leitura foi feita na cópia instalada dele
(`apps/precifica/web/node_modules/next/dist/docs/01-app`).

**Turborepo 2.11.13** (`node_modules/turbo/docs`): `README.md` e
`reference/package-configurations.mdx` ("How it works", "Inheritance behavior", "Extending
arrays with `$TURBO_EXTENDS$`", "Limitations"). Confirmado: `extends: ["//"]`; arrays
substituem por padrão; `$TURBO_EXTENDS$` como primeiro item de `outputs`; tarefa própria do
pacote (`test:e2e`) permitida; só a chave `tasks` pode ser sobrescrita.

**Next.js 16.4.6**:

| Página                                                                | Conclusão                                                                                                                                                                          |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `02-guides/static-exports.md`                                         | `output: 'export'` gera `out/`; `trailingSlash: true` emite `/x/index.html`; Route Handlers exigem `export const dynamic = 'force-static'`; imagem com loader padrão não suportada |
| `03-api-reference/05-config/01-next-config-js/trailingSlash.md`       | Com `output: "export"`, `/privacidade` vira `out/privacidade/index.html`; arquivos com extensão (`/sitemap.xml`, `/robots.txt`) ficam sem barra                                    |
| `03-api-reference/03-file-conventions/01-metadata/sitemap.md`         | `app/sitemap.ts` devolve `MetadataRoute.Sitemap`; é um Route Handler especial                                                                                                      |
| `03-api-reference/03-file-conventions/01-metadata/robots.md`          | `app/robots.ts` devolve `MetadataRoute.Robots`; "cached by default"                                                                                                                |
| `03-api-reference/03-file-conventions/01-metadata/opengraph-image.md` | Arquivo `opengraph-image.(jpg                                                                                                                                                      | jpeg | png | gif)`no segmento gera as meta`og:image`(com largura/altura);`.alt.txt` opcional; limite de 8 MB |
| `03-api-reference/03-file-conventions/01-metadata/app-icons.md`       | `icon` aceita `.svg` (gera `sizes="any"`); `apple-icon` aceita `.jpg`/`.png`                                                                                                       |
| `03-api-reference/02-components/font.md`                              | `next/font/local`: `src` obrigatório, `display`, `preload` (padrão `true`), `adjustFontFallback` (padrão `'Arial'`), `variable`; o arquivo pode ficar dentro de `app/`             |

Divergências com research.md:

- **§2**: nenhuma.
- **§8**: nenhuma; a métrica de fallback (`adjustFontFallback: 'Arial'`) já é o padrão do
  `next/font/local`, sem configuração extra.
- **§10**: as páginas de `sitemap` e `robots` **não** mencionam `force-static`; a exigência
  vem de `static-exports.md` (Route Handlers). Mantido `dynamic = "force-static"` como no
  research; o build da T051 confirma.

### T003 — ADR 0006

`docs/adr/0006-institutional-site.md` criado como **Aceito** (2026-12-03, aprovado pelo
responsável na análise), com localização `apps/site/web` (exceção de nomenclatura), script
de tema inline com hash na CSP, preferência de tema no navegador, fonte auto-hospedada e
polyfill condicional; índice em `docs/adr/README.md` atualizado. Escrito antes de qualquer
arquivo em `apps/site/`.

- **Divergência com tasks.md**: a tarefa nomeia o arquivo `0006-site-institucional.md`;
  `docs/adr/README.md` ("Numeração") manda o nome do arquivo em inglês, como os
  existentes. Usado `0006-institutional-site.md`; T056 se refere a este arquivo.

### T004 — `package.json` do app

`apps/site/web/package.json`: `@nativcode/site-web`, `private`, `type: module`,
`engines.node` `">=24 <25"` (igual ao Precifica), scripts `dev`, `build`, `lint`
(`eslint .`), `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `test:e2e`
(`playwright test`), `verify:release` (`node scripts/verify-release.mjs`, criado na T047) e
`clean`.

### T005 — Instalação das dependências

Reconferência da regra das 24 h em 2026-12-03T15:17Z (`npm view <pacote> time`, maior
versão estável publicada há mais de 24 h): todas as versões do plan.md continuam as mais
novas elegíveis. Única versão mais nova existente: `next` 16.5.0 (2026-12-02T16:09Z, ainda
< 24 h). `@types/node` fica na linha 24 (Node 24), como no Precifica. Nenhuma versão mudou.

```text
$ pnpm --filter @nativcode/site-web add next@16.4.6 react@19.3.1 react-dom@19.3.1 @oddbird/popover-polyfill@0.7.3 class-variance-authority@0.7.1 clsx@2.1.1 tailwind-merge@3.7.3
✓ Lockfile passes supply-chain policies (verified 3h ago)
Progress: resolved 330, reused 0, downloaded 0, added 0, done
.                                        |   +1 +
Done in 2.8s using pnpm v11.25.0
EXIT=0

$ pnpm --filter @nativcode/site-web add -D tailwindcss@4.3.5 @tailwindcss/postcss@4.3.5 @types/react@19.3.3 @types/react-dom@19.3.0 @types/node@24.19.4 vitest@5.1.2 vite@8.4.1 @playwright/test@1.65.2 @axe-core/playwright@4.14.1 eslint@10.16.0 eslint-plugin-react-hooks@7.1.1 '@nativcode/eslint-config@workspace:*' '@nativcode/typescript-config@workspace:*'
✓ Lockfile passes supply-chain policies (verified 11s ago)
Progress: resolved 330, reused 0, downloaded 0, added 0, done
Done in 1.5s using pnpm v11.25.0
EXIT=0

$ pnpm --filter @nativcode/site-web ls --depth 0
dependencies:
├── @oddbird/popover-polyfill@0.7.3
├── class-variance-authority@0.7.1
├── clsx@2.1.1
├── next@16.4.6
├── react@19.3.1
├── react-dom@19.3.1
├── tailwind-merge@3.7.3
devDependencies:
├── @axe-core/playwright@4.14.1
├── @nativcode/eslint-config@link:../../../packages/shared/eslint-config
├── @nativcode/typescript-config@link:../../../packages/shared/typescript-config
├── @playwright/test@1.65.2
├── @tailwindcss/postcss@4.3.5
├── @types/node@24.19.4
├── @types/react@19.3.3
├── @types/react-dom@19.3.0
├── eslint@10.16.0
├── eslint-plugin-react-hooks@7.1.1
├── tailwindcss@4.3.5
├── vite@8.4.1
└── vitest@5.1.2
20 packages
```

- Uma primeira tentativa do comando `-D` falhou no shell (`zsh: no matches found:
  @nativcode/eslint-config@workspace:*`) antes de chamar o pnpm, por causa do `*` sem
  aspas; repetida com aspas, acima.
- **Build scripts**: nenhum pedido (sem `ERR_PNPM_IGNORED_BUILDS` sob
  `strictDepBuilds: true`); `pnpm-workspace.yaml` sem diferença. Arquivos da raiz alterados:
  só `pnpm-lock.yaml`.

### T006–T011 — Configurações

| Tarefa | Arquivo(s)                                       | Origem / diferença em relação ao Precifica                                                                                             |
| ------ | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| T006   | `tsconfig.json`                                  | Igual, mais `scripts` no `include`                                                                                                     |
| T007   | `next.config.ts`                                 | Igual, mais `trailingSlash: true`                                                                                                      |
| T008   | `eslint.config.mjs`                              | Igual (base + `react-hooks`; mesmos `ignores`)                                                                                         |
| T009   | `postcss.config.mjs`, `vitest.config.ts`         | PostCSS igual; Vitest com `include: ['src/**/*.test.{ts,tsx}']`                                                                        |
| T010   | `turbo.json`                                     | Igual (`$TURBO_EXTENDS$`, `.next/**`, `!.next/cache/**`, `!.next/dev/**`, `out/**`; `test:e2e` com `dependsOn: ["build"]`, sem cache) |
| T011   | `e2e/serve-static.mjs`, `playwright.config.ts`   | Porta 4174 (Precifica usa 4173); tipos `.xml` e `.png` acrescentados ao servidor (sitemap e imagens); mesmos projetos 320 × 640 e 1280 × 800 |

O `next build` não reescreveu o `tsconfig.json` (só a diferença de `scripts` em relação ao
do Precifica).

### T012 — Esqueleto e verificação

`src/app/layout.tsx` (`<html lang="pt-BR">`, título), `src/app/page.tsx` (`<main>` com um
`<h1>`) e `src/app/globals.css` (`@import "tailwindcss"`). Consultado o modern-web-guidance
(guia `html`, §1): doctype, `lang`, `meta viewport` (o Next.js já emite `charset` e
`viewport`), um único `<h1>`, landmarks.

Primeira execução com `test` incluído:

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/site-web
@nativcode/site-web:test: No test files found, exiting with code 1
@nativcode/site-web:test: include: src/**/*.test.{ts,tsx}
@nativcode/site-web#test:  ERROR  command (apps/site/web) pnpm run test exited (1)
 Tasks:    1 successful, 4 total
 ERROR  run failed: command  exited (1)
```

Esperado: ainda não há testes (o primeiro é a T013, Phase 2). O script `test` não foi
alterado (sem `--passWithNoTests`): a partir da T013 ele roda os testes de conteúdo. As
demais tarefas, sem o `test`:

```text
$ pnpm exec turbo run lint typecheck build --filter=@nativcode/site-web
@nativcode/site-web:typecheck: $ tsc --noEmit
@nativcode/site-web:lint: $ eslint .
@nativcode/site-web:build: ▲ Next.js 16.4.6 (Turbopack)
@nativcode/site-web:build: ✓ Compiled successfully in 3.7s
@nativcode/site-web:build:   Running TypeScript ...
@nativcode/site-web:build:   Finished TypeScript in 1922ms ...
@nativcode/site-web:build: ✓ Generating static pages using 4 workers (3/3) in 145ms
@nativcode/site-web:build: Route (app)
@nativcode/site-web:build: ┌ ○ /
@nativcode/site-web:build: └ ○ /_not-found
@nativcode/site-web:build: ○  (Static)  prerendered as static content
 Tasks:    3 successful, 3 total
EXIT=0

$ ls apps/site/web/out
404/  _next/  _not-found/  404.html  __next.__PAGE__.txt  __next._full.txt  __next._tree.txt  index.html  index.txt

$ node scripts/check-boundaries.mjs
check-boundaries: 4 pacote(s) verificado(s), nenhuma violação.
EXIT=0
```

O verificador de fronteiras reconheceu o novo pacote (4 pacotes: Precifica, site e as duas
configs) sem nenhuma mudança no script.

**Checkpoint da Phase 1**: pacote compila, lint e typecheck passam, `out/index.html`
existe.

## Phase 2 — Foundational

## Phase 3 — US1 Conhecer a NativCode

## Phase 4 — US2 Conhecer os produtos

## Phase 5 — US3 Acessar um produto

## Phase 6 — US4 Navegar pelo celular

## Phase 7 — US5 Tema claro ou escuro

## Phase 8 — US6 Entrar em contato

## Phase 9 — US7 Incluir novos produtos

## Final Phase — Busca, privacidade, documentação e encerramento
