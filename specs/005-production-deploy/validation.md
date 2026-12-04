# Validação — 005 Publicação em produção e deploy contínuo

Registro da saída real de cada verificação de `tasks.md`. Caminhos absolutos da máquina
local foram substituídos por caminhos relativos à raiz do repositório. Nenhum segredo,
endereço do servidor, chave, destino do contato ou dado pessoal é registrado.

- **Data de início**: 2026-12-04
- **Branch**: `005-production-deploy`
- **Commit base**: `ec3e758` (main); `7863896` (spec, plano, tarefas e ADR 0008) é o HEAD
  no início da implementação. A branch contém os commits da 004, ainda fora da `main`.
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

### T001 — ADR 0008 aceito

O responsável aceitou o ADR 0008 em 2026-12-04 (resposta "Aceito" à pergunta de aceite,
com o resumo da decisão). Status atualizado em `docs/adr/0008-production-deploy.md` e no
índice `docs/adr/README.md`.

### T002 — Este arquivo

Criado em 2026-12-04 com o cabeçalho acima.

### T003 — Testes de `infra/` no `pnpm test`

`package.json` da raiz:

```json
"test": "node --test scripts/check-boundaries.test.mjs && node --test \"infra/**/*.test.mjs\" && turbo run test"
```

Sem nenhum arquivo em `infra/`, o padrão não falha:

```text
$ node --test "infra/**/*.test.mjs"
ℹ tests 0
ℹ pass 0
ℹ fail 0
(exit 0)
```

`pnpm test` completo (exit 0):

```text
ℹ tests 14   ℹ pass 14   ℹ fail 0      # scripts/check-boundaries.test.mjs
ℹ tests 0    ℹ pass 0    ℹ fail 0      # infra/**/*.test.mjs (nenhum ainda)
@nativcode/site-web:test:       Test Files 5 passed (5)   Tests 44 passed (44)
@nativcode/precifica-web:test:  Test Files 4 passed (4)   Tests 177 passed (177)
@nativcode/site-api:test:       Test Files 7 passed (7)   Tests 83 passed (83)
 Tasks:    3 successful, 3 total
```

**Achado (afeta T006 e o caminho manual T015)**: a primeira execução de `pnpm test`
falhou com `ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`: a verificação de dependências do
pnpm tentou rodar `pnpm install --prod`. Causa: o teste de
`pnpm --filter @nativcode/site-api deploy --prod --legacy` feito no plano (research §6)
gravou `"dev": false` em `node_modules/.pnpm-workspace-state-v1.json` do workspace.
Correção: `pnpm install --frozen-lockfile` (estado volta a `"dev": true`; nada mudou no
lockfile nem no git). Consequência: depois de todo `pnpm deploy --prod` local, rodar
`pnpm install --frozen-lockfile`. Na CI o empacotamento é a última etapa do job
`verificar`, depois dos testes, então não é afetado.
