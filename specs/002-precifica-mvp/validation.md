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

Data: 2026-12-03. Node v24.23.0, pnpm 11.25.0.

### T015–T017 — Testes do domínio (escritos antes da implementação)

| Arquivo                      | Testes | Cobre                                                                                                                                                                                                                                                             |
| ---------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/domain/parse.test.ts`   | 111    | E1–E10; todas as situações de `FieldParse` nos dois tipos de campo; ordem de verificação (5 pares); `1,`, `,5`, `.`, `1.`, `.5`; espaços nas pontas; 20 × 21 caracteres; limites R$ 1.000.000,00 × 1.000.000,01 e 99,99% × 100%                                   |
| `src/domain/pricing.test.ts` | 37     | Cenários 1–12 com valores exatos; prioridade dos 6 estados; limites (99,99%, M + T = 100,00%, preço de R$ 100.000.000,00 e um centavo acima); meio exato para cima nas taxas e na margem efetiva; preço sem teto indevido; invariantes em mais de 300 combinações |
| `src/domain/format.test.ts`  | 18     | `formatMoney` (0, 1, 10, 100, 99.999, 100.000, 123.456, 100.000.000 e 10.000.000.000 centavos; espaço U+0020 depois de `R$`); `formatPercent` (0, 1, 499, 2000, 3002, 9999, 10000, 19998)                                                                         |

Os casos de meio exato foram achados por busca exaustiva em entradas reais (script fora do
repositório): taxas com C = R$ 0,01 e T = 25% (P = 0,02; taxas 0,005 → 0,01) e margem
efetiva com C = R$ 0,22, M = 20% e T = 10% (7 × 10000 / 32 = 2187,5 → 21,88%).

Limite de preço: pela interface, um preço de exatamente R$ 100.000.000,01 não é alcançável
(com C ≤ R$ 4.000.000,00 o divisor fica ≤ 400 e o preço anda em saltos maiores que 1
centavo). O teste do "um centavo acima" usa `calculatePrice` direto (C = 10.000.000.001
centavos, M = T = 0) e, por `evaluate`, o menor caso real acima do limite (4 custos de
R$ 1.000.000,00 com margem 96,01%); o caso exato de R$ 100.000.000,00 é testado pelos dois
caminhos.

### T018 — Testes falhando antes da implementação

`pnpm --filter @nativcode/precifica-web test`, código 1:

```text
 FAIL  src/domain/pricing.test.ts [ src/domain/pricing.test.ts ]
Error: Cannot find module './pricing' imported from …/src/domain/pricing.test.ts
 Test Files  3 failed (3)
      Tests  no tests
[ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL] @nativcode/precifica-web@0.0.0 test: `vitest run`
```

Os três arquivos falham por falta dos módulos `parse`, `pricing` e `format`.

### T019–T022 — Implementação do domínio

- `types.ts`: `RawInputs`, `FieldParse` (`{ situacao, valor }` ou `{ situacao, mensagem }`),
  `PricingInput` e `PricingResult` (união discriminada por `estado`; `percentuais-invalidos`
  traz a `soma` para a mensagem da RN-004).
- `format.ts`: sem `Intl` e sem ponto flutuante; milhares com `.` e 2 casas com `,`.
- `parse.ts` + `messages.ts`: **`zod/mini` cobriu as mensagens**, sem precisar do `zod`
  clássico. Cada verificação da RN-015 é um `z.refine` com `abort: true` (para na primeira
  falha) e `params.situacao`; o texto válido passa por `z.transform` para centésimos
  (`bigint`). Textos exatos de contracts/ui.md.
- `pricing.ts`: fórmulas de research.md §5 com `bigint` (teto no preço, meio para cima nas
  taxas e na margem efetiva); `evaluate` aplica a prioridade de estados de data-model.md.

### T023 — Testes passando

`pnpm --filter @nativcode/precifica-web test`, código 0, na primeira execução após a
implementação:

```text
 Test Files  3 passed (3)
      Tests  166 passed (166)
```

### T024–T031 — Base da página

modern-web-guidance consultado antes da interface (skill `2026_11_26-0b45137d`): buscas
"validate input after interaction", "accessible error announcement", "numeric text input
mobile keyboard", "visible keyboard focus indicator", "respect os text scale"; guias lidos:
`validate-input-after-interaction`, `accessible-error-announcement`,
`respect-os-text-scale`, `forms`, `accessibility`. Aplicado:

- `aria-invalid="false"` até o erro aparecer (não sem o atributo); a mensagem entra no
  `aria-describedby` só enquanto visível, depois da dica; dica acima do campo;
- um único `aria-live="polite"` para erros de campo, 500 ms depois do `blur`, uma vez por
  erro, limpo quando o campo é corrigido;
- erro com ícone de texto alternativo "Erro" (`role="img"`), borda de 2 px e texto;
- `font-size: max(1rem, 1em)`, altura mínima de 48 px (`min-h-12`), foco com `outline` de
  3 px e `outline-offset`, fonte do sistema, sem `font-size` na raiz;
- `.visually-hidden` com a receita do guia (`clip-path: inset(50%)`), como `@utility`.

Arquivos: `src/lib/utils.ts` (`cn`), `src/components/ui/{button,input,label}.tsx`,
`src/app/globals.css` (`@theme` com os 8 tokens de plan.md), `src/app/icon.svg` (etiqueta de
preço nas cores da marca), `src/app/layout.tsx`,
`src/components/calculator/{use-calculator.ts,money-field.tsx,field-error-announcer.tsx,calculator.tsx}`
e `src/app/page.tsx` (cabeçalho com nome e slogan, a calculadora e o rodapé).

Decisões e observações:

- **Imports relativos** em vez de criar o alias `@/` no `tsconfig.json` (não havia alias e
  ele não é necessário).
- **Unidade "R$" antes do campo e "%" depois**: contracts/ui.md fala em "sufixo visual";
  "R$" depois do número não é a forma usada no Brasil. Continua só visual (`aria-hidden`),
  fora do texto digitado.
- **Viewport**: o Next.js 16.4.6 gera `width=device-width, initial-scale=1` mesmo
  declarando só `width` (ele completa com o padrão). `initial-scale=1` não limita o zoom; o
  teste de fumaça verifica que não há `maximum-scale` nem `user-scalable`.
- O `<head>` gerado tem o título, a descrição, `<meta name="text-scale" content="scale">`
  (via `metadata.other`) e o favicon SVG, sem recurso de outra origem.
- `calculator.tsx` tem só o `<form>` com o título "Dados do produto" (`noValidate`,
  `onSubmit` impedido); os grupos de campos, o resultado, as ações e a ligação do reducer e
  do anunciador entram nas Fases 3 a 8 (T035, T036, T038–T040, T056–T057). O rodapé tem o
  produto e "Uma ferramenta NativCode"; a metodologia e o aviso entram no T047.
- `use-calculator.ts`: o resultado é derivado com `evaluate` a cada render; o reducer só
  chama `evaluate` em `digitar` para esconder o texto de cópia manual quando o resultado
  deixa de ser `ok` (data-model.md).

### T032 — Playwright

- `playwright.config.ts`: Chromium, projetos `celular` (320×640, toque) e `computador`
  (1280×800); `webServer` com `e2e/serve-static.mjs`, servidor `node:http` local que serve
  `out/` em `127.0.0.1`, só GET/HEAD, sem sair da pasta. Sem nova dependência: o Playwright
  não expõe servidor estático público.
- `e2e/helpers.ts`: `preencher`, `campo`, `resultado`/`lerResultado` e
  `verificarAcessibilidade` (axe com `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`,
  `wcag22aa`).
- `pnpm exec playwright install chromium`: código 0; instalado em
  `~/Library/Caches/ms-playwright/chromium-1255` e `chromium_headless_shell-1255`
  (Playwright 1.65.2).
- O primeiro lint do script `.mjs` falhou (`URL`, `process` e `console` sem declaração na
  config base; `PORT` sem declaração no Turborepo; uma atribuição inútil). Corrigido no
  script: `URL` e `process` importados de `node:url` e `node:process`, saída por
  `process.stdout`, porta por argumento. Nenhuma config foi alterada.

### T033 — E2E de fumaça

`e2e/smoke.spec.ts`: idioma, título, descrição, `text-scale`, viewport sem bloqueio de zoom,
favicon SVG; cabeçalho, `<h1>`, formulário nomeado e rodapé; nenhuma requisição de outra
origem; axe sem violações no estado inicial.

```text
Running 8 tests using 2 workers
  ✓  1 [celular] › e2e/smoke.spec.ts › documento: idioma, título, descrição e escala de texto
  ✓  2 [computador] › e2e/smoke.spec.ts › documento: idioma, título, descrição e escala de texto
  ✓  3 [celular] › e2e/smoke.spec.ts › estrutura: cabeçalho, formulário e rodapé
  ✓  4 [computador] › e2e/smoke.spec.ts › estrutura: cabeçalho, formulário e rodapé
  ✓  5 [computador] › e2e/smoke.spec.ts › nenhum recurso de outra origem
  ✓  6 [celular] › e2e/smoke.spec.ts › nenhum recurso de outra origem
  ✓  7 [celular] › e2e/smoke.spec.ts › axe sem violações no estado inicial
  ✓  8 [computador] › e2e/smoke.spec.ts › axe sem violações no estado inicial
  8 passed (2.2s)
```

### Verificação da fase

`pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/precifica-web --force`,
código 0:

```text
@nativcode/precifica-web:test:  Test Files  3 passed (3)
@nativcode/precifica-web:test:       Tests  166 passed (166)
@nativcode/precifica-web:build: ┌ ○ /
@nativcode/precifica-web:build: ├ ○ /_not-found
@nativcode/precifica-web:build: └ ○ /icon.svg
@nativcode/precifica-web:test:e2e:   8 passed (2.0s)
 Tasks:    5 successful, 5 total
```

Na raiz: `pnpm lint` código 0 (`check-boundaries: 3 pacote(s) verificado(s), nenhuma
violação.`); `pnpm format:check` código 0 depois de `prettier --write` nos arquivos novos
do app (10 arquivos tinham só diferenças de quebra de linha).

### Checkpoint B

100% dos testes do domínio passando (166); página com identidade, cabeçalho e rodapé; E2E de
fumaça passando nos dois projetos. **Atingido.** Phase 2 completa.

## Phase 3 — US1

Data: 2026-12-03.

### Acréscimo ao domínio: `sumCosts`

O custo total aparece abaixo dos custos mesmo sem margem (US1), então não pode vir só do
estado `ok`. `sumCosts(fields)` em `src/domain/pricing.ts` soma os 4 custos (vazio vale 0)
ou devolve `null` se algum custo for inválido; `evaluate` passou a usá-la. 3 testes novos
em `pricing.test.ts`, escritos antes e vistos falhando (`TypeError: sumCosts is not a
function`); depois, `Tests 169 passed (169)`.

### T034 — `e2e/us1-custos.spec.ts`

8 testes: legenda, rótulos, atributos dos campos e dica de "Outros custos" (descrição
acessível); custo total dos 4 campos (US1, cenário 1); vazios e zerados (cenário 2); E1,
E2 e E3; E4 e E6 com as mensagens após o `blur` e o texto mantido; Cenário 6 (sem mensagem
nem `aria-invalid` enquanto digita; no `blur`, mensagem com ícone "Erro",
`aria-invalid="true"`, `aria-describedby` só com o erro, anúncio único
"<rótulo>: <mensagem>" no `aria-live`, axe sem violações no estado de erro; ao corrigir,
tudo volta e o anúncio é limpo); mensagem após 1 s sem digitação; ordem dica → erro no
`aria-describedby`.

Antes da implementação (build atual, projeto `computador`): `8 failed`.

### T035 — `costs-fieldset.tsx`

`<fieldset>` com a legenda "Custos de uma unidade", os 4 campos de contracts/ui.md (ids,
rótulos, dica de "Outros custos") e "Custo total: R$ …" exibido só quando `sumCosts` não é
`null`. Com todos os custos vazios aparece "Custo total: R$ 0,00": é o custo, não uma
recomendação de preço.

### T036 — Ligação e anúncio de erro

`calculator.tsx` usa `useCalculator` e `useFieldErrorAnnouncer`: no `blur`, despacha
`sair-do-campo` e, se o campo tem erro, anuncia "<rótulo>: <mensagem>" (uma vez por erro);
ao digitar um valor válido ou vazio, esquece o anúncio daquele campo.

`pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/precifica-web --force`,
código 0:

```text
@nativcode/precifica-web:test:       Tests  169 passed (169)
@nativcode/precifica-web:test:e2e:   24 passed (4.2s)
 Tasks:    5 successful, 5 total
```

Os 24 E2E são os 8 de fumaça e os 8 da US1, cada um nos projetos `celular` e
`computador`:

```text
[celular|computador] E1, E2 e E3: ponto ou vírgula decimal
[celular|computador] E4 e E6: mensagens de formato após sair do campo
[celular|computador] custo total com os 4 campos, sem botão (US1, cenário 1)
[celular|computador] custos de uma unidade: legenda, rótulos e dica de outros custos
[celular|computador] mensagem aparece após 1 s sem digitação, sem sair do campo
[celular|computador] mensagem só depois do blur, ligada ao campo, e some ao corrigir (Cenário 6)
[celular|computador] na dica de outros custos, o erro vem depois da dica
[celular|computador] vazios e zerados valem zero (US1, cenário 2)
```

Na raiz: `pnpm lint` código 0 (`check-boundaries: 3 pacote(s) verificado(s), nenhuma
violação.`); `pnpm format:check` código 0.

Fora desta fase: "nenhum preço sugerido" do Cenário 6 depende da área de resultado (T039,
US2); o botão "Limpar campos" (com o foco no primeiro campo) entra na US5 (Phase 8); nenhuma tarefa o cita por nome hoje, só o Checkpoint US5.

### Checkpoint US1

Custos e custo total funcionando e testados. **Atingido.**

## Phase 4 — US2

Data: 2026-12-03.

### T037 — `e2e/us2-margem.spec.ts`

10 testes: legenda "Margem e taxas sobre a venda", rótulo, `required` e a dica de margem ×
acréscimo como descrição acessível; estado inicial (Cenário 7); Cenários 1, 3/10 (nota "Você
optou por não incluir margem de lucro."), 8 e 9; E9 com ponto e com vírgula (custo
R$ 100,00 e margem 4,99% → R$ 105,26); margem `100` e `-5` recusadas, com a mensagem do
campo e sem `R$` no resultado; Cenário 6 completo (o preço válido anterior some quando o
custo fica negativo); axe sem violações no estado `ok`.

O Cenário 9 da spec tem taxas de 10%, mas o campo de taxas entra na Phase 5: aqui ele roda
com taxas vazias (mesmo estado, `aguardando-margem`); o caso com 10% fica para a US3.

Antes da implementação (build atual, projeto `computador`): `10 failed`.

### T038 — `rates-fieldset.tsx`

`<fieldset>` com a legenda "Margem e taxas sobre a venda" e o campo `margem` (rótulo e dica
de contracts/ui.md, unidade "%", `required`, `enterkeyhint="next"`; as taxas entram no
T042).

### T039 — `result-panel.tsx`

`<section aria-labelledby>` com o título "Resultado". No estado `ok`, "Preço sugerido" e o
valor em destaque (`clamp(2rem, 1.5rem + 2vw, 3rem)`, `tabular-nums`) e, com margem 0%
informada, a nota. Nos outros estados, só a mensagem de contracts/ui.md, sem valor
monetário. O `switch` já cobre os 6 estados, inclusive `percentuais-invalidos` (com a soma
formatada) e `acima-do-limite`, porque `PricingResult` é uma união e o TypeScript exige
todos os casos; o T042 confere a mensagem de `percentuais-invalidos` com o E2E da US3.

### T040 — Ligação

`calculator.tsx` passou a renderizar o `<form>` (custos, margem e o anunciador) e, fora dele,
a área de resultado.

`pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/precifica-web --force`,
código 0:

```text
@nativcode/precifica-web:test:       Tests  169 passed (169)
@nativcode/precifica-web:test:e2e:   44 passed (5.0s)
 Tasks:    5 successful, 5 total
```

Os 44 E2E são 4 de fumaça, 8 da US1 e 10 da US2, cada um em `celular` e `computador`.
Testes da US2 (2 execuções cada):

```text
Cenário 1: custo R$ 100,00 e margem 20% → R$ 125,00
Cenário 6: custo negativo não mostra preço, nem o último válido
Cenário 8: arredonda para cima ao centavo (R$ 14,29)
Cenário 9: margem vazia orienta e não recomenda preço
Cenários 3 e 10: margem 0% informada calcula e mostra a nota
E9: margem com ponto ou vírgula
margem -5 é recusada e não há preço
margem 100 é recusada e não há preço
margem: legenda, rótulo, obrigatoriedade e explicação de margem × acréscimo
resultado: estado inicial orienta a informar um custo (Cenário 7)
```

Na raiz: `pnpm lint` código 0 (`check-boundaries: 3 pacote(s) verificado(s), nenhuma
violação.`); `pnpm format:check` código 0.

Correção de registro: a seção da Phase 3 diz "8 de fumaça"; o arquivo `smoke.spec.ts` tem 4
testes, executados nos 2 projetos (8 execuções). Os 24 E2E da Phase 3 eram 4 + 8 testes ×
2 projetos.

### Checkpoint US2

Preço sugerido com custo e margem; orientações de margem vazia e de 0%. **Atingido.**

## Phase 5 — US3

Data: 2026-12-03.

### T041 — `e2e/us3-taxas.spec.ts`

8 testes: rótulo e dica das taxas (descrição acessível), `enterkeyhint="done"` no último
campo e `next` na margem, taxas não obrigatórias; Cenário 2 (R$ 166,67, com axe); Cenário 4
(R$ 125,00); Cenário 5 (mensagem "… Hoje ela é de 100,00%.", sem preço e sem campo marcado
como inválido, com axe); Cenário 9 com taxas de 10% (o caso que ficou pendente na Phase 4);
Cenário 12 e US3 cenário 3 (taxas vazias e 0%); E10 (`99,995` recusado com a mensagem de
casas); soma de 99,99% válida (margem 50% + taxas 49,99% sobre R$ 100,00 → R$ 1.000.000,00).

Antes da implementação (build atual, projeto `computador`): `8 failed`.

Divergência de texto registrada: o cenário 2 da US3 pede que a explicação das taxas oriente
que cobranças de valor fixo por unidade vão em "outros custos". A dica de taxas em
contracts/ui.md ("Some os percentuais cobrados sobre o preço: cartão, comissões, tributos.")
não diz isso; a orientação está na dica de "Outros custos" ("… e cobranças de valor fixo
por venda."). Usei os textos exatos do contrato. Se a revisão de design quiser a orientação
também junto às taxas, o contrato deve mudar primeiro.

### T042 — Campo de taxas e mensagem da soma

`rates-fieldset.tsx` passou a listar os dois percentuais (margem obrigatória com
`enterkeyhint="next"`; taxas opcionais com `enterkeyhint="done"`). A mensagem de
`percentuais-invalidos` com a soma atual já estava em `result-panel.tsx` desde o T039 (o
`switch` cobre todos os estados); aqui ela foi conferida pelo E2E.

### T043 — Execução

`pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/precifica-web --force`,
código 0:

```text
@nativcode/precifica-web:test:       Tests  169 passed (169)
@nativcode/precifica-web:test:e2e:   60 passed (6.1s)
 Tasks:    5 successful, 5 total
```

Os 60 E2E são 4 de fumaça, 8 da US1, 10 da US2 e 8 da US3, cada um em `celular` e
`computador`. Testes da US3 (2 execuções cada):

```text
Cenário 12 e US3 cenário 3: taxas vazias ou 0% valem 0%
Cenário 2: custo R$ 100,00, margem 30% e taxas 10% → R$ 166,67
Cenário 4: margem 0% e taxas 20% → R$ 125,00
Cenário 5: margem 80% e taxas 20% explicam a soma e não sugerem preço
Cenário 9 com taxas de 10%: margem vazia orienta
E10: taxas 99,995 são recusadas
soma de 99,99% é válida
taxas: rótulo, dica e último campo do formulário
```

Na raiz: `pnpm lint` código 0 (`check-boundaries: 3 pacote(s) verificado(s), nenhuma
violação.`); `pnpm format:check` código 0.

### Checkpoint US3

Cálculo completo com taxas e validação da soma. **Atingido.**

## Phase 6 — US4

Data: 2026-12-03.

### T044 — `e2e/us4-resultado.spec.ts`

12 testes:

- composição exata nos Cenários 1, 2, 4 e 8 (preço, custo total, taxas estimadas, lucro
  estimado e margem efetiva), soma custo + taxas + lucro = preço ao centavo e o aviso de
  estimativa;
- rótulos da composição (`<dt>`) e atualização sem botão ao mudar um custo, com axe no
  estado `ok`;
- fora do `ok`: sem composição, sem `R$` e sem aviso (US4, cenário 5);
- `acima-do-limite` (4 custos de R$ 1.000.000,00 e margem 96,01%) com a mensagem do FR-022;
- axe com erro de campo visível;
- "Como calculamos" alcançado com `Tab` a partir do último campo e aberto com `Enter`, com
  a fórmula, margem × acréscimo e arredondamento para cima;
- rodapé com o resumo da metodologia, o aviso de estimativa e "Uma ferramenta NativCode";
- anúncio do `role="status"`: nada antes de 1.000 ms sem mudança, a espera reinicia a cada
  mudança, e um texto igual ao último anunciado não gera mutação no elemento (contada com
  `MutationObserver`); a mudança para outro estado anuncia a orientação.

Os testes de anúncio usam o relógio controlado do Playwright (`page.clock`). Duas correções
no próprio teste até ficar estável: esperar a tela refletir cada mudança antes de avançar o
relógio, e pausar o relógio depois de abrir a página (`clock.install()` deixa o tempo falso
correr em tempo real, e as esperas do `expect` disparavam o timer). Depois disso, 3 rodadas
seguidas com `24 passed`.

Antes da implementação (build atual, projeto `computador`): `9 failed`, `3 passed`. Os 3
que já passavam cobrem comportamento anterior (estado sem preço, limite, axe com erro) e
ficam como proteção.

### T045 — Composição em `result-panel.tsx`

No estado `ok`, um `<dl>` com "Preço sugerido" em destaque e as linhas "Custo total",
"Taxas estimadas", "Lucro estimado" e "Margem efetiva" (`tabular-nums`), a nota de margem 0%
quando houver e o aviso "Estimativa baseada nos valores informados. Não é lucro líquido
contábil."

### T046 — `result-announcer.tsx`

`role="status"` visualmente oculto (`#anuncio-resultado`): agenda o texto 1.000 ms depois
da última mudança e só o publica se for diferente do último anunciado; o texto da abertura
da página não é anunciado. Texto: "Preço sugerido: R$ …" no `ok`, ou a mensagem do estado.

### T047 — `methodology.tsx` e rodapé

`<details>` "Como calculamos" com a fórmula `Preço = Custo ÷ (1 − (Margem + Taxas) ÷ 100)`,
a diferença entre margem e acréscimo sobre o custo (custo 100 e margem 20% → 125; acréscimo
de 20% → 120, lucro de 16,67% do preço), as taxas como percentual do preço e o
arredondamento para cima ao centavo. Sem valores em reais, para não parecer recomendação.
O rodapé de `page.tsx` ganhou o resumo da metodologia e o aviso de estimativa.

Decisão de estrutura: o anúncio e o "Como calculamos" ficam logo depois da `<section>`
"Resultado", dentro do mesmo bloco, e não dentro dela. A ordem de tabulação de contracts/ui.md
se mantém (campos → "Como calculamos" → ações), e a seção contém só o resultado (sem o texto
oculto do anúncio nem o resumo do `<details>`).

### T048 — Barra de composição: fora do MVP

Não implementada. contracts/ui.md e a spec condicionam a barra a uma revisão de design que
confirme ganho de compreensão, e não há essa evidência: não houve revisão de design nem
teste com pessoas nesta fase. Os valores já aparecem em texto, com rótulos, em ordem; nos
Cenários 1, 3, 4 e 10 uma das partes é zero e a barra teria só 1 ou 2 segmentos. Fica como
candidata para depois do teste com usuários (SC-015).

### T049 — Execução

`pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/precifica-web --force`,
código 0:

```text
@nativcode/precifica-web:test:       Tests  169 passed (169)
@nativcode/precifica-web:test:e2e:   84 passed (7.5s)
 Tasks:    5 successful, 5 total
```

Os 84 E2E são 4 de fumaça, 8 da US1, 10 da US2, 8 da US3 e 12 da US4, cada um em
`celular` e `computador`. Testes da US4 (2 execuções cada):

```text
Como calculamos (FR-019) › abre pelo teclado e explica fórmula, margem e arredondamento
Como calculamos (FR-019) › rodapé resume a metodologia e avisa que é estimativa
anúncio do resultado (NFR-017) › anuncia só após 1.000 ms sem mudança
anúncio do resultado (NFR-017) › não repete quando o texto anunciado não muda
composição do preço › Cenário 1: valores exatos e soma = preço
composição do preço › Cenário 2: valores exatos e soma = preço
composição do preço › Cenário 4: valores exatos e soma = preço
composição do preço › Cenário 8: valores exatos e soma = preço
composição do preço › acima do limite: mensagem e nenhum preço
composição do preço › axe sem violações com erro de campo visível
composição do preço › rótulos da composição e atualização sem botão (US4, cenário 1)
composição do preço › sem preço fora do estado ok: nem composição, nem aviso (US4, cenário 5)
```

Na raiz: `pnpm lint` código 0 (`check-boundaries: 3 pacote(s) verificado(s), nenhuma
violação.`); `pnpm format:check` código 0.

### Risco antecipado para o T062: JavaScript acima da meta

Medição preliminar (a oficial é o T062): os 7 chunks referenciados por `out/index.html`
somam **203.068 bytes com `gzip -9`** (~198 KB), acima da meta de 150 KB de plan.md
("Performance Goals"). Por chunk (gzip): 71.589 (React DOM), 49.739, 39.390, 28.862 (Zod),
6.019, 3.936 e 3.533. Sem o Zod, o restante (framework Next.js + React) já soma ~174 KB.

Tentativa feita e desfeita: trocar `import * as z from "zod/mini"` por imports nomeados não
mudou nada (o chunk do Zod continuou com 28.862 bytes). O arquivo voltou ao original.

A meta parece incompatível com a linha de base do Next.js 16 + React 19 com Turbopack.
Opções a decidir no T062: medir com o critério do Lighthouse (transferência real) para
confirmar, revisar a meta no plano com justificativa, ou reduzir o JS (por exemplo,
validar sem Zod, contra a spec, que pede Zod). Nenhuma delas foi aplicada.

### Checkpoint US4

Resultado completo, explicado e acessível. **Atingido.** MVP funcional (US1–US4).

## Phase 7 — US6

Guias consultados (modern-web-guidance): `form-factor-adaptation` (sem rolagem horizontal
de 320 px em diante, `overflow-wrap`, alvos) e `fluid-scaling` (`clamp()` com unidades de
container, máximo ≤ 2,5× o mínimo).

### T050 — `e2e/us6-dispositivos.spec.ts`

6 testes, em `celular` (320 px) e `computador` (1280 px): sem rolagem horizontal
(`scrollWidth ≤ clientWidth`) no início, com o Cenário 2 e com preço longo
(R$ 40.000.000,00); o mesmo com texto a 200% (`html { font-size: 200% }` via
`addStyleTag`), com erro de campo visível e com o preço inteiro dentro da área de resultado;
fluxo completo só com `Tab` e digitação na ordem de contracts/ui.md (custos, margem, taxas,
"Como calculamos"; copiar e limpar entram na US5) até o preço R$ 166,67; contorno de foco
≥ 2 px em todos os controles; alvos ≥ 48 px de altura; coluna única no celular e duas
colunas no computador.

Antes do T051 (build atual, Node 24), **2 falhas esperadas, 10 passando**:

```text
✘ [celular] texto a 200% sem rolagem horizontal, com erro e com preço longo
    Expected: <= 320   Received: 527     (depois do preço longo)
✘ [computador] coluna única no celular e duas colunas no computador
    Expected: >= 1136  Received: 144     (resultado abaixo do formulário)
```

O estouro de 527 px vinha só do preço longo: com texto a 200% e o tamanho mínimo de 2rem
(64 px), "R$ 40.000.000,00" não cabia em 320 px. Sondagem com o erro de campo visível: 0
elementos além da borda.

Correção no próprio teste durante a escrita: a primeira versão preenchia o preço longo
depois do Cenário 2 sem zerar as taxas (margem 90% + taxas 10% = 100%); o teste agora
informa `taxas: "0"`.

### T051 — Layout

- `calculator.tsx`: `grid` com `grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))]`
  e `items-start`, sem breakpoints em px. Em 1280 px ficam dados | resultado; com texto
  maior, a largura de 20rem cresce e o layout volta a uma coluna.
- `result-panel.tsx`: a área de resultado é um container (`@container`); o preço usa
  `clamp(1.5rem, 1rem + 5cqi, 3rem)` (máximo 2× o mínimo, WCAG 1.4.4) e `wrap-anywhere`,
  para quebrar em vez de estourar no pior caso (texto a 200% em 320 px).
- `globals.css`: `overflow-wrap: break-word` no `body`.
- `page.tsx`: sem mudança. O contêiner `max-w-5xl` com `px-4` já atende; a sondagem a 200%
  não encontrou nada estourando fora do preço.

Conferência visual por captura de tela: em 1280 px, duas colunas com o preço numa linha; em
320 px com texto a 200%, o preço R$ 40.000.000,00 quebra em três linhas dentro da área, sem
corte.

### T052 — Execução

`pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/precifica-web --force`
(Node 24.23.0), código 0:

```text
@nativcode/precifica-web:test:       Tests  169 passed (169)
@nativcode/precifica-web:test:e2e:   96 passed (8.7s)
 Tasks:    5 successful, 5 total
```

Os 96 E2E são os 84 anteriores mais os 12 da US6 (6 testes × 2 projetos). Execução isolada
da US6: `12 passed (1.9s)`.

Na raiz: `pnpm lint` código 0 (`check-boundaries: 3 pacote(s) verificado(s), nenhuma
violação.`); `pnpm format:check` código 0 (`All matched files use Prettier code style!`).

Pendente para verificação manual (research.md §10): Safari/WebKit e zoom real do navegador.
O teste simula o zoom de texto dobrando o `font-size` da raiz.

### Checkpoint US6

Fluxo no celular e no computador, só com teclado, sem rolagem horizontal, com texto a 200%.
**Atingido.** Todas as histórias P1 completas.

## Phase 8 — US5

Guia consultado (modern-web-guidance): `copy-button`. Aplicados: Async Clipboard
(`writeText`), `type="button"`, mensagem num `role="status"` fora do botão, botão nunca
desabilitado, falha visível (não só anunciada), limpeza após o tempo e ` ` quando a
mensagem se repete (VoiceOver). Não aplicados, conforme research.md §8: Invoker Commands
(Baseline só desde 2025-12, sem ganho em React) e `execCommand` (obsoleto; a publicação será
em HTTPS). A mensagem é gravada direto no estado, sem `requestAnimationFrame`, que não é
necessário em React e não roda com o relógio parado do teste.

### T053 — `src/domain/copy-text.test.ts`

8 testes: o texto inteiro dos Cenários 1, 2, 4, 8 e 10 (a partir do texto digitado, via
`evaluate`); a margem desejada, e não a efetiva (Cenário 8: 30,00%, e não 30,02%); a margem
12,5 copiada como 12,50%; cinco linhas sem linha em branco, sem espaço no fim e sem espaço
não separável depois de `R$`.

Antes do T055: `Cannot find module './copy-text'`, `Test Files 1 failed (1)`.

### T054 — `e2e/us5-copiar.spec.ts`

8 testes × 2 projetos:

- cópia com permissão: o texto lido da área de transferência é igual ao do Cenário 2;
  "Resultado copiado." em `role="status"`; botão habilitado; axe sem violações;
- relógio controlado: a mensagem continua em 3.900 ms e some em 4.100 ms; na repetição, o
  `textContent` é "Resultado copiado." seguido de ` `;
- botão só no estado `ok` (ausente no início, só com custo e com margem + taxas = 100%);
- teclado: depois de "Como calculamos", `Tab` leva a "Copiar resultado" (que copia com
  `Enter`) e depois a "Limpar campos"; os dois botões com ≥ 48 px;
- cópia negada (`Clipboard.prototype.writeText` rejeitando via `addInitScript`): mensagem
  de falha; `<textarea readonly>` "Texto do resultado" com o texto do Cenário 2, todo
  selecionado e com foco; axe sem violações; o texto some quando o resultado deixa de ser
  `ok`;
- limpar: campos vazios, erro de campo sumido, foco em "Matéria-prima ou custo de
  aquisição", orientação do Cenário 7, botão de copiar ausente; limpa também a mensagem e o
  texto manual.

Antes do T056/T057: `16 failed` (botões ausentes).

### T055 — `src/domain/copy-text.ts`

`buildCopyText(result, margem)` (assinatura de contracts/domain.md), com `formatMoney` e
`formatPercent`. `copy-text.test.ts`: `Tests 8 passed (8)`.

### T056 — `result-actions.tsx`

- "Copiar resultado" só quando há texto (estado `ok` com margem válida); `Button` com
  `type="button"` padrão e `min-h-12`.
- `role="status"` (`#mensagem-copia`) ao lado do botão. O texto visível vem do estado
  `copia` do reducer: `ociosa` mostra vazio, e assim `limpar` também apaga a mensagem. O
  timer de 4 s despacha `fim-mensagem-copia` e é reiniciado a cada clique.
- Falha: `copiar-falhou` liga `textoManualVisivel`; um efeito por tentativa põe o foco no
  `<textarea readonly>` rotulado "Texto do resultado" e seleciona o texto.
- "Limpar campos" sempre visível (variante secundária).

### T057 — Ligação em `calculator.tsx`

- A coluna do resultado agrupa `ResultPanel` (resultado, anúncio, "Como calculamos") e
  `ResultActions`, nessa ordem: a ordem de tabulação de contracts/ui.md.
- `limpar`: ação `limpar` do reducer, `anunciador.limpar()` (anúncio de erro de campo) e
  foco no primeiro campo por `ref`. Para o `ref`, `costs-fieldset.tsx` ganhou a prop
  `primeiroCampoRef`. O `role="status"` do resultado continua anunciando a orientação do
  Cenário 7 depois de 1.000 ms, porque o texto mudou: é o novo estado da página.

Conferência visual por captura de tela, com a cópia negada, em 1280 px e em 320 px: botão,
mensagem, texto manual selecionado com foco visível e "Limpar campos" abaixo, sem rolagem
horizontal.

Execução: `pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/precifica-web --force`
(Node 24.23.0), código 0:

```text
@nativcode/precifica-web:test:  Test Files  4 passed (4)
@nativcode/precifica-web:test:       Tests  177 passed (177)
@nativcode/precifica-web:test:e2e:   112 passed (10.2s)
 Tasks:    5 successful, 5 total
```

177 unitários = 169 + 8 de `copy-text`; 112 E2E = 96 + 16 da US5.

Na raiz: `pnpm lint` código 0 (`check-boundaries: 3 pacote(s) verificado(s), nenhuma
violação.`). `pnpm format:check` falhou primeiro em `e2e/us5-copiar.spec.ts` (quebra de
linha); depois de `prettier --write` no arquivo, código 0 (`All matched files use Prettier
code style!`), e a US5 de novo com `16 passed`.

Pendente para verificação manual: cópia real em Safari/iOS e leitura da mensagem pelo
VoiceOver.

### Checkpoint US5

Copiar e limpar funcionando, com alternativa quando a cópia falha. **Atingido.**

## Final Phase — Encerramento
