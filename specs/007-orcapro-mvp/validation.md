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
