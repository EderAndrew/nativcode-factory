# Implementation Plan: Publicação em produção e deploy contínuo

**Branch**: `005-production-deploy` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/005-production-deploy/spec.md`

## Summary

A cada push na `main`, um workflow do **GitHub Actions** roda auditoria de dependências,
lint, typecheck, testes, build e E2E, empacota as unidades (`site`, `site-api`,
`precifica`) em `tar.gz` com SHA-256 e publica no **VPS Hostinger** as que mudaram desde a
versão no ar, por **um único comando SSH forçado** (`publicar.mjs`, conta `nativcode` sem privilégios).
No servidor, cada versão fica em `releases/<commit>/` e entra no ar pela troca atômica do
link `current`; o Nginx serve os dois apps estáticos e o **pm2 da própria conta** roda só
o serviço de envio, com Node 24 próprio, sem tocar no outro sistema. Um **smoke test** de
fora confere endereços, HTTPS e cabeçalhos e, se falhar, reverte. A **CSP** vai em cada
HTML como `<meta>` com os hashes dos scripts inline do build (ferramenta
`@nativcode/shared-csp-estatica`), e o Nginx acrescenta os cabeçalhos fixos. Detalhes em
[research.md](research.md); decisão no [ADR 0008](../../docs/adr/0008-production-deploy.md)
(proposto).

## Technical Context

**Language/Version**: Node.js 24 LTS (`.nvmrc`) na CI e no servidor; scripts de infra em
JavaScript (`.mjs`) sem dependências; YAML do GitHub Actions; configuração do Nginx; o
`levantamento.sh` em bash.

**Primary Dependencies**:

| Item                             | Onde                        | Versão           | Justificativa                                           |
| -------------------------------- | --------------------------- | ---------------- | ------------------------------------------------------- |
| `actions/checkout`               | workflow                    | v7.0.1 (por SHA) | Checkout com histórico para comparar com o no ar        |
| `actions/setup-node`             | workflow                    | v7.2.0 (por SHA) | Node 24 da `.nvmrc`                                     |
| `pnpm/action-setup`              | workflow                    | v6.1.1 (por SHA) | pnpm do `packageManager`                                |
| `actions/upload-artifact`        | workflow                    | v7.0.2 (por SHA) | Pacotes entre jobs                                      |
| `actions/download-artifact`      | workflow                    | v8.0.2 (por SHA) | Idem                                                    |
| pm2                              | servidor (`/opt/nativcode`) | 7.1.3            | Pedido do responsável; 7.1.4 dentro das 24 h (ADR 0003) |
| Node.js                          | servidor (`/opt/nativcode`) | 24.x LTS         | Mesmo runtime do projeto                                |
| `@nativcode/shared-csp-estatica` | apps web (dev)              | `workspace:*`    | CSP por hash no build (research §8)                     |

Nenhuma dependência nova de produção nos apps. O pacote compartilhado não tem
dependências de terceiros (só `node:` e Vitest em dev, mesma versão do site). Nada de
ações de terceiros fora de `actions/*` e `pnpm/*`. SHAs e a regra das 24 h conferidos na
implementação.

**Storage**: nenhum banco. Arquivos no servidor (versões, link, `historico.log`).

**Testing**: `node:test` para `publicar.mjs`, `precisa-publicar.mjs`, `empacotar.mjs` e `smoke.mjs` (no
`pnpm test` da raiz); Vitest para `csp-estatica`; E2E dos dois apps com detecção de
violação de CSP; `shellcheck` do `levantamento.sh` na CI; cenários manuais em produção
(quickstart §2).

**Target Platform**: runner `ubuntu-24.04` do GitHub; VPS Hostinger KVM 2 (Linux,
distribuição **a conferir no levantamento**), Nginx e pm2 já usados pelo outro sistema.

**Project Type**: infraestrutura de publicação (CI/CD + configuração de servidor) para
dois apps estáticos e um serviço Node.

**Performance Goals**: merge → no ar ≤ 20 min (NFR-001); troca e rollback ≤ 1 min
(NFR-002); reinício do serviço ≤ 10 s (NFR-003).

**Constraints**: o servidor não compila nem instala (FR-007); a publicação não altera
Nginx, certificados nem processos de outros usuários (FR-019, FR-026); nenhum segredo em
log ou repositório (NFR-005); CSP sem `unsafe-inline` em scripts (FR-021).

**Scale/Scope**: 3 unidades publicáveis, 2 domínios, 1 workflow, 1 programa no servidor,
3 arquivos de Nginx, 1 pacote compartilhado pequeno; poucas publicações por semana.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio / regra                                  | Situação        | Evidência no plano                                                                                                                                                     |
| -------------------------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Simplicidade                                    | ✅              | Sem containers, staging, CDN; um workflow; um programa no servidor; SSH em vez de agentes                                                                              |
| II. Independência (INEGOCIÁVEL)                    | ✅              | Cada unidade publica e reverte sozinha (versões, link e histórico por unidade); `csp-estatica` não depende de app                                                      |
| III. Engenharia pragmática                         | ✅              | Ferramentas do próprio Node; Nginx e pm2 já existentes                                                                                                                 |
| IV. Spec-driven                                    | ✅              | Spec 005 → plano → tarefas; mudança do `verify:release` explícita                                                                                                      |
| V. Segurança e privacidade (INEGOCIÁVEL)           | ✅ com registro | Menor privilégio (comando forçado), HTTPS, HSTS, CSP por hash, segredos no ambiente protegido; ameaças em research §18                                                 |
| VI. Design centrado no usuário                     | ✅ n/a          | Sem mudança de interface; CSP testada nos E2E para não quebrar nada visível                                                                                            |
| VII. Lint/typecheck/testes/build antes de publicar | ✅              | Job `verificar` obrigatório, com `pnpm audit --prod --audit-level high` (sem vulnerabilidade alta ou crítica); publicação depende dele; o caminho manual exige o mesmo |
| VII. CI identifica produtos afetados               | ✅ resolvido    | `precisa-publicar.mjs` contra a versão no ar, com dependências `workspace:` e raiz (research §2); pendência das specs 002–004 fechada                                  |
| VII. Deploys permitem rollback                     | ✅              | Automático (smoke), manual pelo workflow e no servidor (research §13)                                                                                                  |
| VIII. Experimentação comercial                     | ✅              | Hipótese e métrica (tempo merge → no ar, publicações sem intervenção) do histórico da CI                                                                               |
| Stack: catálogo e necessidade atual                | ✅              | GitHub Actions está no catálogo (CI/CD); pm2 e Nginx são do servidor existente; nenhuma dependência nova de produção                                                   |
| Monorepo: estrutura                                | ⚠️ registrado   | Nova pasta raiz `infra/` (não é pacote) e `.github/`; novo `packages/shared/csp-estatica` com 2 consumidores. ADR 0008                                                 |
| ADRs                                               | ⏳ proposto     | ADR 0008 (deploy) proposto; implementação só depois de aceito                                                                                                          |
| DoD (publicação, rollback, smoke em produção)      | ⏳              | Cenários do quickstart §2, registrados em `validation.md`                                                                                                              |
| Autorização para ações no servidor                 | ⏳ responsável  | Preparação feita pelo responsável; a CI só publica depois dela                                                                                                         |

**Resultado do gate (antes da Fase 0)**: aprovado, condicionado à aceitação do ADR 0008.

**Reavaliação após a Fase 1**: aprovado. O design manteve o servidor sem compilação e sem
privilégio para a CI; a CSP por `<meta>` evitou recarregar o Nginx a cada publicação; o
único pacote novo do monorepo tem dois consumidores reais e nenhuma dependência de
terceiros. Achado registrado: o `pnpm deploy` copia arquivos ignorados pelo git (`.env`)
sem uma lista `files` (research §6).

## Project Structure

### Documentation (this feature)

```text
specs/005-production-deploy/
├── spec.md
├── plan.md              # este arquivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1: unidades, versões, layout do servidor
├── quickstart.md        # Fase 1: preparação e cenários
├── contracts/
│   ├── publicar.md      # comando forçado no servidor
│   ├── cabecalhos.md    # endereços, CSP, cabeçalhos, cache
│   └── workflow.md      # gatilhos, jobs, artefatos, segredos
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (não criado aqui)
docs/adr/0008-production-deploy.md   # proposto
```

### Source Code (repository root)

```text
.github/workflows/principal.yml        # verificação (PR e main) e publicação (main)

infra/                                 # não é pacote do workspace
├── README.md                          # preparação do servidor, operação, rollback, revogação
├── ci/
│   ├── precisa-publicar.mjs (+ .test.mjs) # a unidade mudou desde a versão no ar?
│   ├── empacotar.mjs (+ .test.mjs)    # tar.gz + SHA-256; recusa .env, testes, .turbo
│   └── smoke.mjs (+ .test.mjs)        # verificação pós-publicação (contracts/cabecalhos.md)
├── servidor/
│   ├── publicar.mjs (+ .test.mjs)     # comando forçado (contracts/publicar.md)
│   ├── levantamento.sh                # só leitura, antes e depois
│   └── ecosystem.config.cjs           # pm2 da conta nativcode
└── nginx/
    ├── nativcode.com.br.conf
    ├── precifica.nativcode.com.br.conf
    └── nativcode-cabecalhos.conf

packages/shared/csp-estatica/          # @nativcode/shared-csp-estatica (novo)
├── package.json                       # bin: csp-estatica; sem dependências de produção
├── README.md
├── eslint.config.mjs, tsconfig.json, vitest.config.ts
└── src/
    ├── csp.mjs (+ .test.mjs)          # hashes, política, inserção da <meta>
    └── cli.mjs                        # csp-estatica <out> --form-action <valor>

apps/site/web/                         # alterado
├── package.json                       # build: next build && csp-estatica out --form-action self
└── e2e/csp.spec.ts                    # 0 violações de CSP nas páginas e no formulário
apps/precifica/web/                    # alterado
├── package.json                       # build: next build && csp-estatica out --form-action none
└── e2e/csp.spec.ts
apps/site/api/package.json             # "files" (research §6)

package.json                           # test: + node --test "infra/**/*.test.mjs"
README.md, CLAUDE.md                   # estrutura (infra/, csp-estatica), comandos de publicação
docs/adr/README.md                     # índice com o ADR 0008
```

**Structure Decision**: a automação fica fora do workspace (`infra/`, `.github/`), porque
não é código de produto nem biblioteca importada: são scripts que a CI e o servidor
executam. A única peça usada pelos apps no build (`csp-estatica`) vira pacote
compartilhado, com dois consumidores atuais, seguindo `packages/shared/<nome>` e o nome
`@nativcode/shared-<nome>` do README. O verificador de fronteiras já aceita
`packages/shared/*`; `infra/` não tem `package.json`.

## Complexity Tracking

| Violation                               | Why Needed                                                                      | Simpler Alternative Rejected Because                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Pasta raiz `infra/` fora da estrutura   | Scripts e configurações de servidor e CI precisam ficar versionados e revisados | Dentro de um app: misturaria a publicação de três unidades num só app                                      |
| Pacote `packages/shared/csp-estatica`   | Mesma transformação de build nos dois apps, testada uma vez                     | Copiar o script em cada app duplica lógica de segurança; script na raiz cruzaria fronteiras sem declaração |
| `style-src 'unsafe-inline'`             | Atributos `style` do React e estilos do polyfill do Popover (research §8)       | Hashes de estilo não cobrem atributos sem `'unsafe-hashes'`, com suporte desigual                          |
| Node e pm2 próprios em `/opt/nativcode` | Não mexer no runtime nem no pm2 do outro sistema (FR-026)                       | Reaproveitar os do sistema: versões fora do controle do projeto e reinícios cruzados                       |
