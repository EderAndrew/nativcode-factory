# Validação — 008 PrintCost MVP

Registro da saída real de cada verificação de `tasks.md`. Caminhos absolutos da máquina
local foram substituídos por caminhos relativos à raiz do repositório. Nenhum segredo,
endereço do servidor, chave ou dado pessoal é registrado; os testes usam só dados
fictícios.

- **Data de início**: 2026-12-08
- **Branch**: `008-printcost-mvp`
- **Commit base**: `314be5e` (merge do PR #29 na `main`); `ff94864` (spec, plano e
  tarefas) é o HEAD no início da implementação.
- **Executor**: agente (Claude Code)
- **modern-web-guidance**: versão `2026_11_26-0b45137d` (research §24); reconsultado nas
  tarefas de tela, com a versão registrada se mudar.

```text
$ nvm use
$ node -v
v24.23.0
$ pnpm -v
11.25.0
$ node -p "require('./node_modules/turbo/package.json').version"
2.11.13
```

## Phase 1: Setup

### T001 — ADR 0011 aceito

`docs/adr/0011-printcost-architecture.md` escrito com as oito decisões de plan.md ("ADRs
planejados") e research §3, §11, §13, §17, §18, §19 e §22; linha acrescentada em
`docs/adr/README.md`. Aceito pelo responsável em 2026-12-08, na conversa de
implementação, antes de qualquer código ("Sim" às oito decisões apresentadas).

```text
$ sed -n 3,4p docs/adr/0011-printcost-architecture.md
- **Status**: Aceito (2026-12-08, aprovado pelo responsável pela NativCode antes da
  implementação da spec 008)
$ grep 0011 docs/adr/README.md
| [0011](0011-printcost-architecture.md)              | Arquitetura do PrintCost                 | Aceito   | 2026-12-08 |
```

### T002 — Este arquivo

Criado com o ambiente acima.

### T003 — App criado

`apps/printcost/web` espelhando a configuração de `apps/orcapro/web`, sem importar código
dele: `package.json` (`@nativcode/printcost-web`; scripts `dev`, `build` =
`next build && csp-estatica out --form-action none`, `lint`, `typecheck`, `test`,
`test:e2e`, `clean`; `engines` Node 24), `next.config.ts` (`output: "export"`,
`trailingSlash`, sem os aliases do jsPDF), `tsconfig.json`, `eslint.config.mjs`
(`no-console` e `no-restricted-syntax` para `dangerouslySetInnerHTML` como erro),
`postcss.config.mjs`, `vitest.config.ts`, `turbo.json` (o mesmo do OrçaPro:
`$TURBO_EXTENDS$` + `.next/**` e `out/**`; `test:e2e` depende de `build`) e `README.md`
inicial. O `.gitignore` da raiz já cobre `node_modules`, `.next/`, `out/`,
`playwright-report/`, `test-results/`, `.turbo` e `.env*`.

### T004 — Dependências

As mesmas versões exatas do OrçaPro, sem `jspdf` e `pdfjs-dist` (research §2):
dependências `class-variance-authority` 0.7.1, `clsx` 2.1.1, `next` 16.4.6, `react` e
`react-dom` 19.3.1, `tailwind-merge` 3.7.3; desenvolvimento `@axe-core/playwright`
4.14.1, `@playwright/test` 1.65.2, `@tailwindcss/postcss` e `tailwindcss` 4.3.5,
`@types/node` 24.19.4, `@types/react` 19.3.3, `@types/react-dom` 19.3.0, `eslint`
10.16.0, `eslint-plugin-react-hooks` 7.1.1, `vite` 8.4.1, `vitest` 5.1.2 e os três
pacotes `workspace:*`.

```text
$ pnpm install
$ git diff --stat pnpm-lock.yaml
 pnpm-lock.yaml | 64 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 1 file changed, 64 insertions(+)
$ git diff -U0 pnpm-lock.yaml | grep '^@@'
@@ -118,0 +119,64 @@ importers:
$ git diff -U0 pnpm-lock.yaml | grep '^-' | grep -v '^---' | wc -l
       0
$ pnpm audit --prod --audit-level high
No known vulnerabilities found
```

Um único trecho novo, dentro de `importers:` (o importer `apps/printcost/web`), sem
nenhuma linha removida: nenhum pacote novo nem versão nova no lockfile.

### T005 — Playwright e servidor estático

`playwright.config.ts`: projetos `celular` (320 × 640, toque), `celular-390`
(390 × 844, toque) e `computador` (1440 × 900), porta 4177, servidor
`e2e/serve-static.mjs`. O servidor é a cópia do OrçaPro com a porta trocada e
`/uso/calculo` respondendo 204 com `Cache-Control: no-store`, como o `location` do Nginx
(contracts/publicacao.md); só `GET`/`HEAD` (outros métodos: 405).

### T006 — Fonte

```text
$ shasum -a 256 apps/orcapro/web/src/app/fonts/*
3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62  apps/orcapro/web/src/app/fonts/InterVariable.woff2
3b0a5fca3d17942cde889069889dedbbbd075e9b599968c82a95f4d944e9b345  apps/orcapro/web/src/app/fonts/OFL.txt
$ shasum -a 256 apps/printcost/web/src/app/fonts/*
3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62  apps/printcost/web/src/app/fonts/InterVariable.woff2
3b0a5fca3d17942cde889069889dedbbbd075e9b599968c82a95f4d944e9b345  apps/printcost/web/src/app/fonts/OFL.txt
```

Iguais aos de origem.

### T007 — Página mínima e primeira verificação

`src/app/layout.tsx` (`lang="pt-BR"`, Inter por `next/font/local`, título de research
§20), `src/app/page.tsx` (`<h1>` "Quanto custa sua impressão 3D?"), `src/app/globals.css`
mínimo (tokens na T023), `e2e/helpers.ts` (axe com `wcag2a`, `wcag2aa`, `wcag21a`,
`wcag21aa`, `wcag22aa`, configuração única) e `e2e/inicial.spec.ts` (título, `<h1>`,
`lang`, axe; `/uso/calculo` → 204 no servidor dos testes).

```text
$ pnpm exec turbo run lint typecheck build --filter=@nativcode/printcost-web
@nativcode/printcost-web:typecheck: $ tsc --noEmit
@nativcode/printcost-web:lint: $ eslint .
@nativcode/printcost-web:build: $ next build && csp-estatica out --form-action none
@nativcode/printcost-web:build: ▲ Next.js 16.4.6 (Turbopack)
@nativcode/printcost-web:build: ✓ Compiled successfully in 3.8s
@nativcode/printcost-web:build: ✓ Generating static pages using 4 workers (3/3) in 144ms
@nativcode/printcost-web:build: Route (app)
@nativcode/printcost-web:build: ┌ ○ /
@nativcode/printcost-web:build: └ ○ /_not-found
@nativcode/printcost-web:build: csp-estatica: 4 páginas, 4 hashes
 Tasks:    3 successful, 3 total

$ pnpm --filter @nativcode/printcost-web exec playwright test
Running 6 tests using 3 workers
  ✓  1 [celular] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade (610ms)
  ✓  3 [celular-390] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade (595ms)
  ✓  2 [computador] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade (616ms)
  ✓  4 [celular] › e2e/inicial.spec.ts:23:1 › o sinal de cálculo responde 204 no servidor dos testes (7ms)
  ✓  6 [computador] › e2e/inicial.spec.ts:23:1 › o sinal de cálculo responde 204 no servidor dos testes (6ms)
  ✓  5 [celular-390] › e2e/inicial.spec.ts:23:1 › o sinal de cálculo responde 204 no servidor dos testes (7ms)
  6 passed (1.5s)

$ pnpm lint
check-boundaries: 9 pacote(s) verificado(s), nenhuma violação.
 Tasks:    7 successful, 7 total
```

**`test` (Vitest)**: ainda não há arquivo de teste; o Vitest sai com código 1 ("No test
files found, exiting with code 1"). Não foi acrescentado `passWithNoTests`, para que uma
suíte vazia nunca passe em silêncio; os testes de domínio da Phase 2 (T008–T014) são os
primeiros, e a branch não vai para a `main` antes deles. Por isso `pnpm test` da raiz
fica vermelho até a T008.
