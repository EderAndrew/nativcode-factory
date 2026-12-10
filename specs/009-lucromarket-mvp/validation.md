# Validação — 009 LucroMarket MVP

Registro da saída real de cada verificação de `tasks.md`. Caminhos absolutos da máquina
local foram substituídos por caminhos relativos à raiz do repositório. Nenhum segredo,
endereço do servidor, chave ou dado pessoal é registrado; os testes usam só dados
fictícios.

- **Data de início**: 2026-12-10
- **Branch**: `009-lucromarket-mvp`
- **Commit base**: `918e148` (merge do PR #36 na `main`); `755a436` (spec, plano, tarefas
  e hipótese de monetização confirmada) é o HEAD no início da implementação.
- **Executor**: agente (Claude Code)
- **modern-web-guidance**: guias na versão `2026_11_26-0b45137d` (research §24), CLI
  `1.0.4`; reconsultada nas tarefas de tela, com a versão registrada se mudar.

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

### T001 — ADR 0013 aceito

`docs/adr/0013-lucromarket-architecture.md` escrito com as nove decisões de plan.md ("ADRs
planejados") e a linha no índice `docs/adr/README.md`. O responsável aceitou o ADR em
2026-12-10, durante o plano ("ADR 0013 aceito, pode seguir com /speckit-tasks"); o estado
passou a "Aceito (2026-12-10, …)" no ADR, no índice e no plano. Publicado no commit
`4f51d39`.

### T002 — Este arquivo

Criado no formato de `specs/008-printcost-mvp/validation.md`.

### T003 — App criado

`apps/lucromarket/web` espelha a configuração de `apps/printcost/web`, sem importar código
dele. `tsconfig.json`, `postcss.config.mjs`, `vitest.config.ts` e `turbo.json` são
cópias idênticas. `package.json` (`@nativcode/lucromarket-web`; o `build` é
`next build && csp-estatica out --form-action none`), `next.config.ts` (`output: "export"`,
`trailingSlash: true`), `eslint.config.mjs` (`no-console` e `no-restricted-syntax` para
`dangerouslySetInnerHTML` como erro) e o `README.md` inicial foram escritos com o nome do
produto. O README é completado na T069.

### T004 — Dependências

As mesmas versões exatas do PrintCost: `next` 16.4.6, `react`/`react-dom` 19.3.1,
`tailwindcss` 4.3.5, `vitest` 5.1.2, `@playwright/test` 1.65.2, `@axe-core/playwright`
4.14.1 etc.

```text
$ pnpm install
Already up to date
Done in 5.7s using pnpm v11.25.0

$ git diff --stat pnpm-lock.yaml
 pnpm-lock.yaml | 66 +++++++++++++++++++++++++++++++++++++++++++++++++++++++++-
 1 file changed, 65 insertions(+), 1 deletion(-)

hunks: importers (+64: apps/lucromarket/web), importers (1 linha: next do
apps/orcapro/web)

$ diff <(git show HEAD:pnpm-lock.yaml | awk '/^packages:/,/^snapshots:/') \
       <(awk '/^packages:/,/^snapshots:/' pnpm-lock.yaml) && echo "packages: section unchanged"
packages: section unchanged
$ diff <(git show HEAD:pnpm-lock.yaml | awk '/^snapshots:/,0') \
       <(awk '/^snapshots:/,0' pnpm-lock.yaml) && echo "snapshots: section unchanged"
snapshots: section unchanged
```

Nenhum pacote novo e nenhuma variante nova de snapshot. A linha a mais é a divergência
já registrada na spec 007 (T004 do OrçaPro). O peer **opcional** `@babel/core` do `next`
tem duas variantes no lockfile, 7.29.16 e 8.0.1. O pnpm deu a 7.29.16 ao primeiro
importer em ordem alfabética (agora `apps/lucromarket/web`), e o `apps/orcapro/web`
passou para a 8.0.1, a mesma de precifica, printcost, reciboja e site:

```text
antes:  apps/orcapro/web    next 16.4.6(@babel/core@7.29.16)…
depois: apps/lucromarket/web next 16.4.6(@babel/core@7.29.16)…
        apps/orcapro/web    next 16.4.6(@babel/core@8.0.1)…
```

O Next compila com SWC e não usa esse peer, então nada muda no que o OrçaPro instala ou
gera. Divergência registrada em relação ao "só o importer novo mudou" da tarefa. A
verificação de todos os apps na T071 confere que nada regrediu.

```text
$ pnpm install --frozen-lockfile
Already up to date
Done in 438ms using pnpm v11.25.0

$ pnpm audit --prod --audit-level high
No known vulnerabilities found
(exit 0)
```

### T005 — Playwright

`playwright.config.ts` e `e2e/serve-static.mjs` são cópias dos arquivos do PrintCost com a
porta trocada para 4178. O comentário do desempenho cita SC-012, a meta desta spec.
Projetos: `celular` 320 × 640, `celular-390` 390 × 844, `computador` 1440 × 900.
`/uso/calculo` responde 204.

### T006 — Fonte

```text
$ shasum -a 256 apps/printcost/web/src/app/fonts/* apps/lucromarket/web/src/app/fonts/*
3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62  apps/printcost/web/src/app/fonts/InterVariable.woff2
3b0a5fca3d17942cde889069889dedbbbd075e9b599968c82a95f4d944e9b345  apps/printcost/web/src/app/fonts/OFL.txt
3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62  apps/lucromarket/web/src/app/fonts/InterVariable.woff2
3b0a5fca3d17942cde889069889dedbbbd075e9b599968c82a95f4d944e9b345  apps/lucromarket/web/src/app/fonts/OFL.txt
```

### T007 — Página mínima

Arquivos da página mínima:

- `src/app/layout.tsx`: `lang="pt-BR"`, Inter via `next/font/local` e o título de
  research §21.
- `src/app/page.tsx`: o `<h1>` "Descubra quanto realmente sobra de cada venda.".
- `src/app/globals.css`: só o Tailwind e a fonte; os tokens entram na T023.
- `e2e/helpers.ts`: configuração única do axe (`wcag2a`, `wcag2aa`, `wcag21a`,
  `wcag21aa`, `wcag22aa`).
- `e2e/inicial.spec.ts`: o teste da página inicial.

```text
$ pnpm exec turbo run lint typecheck build --filter=@nativcode/lucromarket-web
@nativcode/lucromarket-web:lint: $ eslint .
@nativcode/lucromarket-web:typecheck: $ tsc --noEmit
@nativcode/lucromarket-web:build: $ next build && csp-estatica out --form-action none
@nativcode/lucromarket-web:build: Route (app)
@nativcode/lucromarket-web:build: ┌ ○ /
@nativcode/lucromarket-web:build: └ ○ /_not-found
@nativcode/lucromarket-web:build: csp-estatica: 4 páginas, 4 hashes
 Tasks:    3 successful, 3 total

$ pnpm exec turbo run test:e2e --filter=@nativcode/lucromarket-web
  ✓  1 [celular] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade (525ms)
  ✓  3 [celular-390] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade (550ms)
  ✓  2 [computador] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade (546ms)
  ✓  4 [celular] › e2e/inicial.spec.ts:23:1 › o sinal de cálculo responde 204 no servidor dos testes (7ms)
  ✓  6 [computador] › e2e/inicial.spec.ts:23:1 › o sinal de cálculo responde 204 no servidor dos testes (6ms)
  ✓  5 [celular-390] › e2e/inicial.spec.ts:23:1 › o sinal de cálculo responde 204 no servidor dos testes (7ms)
  6 passed (1.4s)

$ node scripts/check-boundaries.mjs
check-boundaries: 10 pacote(s) verificado(s), nenhuma violação.
```

**`test` (Vitest)**: ainda não há arquivo de teste, e o Vitest sai com código 1 ("No test
files found, exiting with code 1"). Como no PrintCost, não foi acrescentado
`passWithNoTests`: uma pasta sem testes deve falhar. Os testes do domínio entram na
Phase 2 (T008–T014), e a partir dela o `test` passa a ser exigido verde.
