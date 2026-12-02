# Validação — 001 Factory Foundation

Registro da saída real de cada verificação de `tasks.md`. Caminhos absolutos da máquina
local foram substituídos por caminhos relativos à raiz do repositório (NFR-017). Valores de
secrets nunca são registrados.

## Fase A — Inspeção do ambiente

**Data**: 2026-12-02 · **Executor**: agente (Claude Code) · **Escopo**: somente leitura.

### T001 — Branch e estado do Git

```text
$ git branch --show-current
001-factory-foundation

$ git status --porcelain | wc -l
0
```

Resultado: branch `001-factory-foundation`, árvore de trabalho limpa. Nenhuma alteração
local foi descartada.

### T002 — Versões do ambiente

```text
$ nvm use 24
Now using node v24.23.0 (npm v11.21.3)

$ node -v
v24.23.0

$ pnpm -v
11.25.0

$ git --version
git version 2.54.0 (Apple Git-157)

$ ./node_modules/.bin/turbo --version
2.11.13

$ ./node_modules/.bin/tsc -v
Version 7.0.2

$ nvm alias default
default -> 22.23.2 (-> v22.23.2)
```

| Ferramenta | Esperado (research.md §2–§5) | Encontrado                     | Status |
| ---------- | ---------------------------- | ------------------------------ | ------ |
| Node       | 24.x                         | `v24.23.0` (após `nvm use 24`) | OK     |
| pnpm       | 11.25.0                      | `11.25.0`                      | OK     |
| Turborepo  | 2.11.13                      | `2.11.13`                      | OK     |
| TypeScript | 7.0.2                        | `7.0.2`                        | OK     |
| Git        | —                            | `2.54.0`                       | OK     |

Nada foi instalado ou reinstalado.

### T003 — Integridade da Constitution e do Spec Kit

```text
$ git diff a1ef592 -- .specify/memory/constitution.md | wc -c
0

$ git diff a1ef592 --stat -- .specify .claude/skills
(saída vazia)
```

Resultado: Constitution sem diff desde `a1ef592`. Linha de base do Spec Kit: nenhuma
alteração em `.specify` nem em `.claude/skills` desde `a1ef592`.

### T004 — Inventário dos arquivos

| Arquivo                                | Estado encontrado                                                                                                                                                                                                                                                         | Ação prevista (tarefa)                                               |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `package.json`                         | `turbo: ^2.11.13` (intervalo); `typescript 7.0.2` e `prettier 3.9.6` exatos; `engines.node: ">=24"`; scripts `build`, `dev`, `lint`, `format`, `check-types`                                                                                                              | Alterar (T009, T017, T023)                                           |
| `pnpm-workspace.yaml`                  | só os globs `apps/*/*`, `packages/shared/*`, `packages/products/*/*`; nenhuma configuração                                                                                                                                                                                | Alterar (T011)                                                       |
| `turbo.json`                           | `ui: tui`; `build` com `inputs .env*` e `outputs .next/**`; `lint` com `^lint`; `check-types` com `^check-types`; `dev`                                                                                                                                                   | Reescrever (T016)                                                    |
| `.gitignore`                           | `.env`, `.env.local`, `.env.development.local`, `.env.test.local`, `.env.production.local`, `*.pem`, `.claude/settings.local.json`, `.turbo`, `node_modules`, saídas de build, logs                                                                                       | Ampliar (T006)                                                       |
| `.npmrc`                               | vazio (0 bytes)                                                                                                                                                                                                                                                           | Remover (T012)                                                       |
| `packages/shared/eslint-config/`       | `base.js` (com `onlyWarn`), `next.js`, `react-internal.js`, `README.md`, `package.json` com exports `./base`, `./next-js`, `./react-internal` e 11 devDependencies (inclui `@next/eslint-plugin-next`, `eslint-plugin-react-hooks`, `globals`, `eslint-plugin-only-warn`) | Limpar (T025)                                                        |
| `packages/shared/typescript-config/`   | `base.json` (`lib` com `DOM`/`DOM.Iterable`, `declaration`, `declarationMap`), `nextjs.json`, `react-library.json`, `package.json`                                                                                                                                        | Limpar (T026)                                                        |
| `.nvmrc`, `.gitattributes`             | ausentes                                                                                                                                                                                                                                                                  | Criar (T007, T008)                                                   |
| `apps/`, `packages/products/`, `docs/` | ausentes                                                                                                                                                                                                                                                                  | `apps/` e `packages/products/` não são criados; `docs/` em T035/T037 |

```text
$ pnpm ls -r --depth -1
nativcode-factory <raiz> (PRIVATE)
@nativcode/eslint-config@0.0.0 packages/shared/eslint-config (PRIVATE)
@nativcode/typescript-config@0.0.0 packages/shared/typescript-config (PRIVATE)
```

O workspace reconhece a raiz e os 2 pacotes compartilhados, como em research.md §1.

### Divergências em relação a research.md §1

1. **Node**: research.md registrou `v22.23.2` como Node local. O Node 24 (`v24.23.0`) já
   está instalado via nvm e é ativado por `nvm use 24`; o alias `default` do nvm continua
   em 22.23.2. O bloqueio B1 está resolvido para esta sessão, mas cada shell novo precisa
   de `nvm use` (que lerá `.nvmrc` depois de T008).
2. **Branch**: research.md registrou `main`. A branch ativa agora é
   `001-factory-foundation`.
3. **`.gitignore`**: research.md resumiu as entradas como `.env.*.local`. O arquivo lista
   três entradas explícitas (`.env.development.local`, `.env.test.local`,
   `.env.production.local`). A conclusão não muda: `.env.staging`, `.env.production`,
   `*.key`, `*.p12` e `*.tsbuildinfo` não são ignorados (tratado em T006).
4. Os demais itens (versões, workspace, `turbo.json`, presets, `.npmrc` vazio, ausência de
   `.gitattributes` e `docs/`) conferem com research.md §1. O `pnpm audit` não foi
   executado nesta fase; ele é refeito em T032.

### Checkpoint A

Ambiente compatível (Node 24.23.0, pnpm 11.25.0, Turborepo 2.11.13, TypeScript 7.0.2) e
estado inicial registrado.

## Fase B — Proteção e workspace

**Data**: 2026-12-02 · **Executor**: agente (Claude Code).

### T006 — `.gitignore` (FR-021)

- As entradas específicas de `.env` foram trocadas por `.env` e `.env.*`, com a exceção
  `!.env.example`.
- Entraram `*.key`, `*.p12`, `*.pfx`, `*.tsbuildinfo` e `.eslintcache`.
- Continuam `*.pem`, `.claude/settings.local.json`, `.turbo`, `node_modules`, as saídas de
  build e os logs.
- A eficácia é verificada em T030.

### T007 — `.gitattributes` (NFR-016)

Conteúdo: `* text=auto eol=lf`.

`git add --renormalize --dry-run .` lista todos os 56 arquivos versionados, então não
distingue o que mudaria. O estado real do índice:

```text
$ git ls-files --eol | awk '{print $1, $2}' | sort | uniq -c
  55 i/lf w/lf
   1 i/none w/none
```

Todos os arquivos já estão em LF. O único `i/none` é o `.npmrc` vazio, removido em T012.
Nenhum arquivo precisa ser renormalizado, e nada foi renormalizado.

### T008 — `.nvmrc`

Conteúdo: `24`. Com ele, `nvm use` sem argumento ativa `v24.23.0`.

### T009 — `package.json` da raiz

```diff
-    "turbo": "^2.11.13",
+    "turbo": "2.11.13",
-    "node": ">=24"
+    "node": ">=24 <25"
```

`name`, `private`, `packageManager: pnpm@11.25.0`, `typescript 7.0.2` e `prettier 3.9.6`
não mudaram.

### T010 — Chaves do pnpm 11.x (fontes)

Páginas consultadas em 2026-12-02 (todas HTTP 200). Nenhuma informa a versão documentada,
e o índice menciona recursos "Since v12.x". Por isso cada chave também foi confirmada com
o pnpm 11.25.0 instalado (`pnpm config get`, abaixo).

| Necessidade           | Chave                                   | Fonte                                                                                                                           | Default documentado |
| --------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Engines estrito       | `engineStrict`                          | <https://pnpm.io/11.x/settings/cli#enginestrict>                                                                                | `false`             |
| Versão exata          | `saveExact`                             | <https://pnpm.io/11.x/settings/other#saveprefix>                                                                                | `false`             |
| Idade mínima          | `minimumReleaseAge` (minutos)           | <https://pnpm.io/11.x/settings/dependency-resolution#minimumreleaseage>                                                         | `1440`              |
| Política de confiança | `trustPolicy` (`no-downgrade` \| `off`) | <https://pnpm.io/11.x/settings/dependency-resolution#trustpolicy>                                                               | `off`               |
| Build scripts         | `strictDepBuilds`                       | <https://pnpm.io/11.x/settings/build#strictdepbuilds>                                                                           | `true`              |
| Fontes exóticas       | `blockExoticSubdeps`                    | <https://pnpm.io/11.x/settings/dependency-resolution#blockexoticsubdeps>                                                        | `true`              |
| Escopo do `.npmrc`    | —                                       | <https://pnpm.io/11.x/settings> ("Only auth, registry, TLS, proxy, and `local-address` settings are read from `.npmrc` files.") | —                   |

Escolha do prefixo: a documentação descreve `savePrefix: '='` como fixação exata, mas ele
grava `=1.2.3`. O valor `''` é aceito, porém sem significado documentado. `saveExact: true`
"saves the resolved version without a range operator", o mesmo formato já usado no
repositório (`"typescript": "7.0.2"`). Exceções de confiança, se necessárias, usam
`trustPolicyExclude` (`string[]`, default `[]`).

### T011 — `pnpm-workspace.yaml`

Os globs foram mantidos, e foram adicionadas as chaves `engineStrict: true`,
`saveExact: true`, `minimumReleaseAge: 1440`, `trustPolicy: no-downgrade`,
`strictDepBuilds: true` e `blockExoticSubdeps: true`. Não há hoisting nem `allowBuilds`.

```text
$ pnpm config get engineStrict        → true
$ pnpm config get saveExact           → true
$ pnpm config get minimumReleaseAge   → 1440
$ pnpm config get trustPolicy         → no-downgrade
$ pnpm config get strictDepBuilds     → true
$ pnpm config get blockExoticSubdeps  → true
```

### T012 — `.npmrc`

Removido com `git rm .npmrc` (arquivo vazio, 0 bytes).

### T013 — `pnpm install` (**FALHOU**, bloqueado)

```text
$ pnpm install
Scope: all 3 workspace projects
✗ Lockfile failed supply-chain policy check (200 entries in 2.3s)
[ERR_PNPM_TRUST_DOWNGRADE] 1 lockfile entries failed verification:
  semver@6.3.1 High-risk trust downgrade for "semver@6.3.1" (possible package takeover)
```

O `pnpm-lock.yaml` não foi alterado (`git diff --stat pnpm-lock.yaml` vazio).
`pnpm ls -r --depth -1` continua listando os 3 projetos.

Origem da entrada (`pnpm why semver -r`):

```text
semver@6.3.1
├─┬ @babel/core@7.29.7
│ └─┬ eslint-plugin-react-hooks@7.1.1
│   └── @nativcode/eslint-config@0.0.0 (devDependencies)
└─┬ @babel/helper-compilation-targets@7.29.7
  └── @babel/core@7.29.7
```

`semver@6.3.1` chega **somente** por `eslint-plugin-react-hooks`, que T025 remove. O
restante da árvore usa `semver@7.8.5`. A causa do rebaixamento de confiança não foi
investigada além disso, e a decisão de como prosseguir está com o responsável.

#### T013 — segunda tentativa, após antecipar T025

Por decisão do responsável (2026-12-02), T025 foi antecipada para tirar
`eslint-plugin-react-hooks`, e com ele `semver@6.3.1`, da árvore sem abrir exceção na
política. O registro de T025 fica na seção da Fase D.

```text
$ pnpm install
✗ Lockfile failed supply-chain policy check (200 entries in 1.2s)
[ERR_PNPM_TRUST_DOWNGRADE] 1 lockfile entries failed verification:
  semver@6.3.1 High-risk trust downgrade for "semver@6.3.1" (possible package takeover)
```

O pnpm verifica as entradas **existentes** do lockfile antes de re-resolver. Por isso
remover a dependência do `package.json` não basta: a entrada antiga continua no lockfile
(`grep -c 'semver@6' pnpm-lock.yaml` → 2). O lockfile não foi alterado. Uma poda com
`--trust-policy=off` foi recusada pela política do agente, e a decisão está com o
responsável.

## US1 — Inicializar a fábrica (Phase 3; README é parte da Fase G do plano)

### T014 — `README.md` reescrito (FR-008, parcial)

Seções criadas nesta tarefa:

- propósito da fábrica, com a declaração explícita de que ainda não existe nenhuma aplicação;
- "Princípios": lista dos oito princípios, só pelo nome, com link para
  `.specify/memory/constitution.md`; nenhuma regra foi copiada;
- "Pré-requisitos": Node 24 por `.nvmrc` (`nvm install` / `nvm use`, inclusive em cada
  terminal novo) e `corepack enable pnpm` (pnpm 11.25.0 via `packageManager`);
- "Instalação": `pnpm install --frozen-lockfile`;
- "Telemetria do Turborepo": `pnpm exec turbo telemetry disable`, `... status`, e as
  variáveis `TURBO_TELEMETRY_DISABLED=1` / `DO_NOT_TRACK=1`. Comandos conferidos em
  `node_modules/turbo/docs/telemetry.mdx` (turbo 2.11.13), conforme AGENTS.md.

Removidos do README antigo: `pnpm install` sem `--frozen-lockfile`, o comando
`pnpm turbo run lint check-types build` e a frase sobre `apps/<produto>/`. Voltam nas
tarefas que os definem: "Comandos" (T019), produtos (T024), bibliotecas compartilhadas
(T029), "Documentação" (T042) e "Arquitetura progressiva" (T044). FR-008 só fica completo
depois delas.

`pnpm exec turbo telemetry status` nesta máquina:

```text
Status: Enabled
```

A telemetria não foi desativada: o README documenta o opt-out, e aplicá-lo é escolha de
cada desenvolvedor na própria máquina.

### T015 — Verificações de US1

**Ausência de aplicações (SC-006):**

```text
$ ls -d apps
ls: apps: No such file or directory

$ find . -path ./node_modules -prune -o -name package.json -print | grep -v node_modules
./package.json
./packages/shared/eslint-config/package.json
./packages/shared/typescript-config/package.json

$ git ls-files | grep -iE '(^|/)(apps|examples?|demo)(/|$)'
(nenhuma saída; exit 1)
```

**Instalação com Node 22 (US1, cenário 4):**

```text
$ nvm exec 22 pnpm install --frozen-lockfile
Running node v22.23.2 (npm v10.9.8)
[ERR_PNPM_UNSUPPORTED_ENGINE] Unsupported environment (bad pnpm and/or Node.js version)

Your Node version is incompatible with "<raiz>".

Expected version: >=24 <25
Got: v22.23.2

This is happening because the package's manifest has an engines.node field specified.
To fix this issue, install the required Node version.
exit:1
```

A instalação falha e informa a versão exigida (`>=24 <25`). Depois, `nvm use 24` →
`v24.23.0`. A falha não alterou nenhum arquivo versionado (`git status` só mostra o
`README.md` da T014).

### Checkpoint US1

O README leva da clonagem até `pnpm install --frozen-lockfile`, e o repositório não contém
aplicações. A reprodução em clone limpo por outra pessoa fica para a T048.

## US4 — Padronizar tarefas (Phase 4; Fase C do plano)

### T016 — `turbo.json`

Antes de alterar, li a documentação que vem com o turbo 2.11.13 (`node_modules/turbo/docs`:
`README.md`, `reference/configuration.mdx`, `core-concepts/remote-caching.mdx`), conforme
AGENTS.md. O cache remoto só é usado depois de `turbo link` / token, então "sem remote
cache" significa não configurá-lo.

Resultado:

- `build`: `dependsOn ["^build"]`, `outputs ["dist/**"]`;
- `lint`, `typecheck`, `test`: `{}` (sem `dependsOn`);
- `dev`: `cache: false`, `persistent: true`;
- `clean`: `cache: false`;
- removidos: `inputs ["$TURBO_DEFAULT$", ".env*"]`, outputs `.next/**`, `^lint`,
  `check-types`;
- sem `remoteCache`, sem `globalEnv`; `ui: "tui"` mantido.

### T017 — Scripts do `package.json` da raiz

`dev`, `build`, `lint`, `typecheck`, `test` → `turbo run <task>` (`lint` e `test`
provisórios até T023); `clean` → `turbo run clean && node -e "require('node:fs').rmSync('.turbo',{recursive:true,force:true})"`;
`format` / `format:check` → Prettier em `**/*.{ts,tsx,md}`. `check-types` removido.

### T018 — Execução (SC-003, FR-018, FR-019)

Os seis scripts de tarefa, com Node 24.23.0:

| Script           | Saída relevante                                             | Exit |
| ---------------- | ----------------------------------------------------------- | ---- |
| `pnpm dev`       | `Running dev in 2 packages` · `0 successful, 0 total`       | 0    |
| `pnpm build`     | `Running build in 2 packages` · `0 successful, 0 total`     | 0    |
| `pnpm lint`      | `Running lint in 2 packages` · `0 successful, 0 total`      | 0    |
| `pnpm typecheck` | `Running typecheck in 2 packages` · `0 successful, 0 total` | 0    |
| `pnpm test`      | `Running test in 2 packages` · `0 successful, 0 total`      | 0    |
| `pnpm clean`     | `0 successful, 0 total`; `.turbo/` removido                 | 0    |

Todas as execuções mostram `Remote caching disabled` e
`WARNING  No tasks were executed as part of this run.`: nenhum pacote declara scripts para
essas tarefas. Em particular, **`pnpm dev` não tem tarefas, porque não há aplicações**.

`pnpm format:check`: **exit 1 (pendente da T046)**.

- Na primeira execução, 21 arquivos `.md` já existentes falharam: 9 `SKILL.md` em
  `.claude/skills/`, 5 em `.specify/` (incluindo a Constitution), `SECURITY.md` e 6 em
  `specs/001-factory-foundation/`.
- Decisão do responsável (2026-12-02): criar `.prettierignore` com `.specify/` e
  `.claude/` (arquivos governados ou gerados pelo Spec Kit; a Constitution não pode mudar,
  FR-009) e deixar a formatação dos demais para a T046.
- Depois do `.prettierignore`, restam 7: `SECURITY.md`, `plan.md`, `quickstart.md`,
  `research.md`, `spec.md`, `tasks.md` e `validation.md`. `README.md` e `CLAUDE.md`
  passam.

`pnpm exec turbo run build lint typecheck test --dry=json` (exit 0), resumo do JSON:

```text
turboVersion: 2.11.13   envMode: strict   packages: @nativcode/eslint-config, @nativcode/typescript-config
tasks: 8 (4 tarefas × 2 pacotes), todas com command <NONEXISTENT>
build  → outputs ["dist/**"], dependencies []
lint / typecheck / test → outputs None, dependencies []
globalCacheInputs.files: .gitattributes (nenhum .env*)
```

`pnpm exec turbo run lint --filter=@nativcode/eslint-config` (exit 0):
`Running lint in 1 package` · `0 successful, 0 total`. O filtro restringe a execução a um
único pacote.

`git status --porcelain` depois de `pnpm clean`: só `M package.json` e `M turbo.json` (as
alterações desta fase). Nenhum arquivo versionado foi removido.

### T019 — README, seção "Comandos"

Tabela com as seis tarefas, uso de `--filter` (só o pacote / com `...` inclui
dependências), `format` / `format:check` com menção ao `.prettierignore`, e o aviso de que
hoje nenhuma tarefa tem o que executar, e de que `dev`, `build` e `test` só terão conteúdo
com o primeiro produto.

### T020 — `CLAUDE.md`

A seção "Comandos" agora usa os scripts da T017 (`pnpm lint && pnpm typecheck && pnpm test
&& pnpm build`, `format:check`, `clean`, `--frozen-lockfile`) e descreve as seis tasks do
`turbo.json`. `grep check-types` em `CLAUDE.md`, `README.md`, `package.json` e `turbo.json`:
nenhuma ocorrência.

Fora do escopo da T020 e ainda desatualizado no `CLAUDE.md`: a seção "Configs
compartilhadas" cita os presets `/next-js` e `/react-internal` e o `only-warn`, removidos na
T025, e os presets TypeScript `nextjs.json` / `react-library.json` (T026). A seção
"Estrutura" também será revista nas fases seguintes.

### Checkpoint C

O Turborepo interpreta as seis tarefas sem aplicações (`--dry=json`, filtros e execuções com
exit 0). Pendência: `pnpm format:check` só passa depois da T046.

## Fase D — Recursos compartilhados (T025 antecipada)

### T025 — Limpeza de `packages/shared/eslint-config`

Antecipada durante a Fase B, por decisão do responsável, para resolver o bloqueio de T013.

- `next.js` e `react-internal.js` foram removidos (`git rm`).
- O import e o bloco `onlyWarn` saíram de `base.js` (decisão D1).
- `package.json`: `exports` agora tem só `./base`. Saíram `@next/eslint-plugin-next`,
  `eslint-plugin-react-hooks`, `globals` e `eslint-plugin-only-warn`. Ficaram 7
  devDependencies: `@babel/core`, `@babel/eslint-parser`, `@babel/preset-typescript`,
  `@eslint/js`, `eslint`, `eslint-config-prettier`, `eslint-plugin-turbo`.
- O `README.md` do pacote passou a descrever só o preset `base`, com exemplo de uso.

O lockfile ainda não reflete essa remoção (pendente de T013, depois T027).

#### T013 — terceira tentativa: lockfile recriado (concluída)

O responsável decidiu (2026-12-02) recriar o lockfile como o pnpm recomenda, com a
política ativa em toda a resolução.

```text
$ pnpm clean --lockfile
Removing node_modules
Removing packages/shared/eslint-config/node_modules
Removing pnpm-lock.yaml

$ pnpm install
Scope: all 3 workspace projects
Packages: +134
devDependencies:
+ prettier 3.9.6 (3.9.8 is available)
+ turbo 2.11.13
+ typescript 7.0.2
Done in 10.2s using pnpm v11.25.0          (exit 0)

$ pnpm install --frozen-lockfile
Already up to date                          (exit 0)

$ grep -c 'semver@6' pnpm-lock.yaml
0

$ git diff --stat pnpm-lock.yaml
 pnpm-lock.yaml | 919 +++++++++++++++++----------------------------------------
 1 file changed, 272 insertions(+), 647 deletions(-)
```

Comparação das entradas `packages:` do lockfile, antes e depois:

- **Pacotes**: 200 → 158.
- **Dependências diretas**: nenhuma nova e nenhuma alterada. As versões de
  `package.json` (raiz e pacotes) são as mesmas, e `prettier` continua em 3.9.6, sem
  atualização.
- **Removidos** (28 nomes), incluindo os pacotes tirados em T025: `@next/eslint-plugin-next`,
  `eslint-plugin-react-hooks`, `eslint-plugin-only-warn`, `globals`, `zod`,
  `zod-validation-error`, `hermes-parser`, `fast-glob`, `micromatch`, `lru-cache`, entre
  outros.
- **Transitivos novos** (4 nomes):

  | Pacote                                  | Trazido por                                                     |
  | --------------------------------------- | --------------------------------------------------------------- |
  | `@humanfs/types@0.15.0`                 | `@humanfs/core@0.19.2` ← `eslint@10.9.1`                        |
  | `@isaacs/nonrecursive-glob-match@1.1.0` | `minimatch@11.0.10` ← `@eslint/config-array` ← `eslint`         |
  | `verkit@0.5.0`                          | `@babel/helper-compilation-targets@8.0.7` ← `@babel/core@8.0.1` |
  | `flru@1.0.2`                            | `@babel/helper-compilation-targets@8.0.7` ← `@babel/core@8.0.1` |

- **Transitivos atualizados** dentro dos intervalos declarados (45 entradas): a linha
  `@babel/*` 7.x desapareceu (só restava pelo `eslint-plugin-react-hooks`) e a 8.x subiu
  para 8.0.6–8.1.4; `semver` 6.3.1/7.8.5 → 7.8.6; `minimatch` 10.2.6 → 11.0.10;
  `cross-spawn` 7.0.6 → 7.1.2; e outros.
- **Pré-lançamento**: `@jridgewell/gen-mapping@0.4.0-beta.0`. O `@babel/generator@8.1.4`
  declara essa versão exata, então é uma escolha da dependência, não uma resolução de
  intervalo (dist-tags: `latest` 0.3.13, `beta` 0.4.0-beta.0). A pendência é avaliada na
  auditoria (T032) e justificada no ADR 0003 (T040).

```text
$ pnpm config get <chave>
engineStrict = true · saveExact = true · minimumReleaseAge = 1440
trustPolicy = no-downgrade · strictDepBuilds = true · blockExoticSubdeps = true

$ pnpm ls -r --depth -1
nativcode-factory <raiz> (PRIVATE)
@nativcode/eslint-config@0.0.0 packages/shared/eslint-config (PRIVATE)
@nativcode/typescript-config@0.0.0 packages/shared/typescript-config (PRIVATE)
```

O install terminou sem erro com `strictDepBuilds: true`, então nenhuma dependência tem
build script pendente de liberação. A verificação formal fica para T034.

**Divergência em relação ao texto de T013**: a tarefa previa "lockfile atualizado sem
dependências novas". Não há dependência direta nova, mas há 4 transitivos novos e 45
atualizados, consequência da recriação do lockfile decidida pelo responsável.

### Checkpoint B

A proteção de secrets está ativa (T006), o workspace está configurado (T011, confirmado por
`pnpm config get`) e o lockfile está consistente, aprovado pela política de supply chain e
reproduzível com `--frozen-lockfile`.

## US2 — Produtos independentes (Phase 5; Fase E do plano)

### T021 — Testes escritos primeiro (`scripts/check-boundaries.test.mjs`)

12 casos com `node:test` e `node:assert/strict`. Cada caso cria um workspace em
`fs.mkdtemp(os.tmpdir())`, executa o script com esse diretório como `cwd` e apaga o
diretório ao final (`t.after`). Nada é versionado como aplicação de exemplo.

- Devem passar: dois produtos válidos; aplicação → shared e → próprio módulo (com import
  relativo interno e import de pacote).
- Devem falhar, cada um com o tipo de violação esperado: aplicação → módulo de outro
  produto, aplicação → aplicação, módulo → aplicação, shared → produto, dependência
  interna sem `workspace:`, ciclo, import relativo para fora do pacote, `package.json` fora
  das localizações válidas, nome duplicado, nome fora do escopo `@nativcode/`.

Execução antes do script existir (fase vermelha):

```text
$ node --test --test-reporter=spec scripts/check-boundaries.test.mjs
✖ aceita dois produtos válidos e independentes
✖ aceita aplicação → shared e aplicação → próprio módulo
✖ rejeita aplicação → módulo de outro produto
... (os 12 casos com ✖)
ℹ tests 12
ℹ pass 0
ℹ fail 12
```

Causa das falhas: `Error: Cannot find module '<raiz>/scripts/check-boundaries.mjs'`
(`MODULE_NOT_FOUND`).

### T022 — `scripts/check-boundaries.mjs`

- Só módulos nativos (`node:fs`, `node:path`), sem argumentos e sem rede; raiz em
  `process.cwd()`.
- Procura `package.json` ignorando diretórios ocultos (`.git`, `.turbo`, `.specify`,
  `.claude`...), `node_modules`, `dist`, `build` e `coverage`.
- Regras (plan.md "Verificação de fronteiras", research.md §6): localização
  (`localizacao-invalida`), escopo (`nome-fora-do-escopo`), nome único (`nome-duplicado`),
  `workspace:` (`protocolo-workspace`), matriz (`dependencia-proibida`), ciclos (`ciclo`),
  imports relativos para fora do pacote (`import-relativo-externo`); `package.json` ilegível
  gera `package-json-invalido`.
- Considera `dependencies`, `devDependencies`, `peerDependencies` e
  `optionalDependencies`.
- Caminhos com `node:path` (`path.relative`, `path.sep`); na saída, sempre relativos e com
  `/`.

```text
$ node --test --test-reporter=spec scripts/check-boundaries.test.mjs
✔ aceita dois produtos válidos e independentes
✔ aceita aplicação → shared e aplicação → próprio módulo
✔ rejeita aplicação → módulo de outro produto
✔ rejeita aplicação → aplicação
✔ rejeita módulo → aplicação
✔ rejeita shared → produto
✔ rejeita dependência interna sem workspace:
✔ rejeita ciclo entre pacotes
✔ rejeita import relativo para fora do pacote
✔ rejeita package.json fora das localizações válidas
✔ rejeita nome duplicado
✔ rejeita nome fora do escopo @nativcode/
ℹ tests 12
ℹ pass 12
ℹ fail 0
```

Exemplo de saída com violação (workspace descartável no diretório temporário da sessão,
`@nativcode/alfa-web` dependendo de `@nativcode/beta-core` com `^0.0.0`):

```text
check-boundaries: 2 violação(ões) encontrada(s):
  @nativcode/alfa-web | protocolo-workspace | dependencies.@nativcode/beta-core = "^0.0.0"; use "workspace:"
  @nativcode/alfa-web | dependencia-proibida | dependencies.@nativcode/beta-core: produto "alfa" não pode depender do produto "beta"
exit:1
```

### T023 — Integração em `pnpm lint` e `pnpm test`

`package.json` da raiz:

- `lint`: `node scripts/check-boundaries.mjs && turbo run lint`;
- `test`: `node --test scripts/check-boundaries.test.mjs && turbo run test`.

Repositório real (Node v24.23.0):

```text
$ pnpm lint
$ node scripts/check-boundaries.mjs && turbo run lint
check-boundaries: 2 pacote(s) verificado(s), nenhuma violação.
   • Packages in scope: @nativcode/eslint-config, @nativcode/typescript-config
   • Running lint in 2 packages
   • Remote caching disabled
 WARNING  No tasks were executed as part of this run.
 Tasks:    0 successful, 0 total
lint-exit:0

$ pnpm test
ℹ tests 12
ℹ pass 12
ℹ fail 0
 WARNING  No tasks were executed as part of this run.
 Tasks:    0 successful, 0 total
test-exit:0
```

`quickstart.md` §4: o comentário de `pnpm test` agora cita
`node --test scripts/check-boundaries.test.mjs`, igual ao script.

A parte de SC-009 que adiciona um produto mínimo descartável e roda as tarefas dele fica
para a validação final (T048). Aqui ficam comprovadas a aceitação e a rejeição pelos testes.

### T024 — README, seções sobre produtos

Novas seções: "Estrutura do monorepo" (destinos e profundidade exata), "Nomenclatura",
"Fronteiras entre produtos" (matriz, verificações adicionais, formato da saída,
limitações), "Configuração por produto" (`turbo.json` com `extends: ["//"]`, conferido em
`node_modules/turbo/docs/reference/package-configurations.mdx`; `.env` dentro de cada
aplicação; modo de ambiente estrito) e "Extração de um produto" (NFR-015).

Ajustes relacionados: a tabela "Comandos" descreve agora o que `lint` e `test` executam, e
a seção "Comandos" do `CLAUDE.md` cita a verificação de fronteiras e como rodar só os
testes dela.

```text
$ pnpm exec prettier --check README.md CLAUDE.md
All matched files use Prettier code style!
```

### Checkpoint E

As fronteiras são verificadas automaticamente em `pnpm lint` (saída 1 em violação), os
testes cobrem os 10 casos de rejeição e 2 de aceitação, o repositório real passa, e as
regras estão documentadas no README.

## US3 — Recursos compartilhados (Phase 6; Fase D do plano)

T025 já tinha sido antecipada na Fase B (ver "Fase D — Recursos compartilhados (T025
antecipada)").

### T026 — Limpeza de `packages/shared/typescript-config`

- Removidos `nextjs.json` e `react-library.json`. Restam `base.json` e `package.json`.
- `base.json` reescrito com as opções da seção "TypeScript" do plan.md: `strict`,
  `noImplicitAny`, `noUncheckedIndexedAccess`, `noImplicitOverride`,
  `noFallthroughCasesInSwitch`, `forceConsistentCasingInFileNames`, `esModuleInterop`,
  `isolatedModules`, `resolveJsonModule`, `skipLibCheck`, `target` `ES2022`, `lib`
  `["ES2022"]`, `module` e `moduleResolution` `NodeNext`.
- Saíram `DOM`, `DOM.Iterable`, `declaration`, `declarationMap`, além de `incremental` e
  `moduleDetection`, que não estão na lista do plano. O `tsc` 7.0.2 aplica
  `moduleDetection: "force"` por padrão (ver `--showConfig` em T028).

### T027 — `pnpm install`, `pnpm lint` e dependências

```text
$ pnpm install
Scope: all 3 workspace projects
Already up to date
install-exit:0

$ git diff --stat pnpm-lock.yaml
(vazio: o lockfile já refletia a remoção de T025, feita na recriação de T013)

$ pnpm lint
check-boundaries: 2 pacote(s) verificado(s), nenhuma violação.
 WARNING  No tasks were executed as part of this run.
lint-exit:0

$ pnpm ls -r --depth 0
nativcode-factory <raiz> (PRIVATE)
│   devDependencies:
├── prettier@3.9.6
├── turbo@2.11.13
└── typescript@7.0.2

@nativcode/eslint-config@0.0.0 <raiz>/packages/shared/eslint-config (PRIVATE)
│   devDependencies:
├── @babel/core@8.0.1
├── @babel/eslint-parser@8.0.1
├── @babel/preset-typescript@8.0.1
├── @eslint/js@10.0.1
├── eslint@10.9.1
├── eslint-config-prettier@10.1.8
└── eslint-plugin-turbo@2.10.12

10 packages in 3 projects
```

`@nativcode/typescript-config` não tem dependências. Nenhuma ocorrência de `next`, `react`,
`react-dom`, `@next/*` ou `eslint-plugin-react*` em `pnpm ls -r --depth Infinity` (0
linhas) nem nas entradas de `pnpm-lock.yaml` (0 linhas).

### T028 — Validação de `base.json` com `tsc` 7.0.2

Diretório temporário fora do repositório (diretório temporário da sessão), com um
`tsconfig.json` que estende `<raiz>/packages/shared/typescript-config/base.json` e acrescenta
só `noEmit` e `include: ["*.ts"]`. O diretório foi apagado no fim.

```text
$ tsc -v
Version 7.0.2

# sem arquivos .ts
error TS18003: No inputs were found in config file '<tmp>/tsconfig.json'. Specified 'include' paths were '["*.ts"]' and 'exclude' paths were '[]'.
exit:2

# com index.ts mínimo (função tipada e acesso indexado com | undefined)
exit:0

# com um arquivo de erro proposital (parâmetro sem tipo; acesso indexado atribuído a number)
ruim.ts(1,19): error TS7006: Parameter 'x' implicitly has an 'any' type.
ruim.ts(3,14): error TS2322: Type 'number | undefined' is not assignable to type 'number'.
exit:1
```

`tsc -p . --showConfig` confirmou as opções herdadas: `strict`, `noImplicitAny`,
`noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`,
`forceConsistentCasingInFileNames`, `esModuleInterop`, `isolatedModules`,
`resolveJsonModule`, `skipLibCheck`, `target es2022`, `lib ["es2022"]`,
`module`/`moduleResolution nodenext`, além dos padrões do `tsc` 7
(`moduleDetection: "force"`, `preserveConstEnums: true`).

**Limitação (TS18003)**: o repositório não tem fontes TypeScript, então não há `tsconfig`
na raiz nem `typecheck` real. `pnpm typecheck` termina sem tarefas até o primeiro pacote
com fontes declarar o script.

### T029 — README, seção "Bibliotecas compartilhadas"

Nova seção antes de "Extração de um produto":

- os dois pacotes e o que cada um oferece;
- como adicioná-los com `workspace:*` e estendê-los (`tsconfig.json`, `eslint.config.js`);
- o que cada aplicação acrescenta: `DOM`, `jsx`, `Bundler`, decorators, plugins de lint;
- o critério para uma nova biblioteca em `packages/shared/<nome>`.

Ajuste relacionado: a seção "Configs compartilhadas" do `CLAUDE.md`, que ainda citava
`/next-js`, `/react-internal`, `only-warn`, `nextjs.json` e `react-library.json`, agora
descreve só os presets base. Uma busca por esses nomes em `CLAUDE.md`, `README.md` e
`packages/shared` não encontra nada.

```text
$ pnpm exec prettier --check README.md CLAUDE.md
All matched files use Prettier code style!
```

### Checkpoint D

A configuração TypeScript base é válida no `tsc` 7.0.2, aplica as verificações estritas e
está pronta para extensão. Os pacotes shared não dependem de produtos (`pnpm lint`) e não
há dependências de Next.js/React.

## US5 — Proteger o ambiente (Phase 7; Fase F do plano)

Comandos rodados com Node 24 (`nvm use`, v24.23.0). Na sessão do agente, `pnpm lint` e
`pnpm ls` passam por um hook (RTK) que reescreve o comando; as verificações abaixo usam
`rtk proxy <comando>` para executar o script real do repositório.

### T030 — Eficácia do `.gitignore` (FR-021)

```text
$ for f in .env .env.production apps/x/web/.env.staging id.key cert.p12 .claude/settings.local.json; do git check-ignore -q "$f" && echo "ignored: $f" || echo "NOT IGNORED: $f"; done
ignored: .env
ignored: .env.production
ignored: apps/x/web/.env.staging
ignored: id.key
ignored: cert.p12
ignored: .claude/settings.local.json

$ git check-ignore -q .env.example && echo "PROBLEMA: .env.example ignorado" || echo "ok: .env.example versionável"
ok: .env.example versionável

$ git ls-files | grep -Ei '(^|/)\.env($|\.)|\.pem$|\.key$|\.p12$|\.pfx$|settings\.local\.json$' | grep -v '\.env\.example$'
(nenhuma linha; exit 1)
```

### T031 — Varredura de secrets (SC-008)

Padrão do quickstart §6: `(api[_-]?key|secret|password|token)\s*[:=]\s*["'][^"' ]{8,}`.
Só contagens e arquivos são registrados, nunca valores.

```text
# conteúdo atual
$ git grep -cIE '<padrão>' -- ':!pnpm-lock.yaml'
(nenhum arquivo; exit 1)

# histórico: linhas adicionadas em qualquer commit de qualquer ref (12 commits)
$ git log -p --all -- . ':!pnpm-lock.yaml' | grep -cE '^\+.*<padrão>'
0

# nomes de arquivos sensíveis em qualquer commit
$ git log --all --name-only --format= | sort -u | grep -Ei '<padrão de nomes do quickstart §6>' | grep -v '\.env\.example$'
(nenhuma linha; exit 1)
```

Resultado: 0 ocorrências no conteúdo e no histórico. Limitação: a busca só encontra o
formato `chave = "valor"`; não há varredura automatizada (ver `docs/security/README.md`).

### T032 — `pnpm audit --json` (após T027)

```text
$ pnpm audit --json   (exit 1)
metadata.vulnerabilities: {"info":0,"low":0,"moderate":2,"high":0,"critical":0}

GHSA-g3hv-75wg-m249  moderada  minimatch 10.2.6  (vulnerável >=7.0.0 <11.0.1; corrigido >=11.0.1)
GHSA-c859-jr93-m5j4  moderada  minimatch 10.2.6  (vulnerável >=7.4.0 <=11.0.7; corrigido >=11.0.8)
  caminhos (os dois advisories):
    packages__shared__eslint-config>eslint>minimatch
    packages__shared__eslint-config>@babel/eslint-parser>eslint>minimatch
    packages__shared__eslint-config>@eslint/js>eslint>minimatch
    packages__shared__eslint-config>eslint-config-prettier>eslint>minimatch
    packages__shared__eslint-config>eslint-plugin-turbo>eslint>minimatch
```

Divergência em relação a research.md §7: as ocorrências `zod` e `picomatch` sumiram com a
remoção dos presets (T025), como previsto. `cross-spawn` (crítica), `flatted` (altas) e
`@humanfs/node` também não aparecem: o lockfile recriado em T013 já resolveu
`cross-spawn@7.1.2`, `flatted@3.5.1` e `@humanfs/node@0.16.8`, fora das faixas vulneráveis.
Restavam só as duas moderadas de `minimatch`, vindas do `eslint` 10.9.1.

### T033 — Tratamento das ocorrências (research.md §7)

1. **Atualizar `eslint`.** Última 10.x estável no registro: `10.16.0` (dist-tag `latest`,
   publicada em 2026-11-27, ou seja, mais de 24 h antes e dentro de `minimumReleaseAge`).
   Ela depende de `minimatch ^11.0.5`. `@eslint/js` já está na última versão (`10.0.1`) e não
   mudou. Em `packages/shared/eslint-config/package.json`: `eslint` `10.9.1` → `10.16.0`
   (versão exata). Justificativa: segurança (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4).

   ```text
   $ pnpm install
   install-exit:0
   ```

   Mudanças no `pnpm-lock.yaml`: `eslint` 10.9.1 → 10.16.0; `minimatch` 10.2.6 → 11.0.10;
   `file-entry-cache` 8.0.0 → 11.1.5; `flat-cache` 4.0.1 → 6.1.23; `keyv` 4.5.4 → 5.6.0;
   entram `cacheable`, `@cacheable/memory`, `@cacheable/utils`, `@keyv/bigmap`,
   `@keyv/serialize`, `hashery`, `hookified` e `qified`; sai `json-buffer`. São
   transitivas do próprio `eslint` 10.16.0, sem dependência direta nova.

2. **Reauditar.**

   ```text
   $ pnpm audit --json   (exit 0)
   metadata.vulnerabilities: {"info":0,"low":0,"moderate":0,"high":0,"critical":0}
   ```

3. e 4. **`overrides` não são necessários**: não restou nenhuma ocorrência.

Regressão:

```text
$ ./node_modules/.bin/eslint --version        (em packages/shared/eslint-config)
v10.16.0
$ node --input-type=module -e 'await import("./base.js")'   → export `config` com 4 entradas
$ node scripts/check-boundaries.mjs
check-boundaries: 2 pacote(s) verificado(s), nenhuma violação.
$ rtk proxy pnpm lint      → lint-exit:0 (turbo: nenhuma tarefa, como antes)
$ node --test scripts/check-boundaries.test.mjs   → tests 12, pass 12, fail 0
$ pnpm test                → test-exit:0
```

**Resultado final**: 0 ocorrências de qualquer severidade em 2026-12-02. Risco residual:
nenhum conhecido. A auditoria é manual e pontual (sem CI), então advisories novos só
aparecem na próxima execução.

### T034 — Controles de supply chain

```text
$ for k in engineStrict saveExact minimumReleaseAge trustPolicy strictDepBuilds blockExoticSubdeps; do echo "$k=$(pnpm config get $k)"; done
engineStrict=true
saveExact=true
minimumReleaseAge=1440
trustPolicy=no-downgrade
strictDepBuilds=true
blockExoticSubdeps=true

$ pnpm install --frozen-lockfile
✓ Lockfile passes supply-chain policies
frozen-exit:0
```

O lockfile foi atualizado em T033 e por isso difere da HEAD (diferença esperada, ainda não
commitada). Depois da atualização, `pnpm install --frozen-lockfile` não altera mais nada:
o arquivo ficou idêntico à cópia salva logo após T033.

Build scripts de dependências:

```text
$ grep -n build node_modules/.modules.yaml
421:  "pendingBuilds": [],
$ rtk proxy pnpm ignored-builds
Automatically ignored builds during installation:
  Cannot identify as no node_modules found
```

Nenhum build pendente (`pendingBuilds: []`), nenhuma chave `ignoredBuilds` em
`.modules.yaml`, e a instalação passa com `strictDepBuilds: true`, que falharia se alguma
dependência tivesse build script sem liberação. A mensagem de `pnpm ignored-builds` no
pnpm 11.25.0 não indica pendência; ela foi registrada como saída real.

Caso negativo (spec US5, cenário 4), numa cópia temporária fora do repositório (diretório
temporário da sessão: `git archive` de `package.json`, `pnpm-workspace.yaml`, `.nvmrc` e
`packages/`, mais o `pnpm-lock.yaml` e o `package.json` do eslint-config atuais), com
`prettier` 3.9.6 → 3.9.5 no `package.json` da cópia:

```text
$ pnpm install --frozen-lockfile --offline
[ERR_PNPM_OUTDATED_LOCKFILE] Cannot install with "frozen-lockfile" because pnpm-lock.yaml is not up to date with <ROOT>/package.json
  Failure reason:
  specifiers in the lockfile don't match specifiers in package.json:
frozen-exit:1
```

A cópia foi apagada em seguida (`ls` confirmou a remoção).

### T035 — `docs/security/README.md` (FR-024)

Criado com:

- índice que aponta `SECURITY.md` como a política;
- tabela de controles do baseline (onde ficam e como verificar);
- limitações: sem varredura automatizada de secrets, sem CI, auditoria pontual, e
  `.gitignore` que não protege o que já foi versionado;
- estratégia de secrets por produto (`.env` por aplicação, `.env.example`, credenciais
  exclusivas por produto e ambiente) e menor privilégio;
- recomendação de ativar secret scanning, push protection e Dependabot alerts no GitHub;
- referências sem declaração de conformidade, com as versões confirmadas nos sites da OWASP
  em 2026-12-02: OWASP Top 10 **2025** (top10.owasp.org/2025, versão vigente), API Security
  Top 10 **2023**, ASVS **5.0.0** (estável, 30/05/2025). A versão do MASVS não pôde ser
  confirmada na leitura de mas.owasp.org, então fica para o plano do primeiro produto
  mobile. LGPD.

### T036 — Revisão do `SECURITY.md`

Correções (sem ampliar a política):

- "`.env*` está no `.gitignore`" → "`.env` e `.env.*` estão no `.gitignore`; só o
  `.env.example`, sem valores reais, é versionado". A frase anterior ficou inexata com a
  exceção `!.env.example` de T006;
- link para `docs/security/README.md` no parágrafo de abertura.

O arquivo já não passava no Prettier na HEAD. Com `prettier --write`, mudou só a formatação:
ênfase `*x*` → `_x_`, separador da tabela e linhas em branco antes das listas.

Ajuste relacionado: no `CLAUDE.md`, "`docs/security/` (ainda não criado)" agora é um link
para `docs/security/README.md`.

```text
$ pnpm exec prettier --check SECURITY.md CLAUDE.md docs/security/README.md
All matched files use Prettier code style!
```

### Checkpoint F

Controles aplicados e verificados: arquivos sensíveis ignorados, nenhum secret no
conteúdo nem no histórico, auditoria zerada após a atualização do `eslint`, configurações de
supply chain ativas, e lockfile congelado comprovado pelo caso negativo. As limitações
estão documentadas em `docs/security/README.md`.

## US6 — Documentar decisões técnicas (Phase 8; Fase G do plano)

### T037 — `docs/adr/README.md`

Formato com os 13 campos (título, status, data, contexto, decisão, alternativas,
justificativa, consequências, riscos, controles, forma de verificação, implicações de
segurança, referências), seção extra "Exceção à Constitution" para exceções, os 4 estados,
a regra "decisão aceita não é reescrita" (substituição por novo ADR), regra de numeração
(4 dígitos, sem reaproveitar números) e índice dos ADRs 0001–0004. Registra também que a
arquitetura progressiva não tem ADR (D2).

### T038–T041 — ADRs 0001–0004 (status "Proposto", 2026-12-02)

| ADR  | Conteúdo do plan.md, seção "ADRs"                                                                                                                                                                                                                                                                                                                   |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0001 | Alternativas Nx, só pnpm workspaces e multi-repo; seis tarefas; cache só local; telemetria e opt-out; limitações                                                                                                                                                                                                                                    |
| 0002 | Organização por produto; matriz; script próprio × `turbo boundaries` (experimental) × plugins; publicação independente; extração; limitações de T024; seção "Exceção à Constitution" com escopo, controle compensatório (`pnpm lint` local), prazo (antes do merge do primeiro produto) e aprovação (2026-12-02)                                    |
| 0003 | Node 24 × 26 × 22; pnpm 11 × 12; versões exatas; lockfile; as seis chaves do pnpm; atualização controlada; tratamento de vulnerabilidades; Babel × typescript-eslint; justificativa de cada dependência (SC-007); resultado da auditoria de T032–T033; exceções de `trustPolicy` (nenhuma); justificativa dos dois pacotes de configuração (FR-006) |
| 0004 | Secrets, configurações locais, supply chain, menor privilégio, limitações e controles futuros (CI, secret scanning, push protection, Dependabot)                                                                                                                                                                                                    |

Verificações feitas ao escrever:

- `turbo run --affected`, citado no ADR 0002 como caminho para identificar produtos
  afetados, está documentado sem marca de experimental em
  `node_modules/turbo/docs/reference/run.mdx` e `crafting-your-repository/constructing-ci.mdx`
  (2.11.13), ao contrário de `turbo boundaries`.
- O ADR 0003 registra as duas versões de pré-lançamento da árvore, pendência aberta em
  T013:

  ```text
  $ grep -E "^  '?[^ ]+@[0-9]+\.[0-9]+\.[0-9]+-[a-z][^:]*'?:$" pnpm-lock.yaml | sort -u
    '@jridgewell/gen-mapping@0.4.0-beta.0':   ← @babel/generator@8.1.4 (dist-tags: latest 0.3.13, beta 0.4.0-beta.0)
    gensync@1.0.0-beta.2:                     ← @babel/core@8.0.1 (dist-tag latest = 1.0.0-beta.2)
  ```

- A tabela de dependências do ADR 0003 confere com `pnpm ls -r --depth 0` (T027 mais a
  atualização do `eslint` em T033): 3 na raiz, 7 em `@nativcode/eslint-config`, 0 em
  `@nativcode/typescript-config`.

Conferência automática (script Node, sem dependências):

```text
links relativos quebrados em README.md, docs/security/README.md e docs/adr/*.md: 0
0001-monorepo-turborepo-pnpm.md               campos obrigatórios faltando: nenhum
0002-product-independence-and-boundaries.md   campos obrigatórios faltando: nenhum
0003-dependency-and-runtime-management.md     campos obrigatórios faltando: nenhum
0004-initial-security-baseline.md             campos obrigatórios faltando: nenhum
```

### T042 — README, seção "Documentação" (FR-017)

Tabela com Constitution, `specs/`, `docs/adr/`, `docs/security/`, `SECURITY.md` e
`CLAUDE.md`, e a convenção de `docs/design/`, `docs/engineering/`,
`docs/products/<produto>/` e `templates/`, criados só com o primeiro conteúdo real.

```text
$ pnpm exec prettier --check README.md docs/adr/*.md
All matched files use Prettier code style!

$ git diff a1ef592 -- .specify/memory/constitution.md | wc -l
0
```

### T043 — Aceite dos ADRs (SC-010)

O responsável pela NativCode revisou e aprovou explicitamente os ADRs 0001–0004 em
2026-12-02 (resposta "Aprovar os 4" à pergunta do agente). Mudanças:

- campo Status de cada ADR: "Proposto" → "Aceito (2026-12-02, aprovado pelo responsável
  pela NativCode)";
- índice em `docs/adr/README.md`: os 4 ADRs como "Aceito";
- ADR 0002, "Exceção à Constitution": "ainda segue para aceite (T043)" → "o ADR foi
  aceito na mesma data".

```text
$ grep -h '^- \*\*Status\*\*' docs/adr/000*.md
- **Status**: Aceito (2026-12-02, aprovado pelo responsável pela NativCode)   (×4)
```

### Checkpoint G

Decisões da fase registradas e aceitas em 4 ADRs; a partir do README, a seção
"Documentação" leva a `docs/adr/` e a `docs/security/`; Constitution sem diff.

## US7 — Evolução incremental (T044–T045)

### T044 — README, "Arquitetura progressiva"

Nova seção no `README.md`, entre "Estrutura do monorepo" e "Nomenclatura":

- tabela com os níveis A, B e C, um resumo de cada e onde fica na estrutura
  (`apps/<produto>/web`, `api` e `mobile`), com link para a Constitution, seção "Níveis de
  arquitetura", que continua sendo a definição;
- frase explícita: nenhum produto é obrigado a ter banco de dados, autenticação, API
  dedicada ou estado global, e subir de nível não é obrigatório;
- sem ADR próprio (decisão D2).

Correção junto: `CLAUDE.md` dizia que `docs/adr/` "ainda não [foi] criado"; agora aponta
para `docs/adr/README.md`.

### T045 — Dependências × "Fora do escopo" (SC-007, FR-025)

`pnpm ls -r --depth 0` (2026-12-02):

```text
nativcode-factory (raiz), devDependencies:
  prettier@3.9.6, turbo@2.11.13, typescript@7.0.2
@nativcode/eslint-config, devDependencies:
  @babel/core@8.0.1, @babel/eslint-parser@8.0.1, @babel/preset-typescript@8.0.1,
  @eslint/js@10.0.1, eslint@10.16.0, eslint-config-prettier@10.1.8,
  eslint-plugin-turbo@2.10.12
10 packages in 3 projects
```

As 10 dependências diretas são as da tabela do ADR 0003; nenhuma é de produção.

Busca na árvore completa (`pnpm ls -r --depth Infinity --parseable`, 168 linhas, e nos 153
diretórios de `node_modules/.pnpm`) pelos pacotes das categorias fora do escopo: Next.js,
NestJS, React, React Native/Expo, Prisma, Drizzle, drivers de banco (`pg`, `postgres`,
`mysql`, `sqlite`, `mongodb`), Redis/BullMQ, TanStack, Zustand/Redux, Zod,
`react-hook-form`, autenticação (`next-auth`, `@auth/*`, `better-auth`, `passport`),
pagamentos (Stripe), Tailwind/Radix, Vitest, Jest e Playwright.

Resultado: **nenhuma ocorrência**, nem direta nem transitiva. FR-025 e SC-007 atendidos.

### Checkpoint G (US7, complemento)

O README descreve o destino de cada nível, e nenhuma dependência fora do escopo está
instalada.

## Fase H — Validação e encerramento (Final Phase)

### T046 — Formatação

`pnpm format:check` falhava em 5 arquivos já existentes: `plan.md`, `quickstart.md`,
`research.md`, `spec.md` e `tasks.md` (todos em `specs/001-factory-foundation/`). Depois de
`pnpm format`, a diff por palavra mostra só mudanças de formatação:

- separadores de tabela alinhados (`|---|` → `| --- |`);
- ênfase `*texto*` → `_texto_`;
- marcadores de tarefa `[X]` → `[x]` em `tasks.md` (o Spec Kit aceita os dois).

```text
$ pnpm format:check
Checking formatting...
All matched files use Prettier code style!
exit 0
```

### T047 — Quickstart §1–§8 (2026-12-02, Node 24.23.0, repositório de trabalho)

| §   | Comando                                                                         | Resultado real                                                                      |
| --- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 1   | `node -v` · `pnpm -v` · `turbo --version` · `tsc -v` · `git --version`          | `v24.23.0` · `11.25.0` · `2.11.13` · `Version 7.0.2` · `2.54.0`                     |
| 2   | `pnpm install --frozen-lockfile`                                                | exit 0, `Already up to date`; `pnpm-lock.yaml` inalterado                           |
| 3   | `pnpm ls -r --depth -1`                                                         | raiz, `@nativcode/eslint-config`, `@nativcode/typescript-config`; nenhuma aplicação |
| 4   | `pnpm lint`, `typecheck`, `test`, `build`, `clean`, `format:check`              | exit 0 em todos; `pnpm test`: `tests 12 · pass 12 · fail 0`                         |
| 4   | `turbo run build lint typecheck test --dry=json`                                | exit 0                                                                              |
| 4   | `turbo run lint --filter=@nativcode/eslint-config`                              | exit 0                                                                              |
| 4   | `pnpm dev`                                                                      | exit 0, `0 successful, 0 total` (sem aplicações)                                    |
| 4   | `git status` depois de `pnpm clean`                                             | nenhum arquivo versionado removido (só as alterações da T046 em `specs/`)           |
| 5   | `node --test scripts/check-boundaries.test.mjs`                                 | 12 ✔ (10 rejeições, 2 aceitações)                                                   |
| 6   | `pnpm audit --audit-level high`                                                 | `No known vulnerabilities found`, exit 0                                            |
| 6   | `git ls-files` (arquivos sensíveis) · `git grep` (secrets)                      | nenhuma saída (exit 1)                                                              |
| 6   | `git check-ignore` nos 6 exemplos · `.env.example`                              | 6 × `ignored`; `ok: .env.example versionável`                                       |
| 7   | `git diff --exit-code a1ef592 -- .specify/memory/constitution.md`               | exit 0 (sem diff)                                                                   |
| 7   | `git diff --exit-code --stat a1ef592 -- .specify .claude/skills`                | exit 0 (sem diff)                                                                   |
| 7   | `ls docs/adr` · `test ! -e apps`                                                | `README.md` + `0001`–`0004` · `ok: sem aplicações` (nem `packages/products`)        |
| 7   | `pnpm ls -r --depth 0`                                                          | as 10 dependências do ADR 0003 (ver T045)                                           |
| 8   | `git grep -nE '/Users/\|/home/\|[A-Z]:\\\\' -- ':!specs/**' ':!pnpm-lock.yaml'` | nenhuma saída (exit 1)                                                              |

Observações:

- Os `git diff` e `git grep` foram repetidos com `rtk proxy` e `--exit-code`, porque o hook
  RTK da sessão reescreve esses comandos e altera a saída.
- `quickstart.md` corrigido: o cabeçalho dizia que nada tinha sido executado, e a lista de
  casos do §5 não batia com os 12 testes reais (faltavam "aplicação → aplicação" e "nome
  fora do escopo"; "repositório real" é verificado pelo script em `pnpm lint`, não por um
  teste).

### T048 — Clone limpo (commit `932c2bd`, autorizado e publicado)

`git clone --branch 001-factory-foundation` do repositório local para um diretório
temporário fora do repositório (scratchpad da sessão), com Node 24.23.0:

| Passo                            | Exit | Tempo | Saída relevante                                             |
| -------------------------------- | ---- | ----- | ----------------------------------------------------------- |
| `pnpm install --frozen-lockfile` | 0    | 1 s   | `+ prettier 3.9.6`, `+ turbo 2.11.13`, `+ typescript 7.0.2` |
| `pnpm lint`                      | 0    | 1 s   | fronteiras sem violação; `0 successful, 0 total`            |
| `pnpm test`                      | 0    | 1 s   | `tests 12 · pass 12 · fail 0`                               |
| `pnpm build`                     | 0    | 0 s   | `0 successful, 0 total`                                     |

Total, do clone ao build: **3 s**. Depois de tudo, `git status --porcelain` vazio
(lockfile inalterado).

- **SC-001**: atendido nesta medição (instalação sem erros em clone limpo).
- **Medição do agente**, que já conhece o repositório, com o store do pnpm já populado
  (downloads excluídos, como pede o SC). Não substitui o SC-005.
- **SC-005 permanece pendente** até uma pessoa sem conhecimento prévio repetir o processo
  só com o README (ver T050).
- O diretório temporário foi apagado depois; nenhuma operação destrutiva no repositório de
  trabalho.

#### SC-009 — produto mínimo descartável (pendente desde a T023)

Em outro clone limpo e descartável, foi criado `apps/demo/web` (`@nativcode/demo-web`,
3 arquivos, sem dependências, scripts `lint`, `typecheck`, `test` e `build` com `node`):

```text
$ git status --porcelain --untracked-files=all
?? apps/demo/web/package.json
?? apps/demo/web/src/index.js
?? apps/demo/web/src/index.test.js

$ node scripts/check-boundaries.mjs
check-boundaries: 3 pacote(s) verificado(s), nenhuma violação.

$ turbo run <lint|typecheck|test|build> --filter=@nativcode/demo-web
4 × exit 0, Tasks: 1 successful, 1 total
grafo de build (--dry=json): só @nativcode/demo-web

$ pnpm install
exit 0; git diff --stat: pnpm-lock.yaml | 2 ++
```

Resultado: criar o produto altera **0 arquivos** fora do diretório dele, e as tarefas rodam
isoladas. O `pnpm install` seguinte acrescenta 2 linhas ao lockfile (a entrada do novo
pacote em `importers`). Esse arquivo é gerado pelo pnpm, não editado à mão, e é
versionado junto com o produto. SC-009 atendido, com essa ressalva registrada. O clone foi
apagado.

### T049 — Governança

**Spec Kit e Constitution** (SC-004, FR-009): `git diff --exit-code a1ef592` sem diff em
`.specify/memory/constitution.md`, `.specify` e `.claude/skills` (T047 §7).

**Caminhos absolutos** (NFR-017): `git grep` do quickstart §8 sem resultados.

**FR-023** (sem serviços, contas, tokens nem integrações):

```text
$ grep -n remoteCache turbo.json            → nenhuma ocorrência (exit 1)
$ ls -a .turbo                              → só cache/ (local, ignorado pelo Git)
$ git ls-files | grep -i '\.turbo/'         → nenhuma saída (nenhum .turbo/config.json versionado)
$ ps aux | grep -iE 'turbo.*daemon'         → nenhum processo
```

Nenhum script abre porta ou inicia processo persistente (`dev` não tem tarefas). Tokens e
credenciais: varredura da T031 e T047 §6 sem resultados.

**FR × evidência**

| Requisito | Evidência                                                                                          |
| --------- | -------------------------------------------------------------------------------------------------- |
| FR-001    | Histórico preservado: 15 commits desde `643e727` (create-turbo); nenhum rebase ou reescrita        |
| FR-002    | Workspace único na raiz: `pnpm-workspace.yaml` (T011); `pnpm ls -r --depth -1` (T047 §3)           |
| FR-003    | Globs `apps/*/*` e `packages/products/*/*` (T011); produto descartável reconhecido (T048, SC-009)  |
| FR-004    | Localizações documentadas no README, "Estrutura do monorepo" (T024)                                |
| FR-005    | Tarefas na raiz e com `--filter` (T018, T047 §4, T048 SC-009)                                      |
| FR-006    | Seis tarefas no `turbo.json` + `format`/`format:check` (T016, T017)                                |
| FR-007    | ADR 0003; configurações do pnpm conferidas (T034)                                                  |
| FR-008    | README (T014, T024, T029, T042, T044)                                                              |
| FR-009    | Constitution sem diff (T047 §7)                                                                    |
| FR-010    | `docs/adr/README.md` e ADRs 0001–0004 aceitos (T037–T043)                                          |
| FR-011    | `turbo.json` por pacote com `extends: ["//"]`, `.env` por aplicação (README, T024)                 |
| FR-012    | Estrutura comporta `templates/` sem reorganização (README, "Documentação"); nenhum template criado |
| FR-013    | `scripts/check-boundaries.mjs` em `pnpm lint`, 12 testes (T021–T023); ADR 0002                     |
| FR-014    | Nenhuma tarefa de publicação comum no `turbo.json`; tarefas por pacote (T048, SC-009)              |
| FR-015    | DevTrack não é dependência nem diretório; só citado no `SECURITY.md` como fora do repositório      |
| FR-016    | Presets web/React removidos (T025, T026); 10 dependências justificadas no ADR 0003                 |
| FR-017    | Só `docs/adr/` e `docs/security/` criados; demais locais como convenção no README (T042)           |
| FR-018    | Todas as tarefas com exit 0 sem produtos (T018, T047 §4)                                           |
| FR-019    | `pnpm clean` sem remover versionados (T018, T047 §4)                                               |
| FR-020    | Lockfile versionado; `--frozen-lockfile` passa e falha quando diverge (T034, T048)                 |
| FR-021    | `.gitignore` eficaz em qualquer nível; `.env.example` versionável (T030, T047 §6)                  |
| FR-022    | `.env` por aplicação, nenhum na raiz (README "Configuração por produto"; ADR 0004)                 |
| FR-023    | Verificações acima                                                                                 |
| FR-024    | `docs/security/README.md`, referenciado pelo `SECURITY.md` (T035, T036)                            |
| FR-025    | Nenhuma dependência fora do escopo, direta ou transitiva (T045)                                    |

**SC × evidência**

| Critério | Situação                                                                                    |
| -------- | ------------------------------------------------------------------------------------------- |
| SC-001   | Atendido: clone limpo, instalação sem erros (T048)                                          |
| SC-002   | Atendido: 3 projetos reconhecidos; pacote fora das localizações é rejeitado (T022, T047 §3) |
| SC-003   | Atendido: todas as tarefas com exit 0, na raiz e filtradas (T018, T047 §4)                  |
| SC-004   | Atendido: Constitution sem diff (T047 §7)                                                   |
| SC-005   | **Pendente**: falta a reprodução por pessoa sem conhecimento prévio (T050)                  |
| SC-006   | Atendido: sem `apps/`, sem exemplos (T015, T047 §7)                                         |
| SC-007   | Atendido: 10 dependências justificadas, 0 fora do escopo (T045, ADR 0003)                   |
| SC-008   | Atendido: 0 secrets no conteúdo e no histórico (T031, T047 §6)                              |
| SC-009   | Atendido, com a ressalva do lockfile gerado (T048)                                          |
| SC-010   | Atendido: ADRs 0001–0004 aceitos em 2026-12-02 (T043)                                       |

**Definition of Done da Constitution**

| Item                                                             | Situação                                                                                          |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Dor principal resolvida e critérios de aceitação atendidos       | Atendido, salvo SC-005 (pendente, T050)                                                           |
| Escopo mínimo preservado e dependências justificadas             | Atendido (T045, ADR 0003)                                                                         |
| Identidade própria e fluxo principal responsivo e acessível      | **N/A**: a fundação não tem produto nem interface                                                 |
| Regras críticas e casos limite testados                          | Atendido: 12 testes do script de fronteiras; caso negativo do lockfile (T034) e do Node 22 (T015) |
| Lint, typecheck, testes e build aprovados                        | Atendido (T047 §4, T048)                                                                          |
| Controles de segurança verificados; riscos bloqueadores tratados | Atendido: audit sem ocorrências, sem secrets (T030–T034)                                          |
| Dados, credenciais e dependências isolados                       | Atendido: sem dados nem credenciais; `.env` por aplicação; isolamento de `node_modules` do pnpm   |
| ADRs e instruções de execução atualizados                        | Atendido: ADRs 0001–0004, README, CLAUDE.md, quickstart                                           |
| Publicação e rollback independentes verificados                  | **N/A**: não há produto publicável; a fundação não é publicada nem implantada                     |
| Métricas mínimas e hipótese comercial                            | **N/A**: a fundação não é produto comercial; cada produto as define na própria spec               |
| Smoke test em produção                                           | **N/A**: não há publicação nem ambiente de produção                                               |

### T050 — Pendências e limitações

| Pendência                                                  | Motivo                                                | Evidência disponível                                                                  | Condição para validar                                                                   |
| ---------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| NFR-016 em Linux e Windows                                 | Só há macOS disponível; não existe CI                 | `.gitattributes` com `eol=lf` (T007); scripts só com Node, sem shell; §8 sem caminhos | Rodar quickstart §1–§4 em Linux e Windows, no CI da spec de CI                          |
| Exceção do ADR 0002 (fronteiras e produtos afetados no CI) | Não há CI nesta fase                                  | `pnpm lint` local inclui a verificação (controle compensatório)                       | **Antes do merge do primeiro produto**: CI com `pnpm lint` e `turbo run --affected`     |
| SC-005                                                     | Exige pessoa sem conhecimento prévio do repositório   | Medição do agente: 3 s do clone ao build (T048)                                       | Uma pessoa nova segue só o README, de um clone limpo, em até 15 min (sem downloads)     |
| `pnpm dev` sem aplicações                                  | Não existe aplicação; `dev` termina com 0 tarefas     | exit 0 (T018, T047 §4)                                                                | Primeiro produto com servidor de desenvolvimento declarado                              |
| Risco residual de auditoria                                | `pnpm audit` reflete o banco de advisories do momento | 0 ocorrências em 2026-12-02 (T033, T047 §6)                                           | Repetir antes de cada publicação e em cada mudança de dependência; no CI quando existir |
| Status de aceitação dos ADRs                               | —                                                     | 0001–0004 **aceitos** em 2026-12-02 pelo responsável (T043)                           | Nenhuma; mudanças futuras exigem novo ADR que os substitua                              |

### Checkpoint H

Fundação validada: quickstart §1–§8 e clone limpo com exit 0, governança conferida, e
cada FR e SC com evidência. Pendências documentadas na T050: SC-005 (pessoa nova), NFR-016
fora do macOS e CI antes do primeiro produto.
