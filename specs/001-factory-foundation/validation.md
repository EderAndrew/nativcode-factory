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

| Ferramenta | Esperado (research.md §2–§5) | Encontrado | Status |
|---|---|---|---|
| Node | 24.x | `v24.23.0` (após `nvm use 24`) | OK |
| pnpm | 11.25.0 | `11.25.0` | OK |
| Turborepo | 2.11.13 | `2.11.13` | OK |
| TypeScript | 7.0.2 | `7.0.2` | OK |
| Git | — | `2.54.0` | OK |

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

| Arquivo | Estado encontrado | Ação prevista (tarefa) |
|---|---|---|
| `package.json` | `turbo: ^2.11.13` (intervalo); `typescript 7.0.2` e `prettier 3.9.6` exatos; `engines.node: ">=24"`; scripts `build`, `dev`, `lint`, `format`, `check-types` | Alterar (T009, T017, T023) |
| `pnpm-workspace.yaml` | só os globs `apps/*/*`, `packages/shared/*`, `packages/products/*/*`; nenhuma configuração | Alterar (T011) |
| `turbo.json` | `ui: tui`; `build` com `inputs .env*` e `outputs .next/**`; `lint` com `^lint`; `check-types` com `^check-types`; `dev` | Reescrever (T016) |
| `.gitignore` | `.env`, `.env.local`, `.env.development.local`, `.env.test.local`, `.env.production.local`, `*.pem`, `.claude/settings.local.json`, `.turbo`, `node_modules`, saídas de build, logs | Ampliar (T006) |
| `.npmrc` | vazio (0 bytes) | Remover (T012) |
| `packages/shared/eslint-config/` | `base.js` (com `onlyWarn`), `next.js`, `react-internal.js`, `README.md`, `package.json` com exports `./base`, `./next-js`, `./react-internal` e 11 devDependencies (inclui `@next/eslint-plugin-next`, `eslint-plugin-react-hooks`, `globals`, `eslint-plugin-only-warn`) | Limpar (T025) |
| `packages/shared/typescript-config/` | `base.json` (`lib` com `DOM`/`DOM.Iterable`, `declaration`, `declarationMap`), `nextjs.json`, `react-library.json`, `package.json` | Limpar (T026) |
| `.nvmrc`, `.gitattributes` | ausentes | Criar (T007, T008) |
| `apps/`, `packages/products/`, `docs/` | ausentes | `apps/` e `packages/products/` não são criados; `docs/` em T035/T037 |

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

| Necessidade | Chave | Fonte | Default documentado |
|---|---|---|---|
| Engines estrito | `engineStrict` | <https://pnpm.io/11.x/settings/cli#enginestrict> | `false` |
| Versão exata | `saveExact` | <https://pnpm.io/11.x/settings/other#saveprefix> | `false` |
| Idade mínima | `minimumReleaseAge` (minutos) | <https://pnpm.io/11.x/settings/dependency-resolution#minimumreleaseage> | `1440` |
| Política de confiança | `trustPolicy` (`no-downgrade` \| `off`) | <https://pnpm.io/11.x/settings/dependency-resolution#trustpolicy> | `off` |
| Build scripts | `strictDepBuilds` | <https://pnpm.io/11.x/settings/build#strictdepbuilds> | `true` |
| Fontes exóticas | `blockExoticSubdeps` | <https://pnpm.io/11.x/settings/dependency-resolution#blockexoticsubdeps> | `true` |
| Escopo do `.npmrc` | — | <https://pnpm.io/11.x/settings> ("Only auth, registry, TLS, proxy, and `local-address` settings are read from `.npmrc` files.") | — |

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

  | Pacote | Trazido por |
  |---|---|
  | `@humanfs/types@0.15.0` | `@humanfs/core@0.19.2` ← `eslint@10.9.1` |
  | `@isaacs/nonrecursive-glob-match@1.1.0` | `minimatch@11.0.10` ← `@eslint/config-array` ← `eslint` |
  | `verkit@0.5.0` | `@babel/helper-compilation-targets@8.0.7` ← `@babel/core@8.0.1` |
  | `flru@1.0.2` | `@babel/helper-compilation-targets@8.0.7` ← `@babel/core@8.0.1` |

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
