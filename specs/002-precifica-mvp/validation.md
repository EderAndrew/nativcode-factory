# Validação — 002 Precifica MVP

Registro da saída real de cada verificação de `tasks.md`. Caminhos absolutos da máquina
local foram substituídos por caminhos relativos à raiz do repositório. Nenhum secret ou
dado pessoal é registrado.

- **Data de início**: 2026-12-03
- **Branch**: `002-precifica-mvp`
- **Commit base**: `79d6562` (plano); `64ceeb2` (tarefas) é o HEAD no início da implementação
- **Executor**: agente (Claude Code)

```text
$ nvm use
Now using node v24.23.0

$ node -v
v24.23.0

$ pnpm -v
11.25.0
```

O Node padrão da máquina é o v22.23.2; todos os comandos abaixo rodam depois de `nvm use`
(`.nvmrc` = `24`).

## Phase 1 — Setup

### T001 — Este arquivo

Criado em 2026-12-03 com o cabeçalho acima.

### T002 — Documentação empacotada lida

**Turborepo 2.11.13** (`node_modules/turbo/docs`): `README.md` (índice) e
`reference/package-configurations.mdx` (§ "How it works", "Inheritance behavior",
"Extending arrays with `$TURBO_EXTENDS$`", "Package Configurations can only override values
in the `tasks` key"). Confirmado: `extends: ["//"]` obrigatório como primeiro item; arrays
substituem por padrão; `$TURBO_EXTENDS$` deve ser o primeiro item de `outputs`; tarefa nova
só do pacote é permitida.

- **Divergência com research.md §14**: o exemplo de Next.js da documentação exclui também
  `!.next/dev/**` (saída do `next dev`). Acrescentado em `turbo.json` do pacote (T012).

**Next.js 16.4.6** (`apps/precifica/web/node_modules/next/dist/docs/01-app`):

| Página                                                               | Conclusão                                                                                                                                                                  |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `02-guides/static-exports.md`                                        | `output: 'export'` gera `out/`; otimização de imagem com o loader padrão não é suportada (por isso `images.unoptimized`)                                                   |
| `03-api-reference/05-config/01-next-config-js/useTypeScriptCli.md`   | Experimental, **ativo por padrão**; roda o `tsc` local; checa todo o projeto do `tsconfig` (inclui testes); "applies its recommended `tsconfig` settings" antes do checker |
| `03-api-reference/05-config/02-typescript.md` § "Using TypeScript 7" | Sem configuração extra; `ignoreBuildErrors` pula o checker (não usado)                                                                                                     |
| `03-api-reference/03-file-conventions/01-metadata/app-icons.md`      | `app/icon.svg` aceito; gera `sizes="any"` para SVG                                                                                                                         |
| `03-api-reference/04-functions/generate-metadata.md`                 | `metadata.viewport`, `themeColor` e `colorScheme` estão **deprecados**: usar o export `viewport` (T027). Meta personalizada (`text-scale`) via `metadata.other`            |

- **Divergência com research.md §2**: a documentação manda instalar `typescript` no projeto;
  aqui ele fica só na raiz (ADR 0003). O build encontrou o `tsc` da raiz pela resolução de
  módulos do Node ("Running TypeScript … Finished TypeScript", T014). Sem mudança.
- O Next.js **não** reescreveu o `tsconfig.json` (comparado antes e depois do build: idêntico).

### T003 e T004 — ADR 0006 e `allowBuilds` (**descartadas**)

A premissa de research.md §12 não se confirmou na instalação:

- `next@16.4.6` declara `sharp` `^0.35.5` (não 0.34.5); resolvido para **`sharp@0.35.6`**;
- a linha 0.35 **não tem** script `install`, `preinstall` nem `postinstall`:

```text
$ npm view sharp@0.35.5 scripts --json    → sem "install" (só lint, test, build, docs…)
$ npm view sharp@0.35.6 scripts --json    → sem "install"
$ node -e '…sharp/package.json'           (instalado)
sharp 0.35.6 install script: nenhum preinstall: nenhum postinstall: nenhum
```

- a instalação completa (T006) terminou com código 0 sob `strictDepBuilds: true`, sem
  `ERR_PNPM_IGNORED_BUILDS` e sem acrescentar placeholder em `pnpm-workspace.yaml`
  (`git diff --exit-code pnpm-workspace.yaml` → sem diferença).

Chave conferida (para quando houver necessidade): no pnpm 11 a chave é **`allowBuilds`**
(mapa pacote → `true`/`false`), em <https://pnpm.io/11.x/settings/build#allowbuilds>;
`onlyBuiltDependencies`, `neverBuiltDependencies` e `ignoredBuiltDependencies` foram
removidas no v11. Um pacote negado com `false` "is never built".

Conclusão: sem build script a negar, o ADR 0006 e a mudança em `pnpm-workspace.yaml` não
têm necessidade atual (CLAUDE.md, "Regras para agentes"). Nenhum arquivo da raiz além de
`pnpm-lock.yaml` e `.gitignore` mudou.

**Decisão do responsável (2026-12-03)**: descartar o ADR 0006. Atualizados no mesmo passo:
tasks.md (T003 e T004 descartadas; T061 sem a ressalva sobre build scripts; T066 só com o
ADR 0005; dependências da Phase 1), plan.md (Constitution Check, reavaliação, "Fora do
app", Segurança, "ADRs planejados" item 2, etapa 1 e Riscos) e research.md (§12 com a
revisão, tabela da §13 e §14). Nenhum ADR foi criado; o número 0006 fica livre. O ADR 0003
("sem `allowBuilds`") e `docs/security/README.md` continuam corretos sem mudança.

### T005 — `package.json` do app

`apps/precifica/web/package.json`: `@nativcode/precifica-web`, `private`, `type: module`,
`engines.node` `">=24 <25"` (igual à raiz), scripts `dev`, `build`, `lint` (`eslint .`),
`typecheck` (`tsc --noEmit`), `test` (`vitest run`), `test:e2e` (`playwright test`) e
`clean` (remove `.next`, `out`, `playwright-report`, `test-results`).

### T006 — Instalação das dependências

Reconferência da regra das 24 h em 2026-12-03T11:51Z (`npm view <pacote> time`, maior
versão estável publicada há mais de 24 h):

| Pacote           | Plano   | Instalada | Motivo                                                                      |
| ---------------- | ------- | --------- | --------------------------------------------------------------------------- |
| `next`           | 16.4.6  | 16.4.6    | 16.5.0 publicada em 2026-12-02T16:09Z: ainda < 24 h                         |
| `tailwind-merge` | 3.7.2   | **3.7.3** | publicada em 2026-12-01T22:37Z; já passou das 24 h (research.md §3 previa)  |
| `vite`           | 8.4.0   | **8.4.1** | publicada em 2026-12-02T03:26Z; já passou das 24 h (research.md §10 previa) |
| demais           | = plano | = plano   | sem versão mais nova elegível                                               |

```text
$ pnpm --filter @nativcode/precifica-web add next@16.4.6 react@19.3.1 react-dom@19.3.1 zod@4.6.7 class-variance-authority@0.7.1 clsx@2.1.1 tailwind-merge@3.7.3
✓ Lockfile passes supply-chain policies (165 entries in 1.2s)
Progress: resolved 219, reused 0, downloaded 0, added 0, done
.                                        |  +22 ++
Done in 10s using pnpm v11.25.0
EXIT=0

$ pnpm --filter @nativcode/precifica-web add -D tailwindcss@4.3.5 @tailwindcss/postcss@4.3.5 @types/react@19.3.3 @types/react-dom@19.3.0 @types/node@24.19.4 vitest@5.1.2 vite@8.4.1 @playwright/test@1.65.2 @axe-core/playwright@4.14.1 eslint-plugin-react-hooks@7.1.1 eslint@10.16.0 @nativcode/eslint-config@workspace:* @nativcode/typescript-config@workspace:*
✓ Lockfile passes supply-chain policies (verified 11s ago)
Progress: resolved 329, reused 0, downloaded 0, added 0, done
.                                        |  +78   -2 ++++++++-
Done in 10.8s using pnpm v11.25.0
EXIT=0

$ pnpm --filter @nativcode/precifica-web ls --depth 0
dependencies:
├── class-variance-authority@0.7.1
├── clsx@2.1.1
├── next@16.4.6
├── react@19.3.1
├── react-dom@19.3.1
├── tailwind-merge@3.7.3
├── zod@4.6.7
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

$ pnpm install --frozen-lockfile
Done in 614ms using pnpm v11.25.0
EXIT=0
```

Build scripts pedidos além do `sharp`: **nenhum** (ver T003/T004). `pnpm audit` fica para
T064.

### T007–T012 — Configurações do app

| Tarefa | Arquivo              | Conteúdo                                                                                                                                                                                                         |
| ------ | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T007   | `tsconfig.json`      | estende `base.json`; `lib` ES2022+DOM+DOM.Iterable; `module` ESNext; `moduleResolution` Bundler; `jsx` preserve; `noEmit`; plugin `next`; `include` `next-env.d.ts`, `src`, `e2e`, `*.ts`, `.next/types/**/*.ts` |
| T008   | `next.config.ts`     | `output: 'export'`, `images.unoptimized`, `reactStrictMode`; sem `ignoreBuildErrors`                                                                                                                             |
| T009   | `eslint.config.mjs`  | base da fundação + `reactHooks.configs.flat.recommended` + `ignores` pedidos                                                                                                                                     |
| T010   | `postcss.config.mjs` | `@tailwindcss/postcss`                                                                                                                                                                                           |
| T011   | `vitest.config.ts`   | ambiente `node`, `include: ['src/**/*.test.ts']`                                                                                                                                                                 |
| T012   | `turbo.json`         | `extends: ["//"]`; `build.outputs` `$TURBO_EXTENDS$`, `.next/**`, `!.next/cache/**`, `!.next/dev/**` (T002), `out/**`; `test:e2e` com `dependsOn: ["build"]`, `cache: false`                                     |

### T013 — `.gitignore`

Já cobria `.next/`, `out/` e `*.tsbuildinfo`. Acrescentados `playwright-report/`,
`test-results/` e `next-env.d.ts`.

### T014 — Página mínima e verificação

Antes da página: skill `modern-web-guidance` (`DISABLE_TELEMETRY=1`, versão
`2026_11_26-0b45137d`), guia `respect-os-text-scale`: fonte do sistema, sem `font-size` em
`:root`/`html`, `line-height` sem unidade. `viewport` e `<meta name="text-scale">` entram no
T027 (layout completo).

Arquivos: `src/app/layout.tsx` (`<html lang="pt-BR">`, título "Precifica"),
`src/app/page.tsx` (`<h1>Precifica</h1>`), `src/app/globals.css` (`@import "tailwindcss"`).

```text
$ NEXT_TELEMETRY_DISABLED=1 pnpm exec turbo run lint typecheck build --filter=@nativcode/precifica-web
@nativcode/precifica-web:lint: $ eslint .
@nativcode/precifica-web:typecheck: $ tsc --noEmit
@nativcode/precifica-web:build: ▲ Next.js 16.4.6 (Turbopack)
@nativcode/precifica-web:build: ✓ Compiled successfully in 3.3s
@nativcode/precifica-web:build:   Running TypeScript ...
@nativcode/precifica-web:build:   Finished TypeScript in 1810ms ...
@nativcode/precifica-web:build: ✓ Generating static pages using 4 workers (3/3) in 152ms
@nativcode/precifica-web:build: Route (app)
@nativcode/precifica-web:build: ┌ ○ /
@nativcode/precifica-web:build: └ ○ /_not-found
@nativcode/precifica-web:build: ○  (Static)  prerendered as static content
 Tasks:    3 successful, 3 total
EXIT=0
```

O checker por CLI do Next.js funcionou com o TypeScript 7.0.2 da raiz (risco do plan.md
não se materializou).

Typecheck num checkout limpo (sem `.next/`, `out/` e `next-env.d.ts`), para garantir que
`typecheck` não depende do build:

```text
$ rm -rf .next out next-env.d.ts && pnpm typecheck
$ tsc --noEmit
EXIT=0
$ pnpm build  → ○ (Static) prerendered as static content; out/index.html (4.9K)
$ pnpm exec turbo run lint typecheck build --filter=@nativcode/precifica-web --force
 Tasks:    3 successful, 3 total
Cached:    0 cached, 3 total
EXIT=0
```

`pnpm lint` da raiz (fronteiras + lint):

```text
$ pnpm lint
check-boundaries: 3 pacote(s) verificado(s), nenhuma violação.
   • Packages in scope: @nativcode/eslint-config, @nativcode/precifica-web, @nativcode/typescript-config
@nativcode/precifica-web:lint: $ eslint .
 Tasks:    1 successful, 1 total
EXIT=0
```

Observação de ambiente: o proxy `rtk` desta máquina reescreve `pnpm lint` e mostrou
`Command "eslint" not found` na raiz; a saída sem filtro (`rtk proxy pnpm lint`) é a acima,
com código 0. Não é um problema do repositório.

### Checkpoint A

`out/index.html` gerado; lint, typecheck e build com código 0; `pnpm lint` da raiz passa.
**Atingido.** Phase 1 completa (T003 e T004 descartadas por decisão do responsável).

## Phase 2 — Foundational

## Phase 3 — US1

## Phase 4 — US2

## Phase 5 — US3

## Phase 6 — US4

## Phase 7 — US6

## Phase 8 — US5

## Final Phase — Encerramento
