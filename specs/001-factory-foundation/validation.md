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
