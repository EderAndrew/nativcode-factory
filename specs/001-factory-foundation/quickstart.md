# Quickstart / Validação — 001 Factory Foundation

Guia para reproduzir o ambiente e validar a fundação **após a implementação**. Os resultados
esperados descrevem o estado-alvo do [plan.md](plan.md). A execução completa de 2026-12-02
está registrada em [validation.md](validation.md) (T047 e T048).

## Pré-requisitos

- Git ≥ 2.40.
- Node.js **24 LTS** (`.nvmrc`). Com nvm: `nvm install && nvm use`; com fnm: `fnm use`.
- pnpm **11.25.0**, via Corepack (`corepack enable`) ou instalação própria; a versão vem de
  `packageManager`.
- Nenhuma credencial, token ou privilégio de administrador é necessário.
- Opcional (privacidade): `pnpm exec turbo telemetry disable`.

## 1. Ambiente

```sh
node -v            # esperado: v24.x
pnpm -v            # esperado: 11.25.0
pnpm exec turbo --version   # esperado: 2.11.13 (após o passo 2)
pnpm exec tsc -v            # esperado: Version 7.0.2 (após o passo 2)
```

## 2. Instalação reprodutível (SC-001, SC-005)

```sh
git clone <repo> && cd nativcode-factory
pnpm install --frozen-lockfile
```

Esperado: conclui sem erros e sem alterar `pnpm-lock.yaml` (`git status` limpo). Com Node
fora de `>=24 <25`, a instalação **falha** indicando a versão exigida. Meça o tempo total,
excluindo downloads (meta: ≤ 15 min).

## 3. Workspace (SC-002)

```sh
pnpm ls -r --depth -1
```

Esperado: raiz, `@nativcode/eslint-config` e `@nativcode/typescript-config`; nenhuma
aplicação.

## 4. Tarefas padronizadas (SC-003, FR-018)

```sh
pnpm lint          # fronteiras + turbo run lint
pnpm typecheck
pnpm test          # node --test scripts/check-boundaries.test.mjs + turbo run test
pnpm build
pnpm clean
pnpm format:check
pnpm exec turbo run build lint typecheck test --dry=json > /dev/null   # config interpretada
pnpm exec turbo run lint --filter=@nativcode/eslint-config             # execução seletiva
```

Esperado: todos terminam com código 0, mesmo sem aplicações. `pnpm test` mostra os testes do
script de fronteiras passando. Depois de `pnpm clean`, `git status` não mostra arquivos
versionados removidos. `pnpm dev` termina sem tarefas a executar (não há aplicações) — a
execução de servidores é **pendente** até o primeiro produto.

## 5. Fronteiras entre produtos (FR-013, SC-009)

Coberto pelos testes de `scripts/check-boundaries.test.mjs`, que criam produtos fictícios em
diretório temporário (nada é versionado). São 12 casos:

- rejeitados (10): aplicação → módulo de outro produto, aplicação → aplicação, módulo →
  aplicação, shared → produto, dependência interna sem `workspace:`, ciclo, import relativo
  para fora do pacote, `package.json` fora das localizações válidas, nome duplicado e nome
  fora do escopo `@nativcode/`;
- aceitos (2): dois produtos válidos e independentes; aplicação → shared e aplicação →
  próprio módulo.

O repositório real é verificado pelo próprio script, executado em `pnpm lint`.

## 6. Segurança (SC-008, FR-020, FR-021)

```sh
pnpm audit --audit-level high
git ls-files | grep -Ei '(^|/)\.env($|\.)|\.pem$|\.key$|\.p12$|\.pfx$|settings\.local\.json$' | grep -v '\.env\.example$'
git grep -nIE '(api[_-]?key|secret|password|token)\s*[:=]\s*["'\''][^"'\'' ]{8,}' -- ':!pnpm-lock.yaml'
for f in .env .env.production apps/x/web/.env.staging id.key cert.p12 .claude/settings.local.json; do git check-ignore -q "$f" && echo "ignored: $f" || echo "NOT IGNORED: $f"; done
git check-ignore -q .env.example && echo "PROBLEMA: .env.example ignorado" || echo "ok: .env.example versionável"
```

Esperado: audit sem crítica/alta, ou com cada ocorrência restante documentada no ADR 0003;
as buscas em `git ls-files` e `git grep` não retornam nada; todos os arquivos de exemplo
aparecem como `ignored`.

## 7. Governança (SC-004, SC-006, SC-007, SC-010)

```sh
git diff a1ef592 -- .specify/memory/constitution.md   # esperado: vazio
git diff a1ef592 --stat -- .specify .claude/skills    # esperado: vazio (Spec Kit preservado)
ls docs/adr                                           # esperado: README + 0001..0004
test ! -e apps && echo "ok: sem aplicações"
pnpm ls -r --depth 0                                  # comparar com justificativas do ADR 0003
```

## 8. Portabilidade (NFR-016, NFR-017)

```sh
git grep -nE '/Users/|/home/|[A-Z]:\\\\' -- ':!specs/**' ':!pnpm-lock.yaml'   # esperado: vazio
```

Linux e Windows: **pendente** até a spec de CI.

## Problemas comuns

| Sintoma                                                | Causa provável                                   | Solução                                                                                         |
| ------------------------------------------------------ | ------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `Unsupported engine` / instalação recusada             | Node ≠ 24                                        | `nvm install && nvm use` (lê `.nvmrc`)                                                          |
| `ERR_PNPM_FROZEN_LOCKFILE...` / lockfile desatualizado | `package.json` alterado sem atualizar o lockfile | `pnpm install` local, revisar e versionar o lockfile                                            |
| Instalação recusa versão recém-publicada               | `minimumReleaseAge` (24 h)                       | Aguardar ou fixar a versão anterior                                                             |
| Falha por `trustPolicy`                                | Pacote perdeu evidência de publicação confiável  | Investigar; exceção só via `trustPolicyExclude` registrada no ADR 0003                          |
| Falha por build script não permitido                   | `strictDepBuilds`                                | Avaliar o pacote; liberar em `allowBuilds` com justificativa                                    |
| `pnpm lint` acusa violação de fronteira                | Dependência ou import entre produtos             | Mover o código para `packages/shared/*` (se genérico) ou duplicar localmente                    |
| `TS18003: No inputs were found`                        | `tsc` executado sem fontes                       | Esperado na raiz; `typecheck` só roda em pacotes com código                                     |
| Pacote novo não aparece no workspace                   | Profundidade de diretório errada                 | Usar `apps/<produto>/<app>`, `packages/products/<produto>/<modulo>` ou `packages/shared/<nome>` |
