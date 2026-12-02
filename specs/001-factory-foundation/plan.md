# Implementation Plan: Factory Foundation — NativCode Micro-SaaS Factory

**Branch**: `001-factory-foundation` | **Date**: 2026-12-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-factory-foundation/spec.md`

**Status**: Decisões D1–D3 e bloqueios B1–B2 resolvidos pelo responsável em 2026-12-02.
O plano completo ainda aguarda revisão final antes da implementação.

## Summary

Formalizar e completar a fundação já existente (Turborepo + pnpm + TypeScript), sem
produtos. O trabalho é principalmente **subtrativo e de configuração**:

- remover o que está fora de escopo: presets web/React e dependências vulneráveis;
- padronizar seis tarefas (`dev`, `build`, `lint`, `typecheck`, `test`, `clean`) que
  funcionam com zero produtos;
- fixar versões e controles de supply chain;
- adicionar uma verificação de fronteiras entre produtos sem dependências;
- completar `.gitignore` e `.gitattributes`;
- registrar quatro ADRs e reescrever o README.

## Technical Context

**Language/Version**: TypeScript 7.0.2 (configuração; nenhum código de produto). Node.js 24
LTS (`>=24 <25`). Scripts de fundação em JavaScript ESM (`.mjs`), executados diretamente
pelo Node.

**Primary Dependencies**: Turborepo 2.11.13, pnpm 11.25.0, TypeScript 7.0.2, Prettier
3.9.6. ESLint 10.x mais `@babel/eslint-parser` e `eslint-plugin-turbo`, apenas no pacote
`@nativcode/eslint-config`.

**Storage**: N/A.

**Testing**: `node:test`, nativo do Node, apenas para o script de fronteiras. Nenhum
framework de testes é instalado. Os produtos adotam Vitest nas suas próprias specs.

**Target Platform**: estações de desenvolvimento macOS, Linux e Windows.

**Project Type**: monorepo de infraestrutura (sem aplicações).

**Performance Goals**: N/A. Referência: SC-005, configuração em até 15 minutos sem contar
os downloads.

**Constraints**:

- zero produtos, zero dependências fora do escopo;
- sem recursos experimentais, alpha, beta, RC ou canary;
- sem serviços de rede, remote cache ou CI;
- sem caminhos absolutos;
- a Constitution não pode ser alterada.

**Scale/Scope**: raiz, mais 2 pacotes compartilhados existentes; cerca de 15 arquivos
tocados.

Nenhum `NEEDS CLARIFICATION` restante. Todos foram resolvidos em [research.md](research.md).

## Constitution Check

_GATE: avaliado antes da pesquisa e reavaliado após o design (resultado igual)._

| Princípio / regra                        | Resultado                      | Justificativa                                                                                                                                                                                                                                                                                                                                                                              |
| ---------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I. Simplicidade e qualidade              | PASS                           | Remove presets e dependências sem uso. O único código novo é um script de fronteiras sem dependências e seu teste nativo.                                                                                                                                                                                                                                                                  |
| II. Independência dos produtos           | PASS                           | Regras de dependência verificadas automaticamente (FR-013). Configuração por pacote via `turbo.json` próprio. Nenhum `.env` na raiz.                                                                                                                                                                                                                                                       |
| III. Engenharia pragmática               | PASS                           | Sem abstrações, sem infraestrutura antecipada. `turbo boundaries` (experimental) e ferramentas de análise externas rejeitados.                                                                                                                                                                                                                                                             |
| IV. Orientado por especificações         | PASS                           | Spec clarificada. Este plano lista estado atual × mudanças. Desvios do input do responsável estão explícitos (ver "Desvios").                                                                                                                                                                                                                                                              |
| V. Segurança e privacidade               | PASS (com risco registrado)    | Os controles de supply chain e de secrets estão planejados. As vulnerabilidades atuais, só em ferramentas de desenvolvimento, têm um plano de tratamento sem ocultação. Nenhuma conformidade OWASP integral é declarada.                                                                                                                                                                   |
| VI. Design centrado no usuário           | NOT APPLICABLE                 | Não há interface. O "usuário" é o desenvolvedor, atendido pelo README e pelo quickstart.                                                                                                                                                                                                                                                                                                   |
| VII. Qualidade verificável               | PASS, com exceção via ADR 0002 | Lint, typecheck, test e build executáveis com zero produtos. O script de fronteiras tem testes. Os resultados são registrados com saída real. "O CI DEVE identificar os produtos afetados" é tratado como **exceção formal no ADR 0002** (Governance): não há CI nem produtos nesta fase; obrigatório antes do merge do primeiro produto. Exceção aprovada pelo responsável em 2026-12-02. |
| VIII. Experimentação comercial           | NOT APPLICABLE                 | Fundação sem produto, hipótese ou monetização.                                                                                                                                                                                                                                                                                                                                             |
| Clean Code                               | PASS                           | Script único, funções pequenas e nomeadas, sem configuração mágica.                                                                                                                                                                                                                                                                                                                        |
| SOLID (pragmático)                       | NOT APPLICABLE                 | Não há modelagem de domínio ou classes. Aplicá-lo seria cerimônia.                                                                                                                                                                                                                                                                                                                         |
| Design Patterns                          | NOT APPLICABLE                 | Nenhum problema exige um padrão.                                                                                                                                                                                                                                                                                                                                                           |
| KISS                                     | PASS                           | Configurações na raiz só onde são globais. O resto vai por pacote.                                                                                                                                                                                                                                                                                                                         |
| DRY                                      | PASS                           | Uma config base de TS e uma de lint, consumidas via `workspace:*`.                                                                                                                                                                                                                                                                                                                         |
| YAGNI                                    | PASS                           | Sem `templates/`, `.github/`, `docs/design`, `docs/engineering`, `docs/products`, `.gitkeep`, presets de framework ou executor de testes.                                                                                                                                                                                                                                                  |
| Prevenção de overengineering             | PASS                           | 4 ADRs, e não 5, para evitar duplicar a Constitution.                                                                                                                                                                                                                                                                                                                                      |
| Monorepo: "não criar diretórios vazios"  | PASS                           | Só são criados `docs/adr/`, `docs/security/` e `scripts/`, todos com conteúdo.                                                                                                                                                                                                                                                                                                             |
| Monorepo: "fronteiras verificadas em CI" | **Exceção via ADR 0002**       | Verificação local obrigatória agora (`pnpm lint`, controle compensatório). Execução em CI obrigatória antes do merge do primeiro produto em `apps/` ou `packages/products/`. Exceção registrada conforme Governance; aprovada pelo responsável em 2026-12-02.                                                                                                                              |
| DoD da Constitution                      | Parcial                        | Identidade, fluxo responsivo, publicação, rollback, métricas e smoke test são N/A, porque não há produto. Serão marcados assim, com justificativa.                                                                                                                                                                                                                                         |

**Resultado**: sem violações não tratadas. As duas exigências de CI (fronteiras e produtos
afetados) são exceções formais registradas no ADR 0002, com escopo, controle compensatório,
prazo e aprovação. Complexity Tracking vazio.

## Project Structure

### Documentation (this feature)

```text
specs/001-factory-foundation/
├── spec.md
├── plan.md               # este arquivo
├── research.md           # Phase 0
├── quickstart.md         # Phase 1 (guia de validação)
├── validation.md         # evidências reais da implementação (Constitution VII)
├── checklists/requirements.md
└── tasks.md              # gerado por /speckit-tasks (não agora)
```

`data-model.md` e `contracts/` **não foram gerados**. A feature não tem dados persistidos
nem interface externa. As entidades da spec (Produto, Aplicação, Módulo, Biblioteca
compartilhada) são convenções de diretório, descritas abaixo e no README. O único
"contrato" é a linha de comando do script de fronteiras, definida em
"Verificação de fronteiras".

### Source Code (repository root) — estado-alvo

```text
nativcode-factory/
├── .specify/ .claude/            # preservados (Spec Kit); sem alterações
├── docs/
│   ├── adr/
│   │   ├── README.md             # índice + formato + estados
│   │   ├── 0001-monorepo-turborepo-pnpm.md
│   │   ├── 0002-product-independence-and-boundaries.md
│   │   ├── 0003-dependency-and-runtime-management.md
│   │   └── 0004-initial-security-baseline.md
│   └── security/
│       └── README.md             # índice; SECURITY.md continua sendo a política
├── packages/shared/
│   ├── eslint-config/            # só base.js (removidos next.js, react-internal.js)
│   └── typescript-config/        # só base.json (removidos nextjs.json, react-library.json)
├── scripts/
│   ├── check-boundaries.mjs      # verificação de fronteiras (Node puro)
│   └── check-boundaries.test.mjs # node:test, fixtures temporárias
├── specs/001-factory-foundation/
├── .gitattributes                # novo
├── .gitignore                    # ampliado
├── .nvmrc                        # novo: 24
├── AGENTS.md CLAUDE.md SECURITY.md README.md
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml           # globs + configurações do pnpm
└── turbo.json
```

Removidos: `.npmrc` (vazio e sem efeito no pnpm 11), presets web/React e suas
dependências.

Não criados nesta fase: `apps/`, `packages/products/`, `templates/`, `.github/`,
`docs/design/`, `docs/engineering/`, `docs/products/`. Esses diretórios surgem com o
primeiro conteúdo real (FR-017). O README registra o caminho e o propósito de cada um.

**Structure Decision**: estrutura de referência da Constitution, criada incrementalmente.
Os produtos seguirão `apps/<produto>/{web,api,mobile}` e
`packages/products/<produto>/{core,contracts,database}`, criados só quando necessários.
Regras usadas só por uma aplicação ficam dentro dela.

## Arquitetura proposta

### Workspace (pnpm)

- **`package.json` da raiz**:
  - `private: true`;
  - `packageManager: pnpm@11.25.0`;
  - `engines.node: ">=24 <25"`;
  - devDependencies com versão exata, apenas ferramentas realmente globais: `turbo`,
    `typescript` e `prettier`.
- **`pnpm-workspace.yaml`**: os mesmos globs de hoje, mais as configurações do pnpm:
  - verificação estrita de engines;
  - prefixo de versão exato;
  - `minimumReleaseAge: 1440`;
  - `trustPolicy: no-downgrade`;
  - `strictDepBuilds` e `blockExoticSubdeps` explícitos, se a 11.x os aceitar;
  - nenhum `allowBuilds` por enquanto.

  Os nomes das chaves devem ser confirmados na documentação 11.x e conferidos com
  `pnpm config get`.

- Sem `shamefullyHoist` nem `publicHoistPattern`. O isolamento padrão impede o uso de
  dependências não declaradas.
- Dependências internas usam `workspace:*`.

### Orquestração (Turborepo)

| Task        | `dependsOn` | `cache` | `outputs` | Notas                                                                                     |
| ----------- | ----------- | ------- | --------- | ----------------------------------------------------------------------------------------- |
| `build`     | `^build`    | sim     | `dist/**` | Frameworks declaram seus outputs no próprio `turbo.json` (`extends: ["//"]`).             |
| `lint`      | —           | sim     | —         | O root script roda antes `node scripts/check-boundaries.mjs`.                             |
| `typecheck` | —           | sim     | —         | Renomeia `check-types`. Um pacote que consome tipos gerados adiciona `^build` localmente. |
| `test`      | —           | sim     | —         | Os produtos definem outputs (ex.: `coverage/**`) localmente.                              |
| `dev`       | —           | não     | —         | `persistent: true`.                                                                       |
| `clean`     | —           | não     | —         | Cada pacote remove só seus artefatos gerados.                                             |

Scripts da raiz:

- `dev`, `build`, `typecheck`, `clean` → `turbo run <task>`;
- `lint` → script de fronteiras + `turbo run lint`;
- `test` → `node --test scripts/` + `turbo run test`;
- `clean` também remove `.turbo/` da raiz via `node -e` (multiplataforma);
- `format` e `format:check` → Prettier.

Política de cache:

- só local, sem remote cache;
- `.env*` não entra como input global;
- o modo de env estrito, padrão, mantém variáveis de ambiente fora das tasks salvo
  declaração por pacote.

Telemetria: o opt-out fica documentado.

### TypeScript

`@nativcode/typescript-config/base.json`:

- `strict`, `noImplicitAny`, `noUncheckedIndexedAccess`, `noImplicitOverride`,
  `noFallthroughCasesInSwitch`;
- `forceConsistentCasingInFileNames`, `esModuleInterop`, `isolatedModules`,
  `resolveJsonModule`, `skipLibCheck`;
- `target ES2022`, `lib ["ES2022"]`, `module`/`moduleResolution NodeNext`.

Opções testadas com `tsc` 7.0.2. Cada aplicação estende a base e acrescenta o específico:
`DOM`, `jsx`, `Bundler`, decorators etc. Não existe `tsconfig` na raiz, porque não há
fontes ali e o `tsc` falharia com TS18003.

### Lint

`@nativcode/eslint-config/base`: JS recomendado, Prettier, parser Babel com TypeScript
(typescript-eslint não suporta TS 7) e `turbo/no-undeclared-env-vars`.

**D1 (aprovado)**: remover `eslint-plugin-only-warn`, para que os erros falhem a tarefa.

### Verificação de fronteiras

- **Interface**: `node scripts/check-boundaries.mjs`.
  - Sai com 0 quando não há violação.
  - Sai com 1 e lista cada violação com o pacote, o tipo e o detalhe.
  - Sem argumentos e sem rede. Lê só arquivos do repositório.
- **Regras** (ver [research.md §6](research.md)):

| De \ Para         | shared | módulo do mesmo produto | módulo de outro produto | qualquer aplicação |
| ----------------- | ------ | ----------------------- | ----------------------- | ------------------ |
| Aplicação         | ✅     | ✅                      | ❌                      | ❌                 |
| Módulo de produto | ✅     | ✅                      | ❌                      | ❌                 |
| Shared            | ✅     | ❌                      | ❌                      | ❌                 |

- **Verificações adicionais**: localização válida, nome único `@nativcode/*`, protocolo
  `workspace:`, ausência de ciclos e nenhum import relativo saindo do pacote.
- **Limitação documentada**: imports dinâmicos construídos em runtime não são detectados.
  Imports de pacotes não declarados dependem do isolamento do pnpm.

### Nomenclatura

- Diretórios em kebab-case.
- Aplicações e módulos de produto: `@nativcode/<produto>-<app|modulo>`.
- Bibliotecas compartilhadas: `@nativcode/shared-<nome>`.
- Exceção para pacotes de configuração de ferramentas: `@nativcode/<ferramenta>-config`.
  Os dois existentes são mantidos.

## Estratégia de segurança

| Controle                    | Implementação                                                                                                                           | Referência                |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| Secrets fora do Git         | `.gitignore` com `.env` e `.env.*` (exceto `.env.example`), `*.pem`, `*.key`, `*.p12`, `*.pfx`, `.claude/settings.local.json`           | NFR-009, FR-021           |
| Secrets por produto         | `.env` só dentro de cada aplicação; nenhum na raiz                                                                                      | FR-022                    |
| Versões controladas         | Versões exatas, lockfile versionado, `--frozen-lockfile` na validação                                                                   | FR-007, FR-020            |
| Supply chain                | `minimumReleaseAge`, `trustPolicy`, bloqueio de build scripts e de fontes exóticas                                                      | OWASP Top 10:2025 A03/A08 |
| Vulnerabilidades conhecidas | `pnpm audit` e tratamento documentado das 9 ocorrências atuais ([research §7](research.md))                                             | Constitution V            |
| Menor privilégio            | Nada exige admin, token ou credencial. Sem serviços ou portas.                                                                          | NFR-010, NFR-012          |
| Privacidade de telemetria   | Opt-out do Turborepo documentado                                                                                                        | Constitution V            |
| Limitações                  | Sem varredura automática de secrets nem auditoria em CI (spec futura). Recomenda-se ativar secret scanning e push protection no GitHub. | NFR-008                   |

## ADRs (status inicial "Proposto"; o responsável aceita na revisão)

Campos obrigatórios de cada ADR (Constitution, "ADRs e política de segurança"): título,
status, data, contexto, decisão, alternativas, justificativa, consequências, **riscos,
controles, forma de verificação**, implicações de segurança e referências.

1. **0001 — Monorepo com Turborepo + pnpm**: alternativas (Nx, só pnpm workspaces,
   multi-repo), tarefas, cache local, telemetria, limitações.
2. **0002 — Independência de produtos e verificação de fronteiras**: organização por
   produto, matriz de dependências, script próprio × `turbo boundaries` (experimental) ×
   plugins, publicação independente, extração futura.
3. **0003 — Gestão de dependências e runtime**: Node 24 (× 26), pnpm 11 (× 12), versões
   exatas, lockfile, `minimumReleaseAge`, `trustPolicy`, atualização controlada, tratamento
   de vulnerabilidades, Babel × typescript-eslint em TS 7.
4. **0004 — Baseline de segurança inicial**: secrets, configurações locais, supply chain,
   menor privilégio, limitações, controles futuros (CI, secret scanning).

**D2 (aprovado)**: o input propôs um ADR "Progressive Architecture". A decisão já
está na Constitution ("Níveis de arquitetura"), e duplicá-la violaria "evitar duplicação de
decisões". Proposta: README com resumo e link para a Constitution, sem ADR próprio.

## Estratégia de implementação (etapas → tarefas futuras)

- **A. Pré-requisitos**: concluídos (Node 24.23.0 via nvm e Corepack; branch criada).
- **B. Workspace**:
  - `package.json`: engines, versões exatas, scripts;
  - `pnpm-workspace.yaml` com as configurações;
  - remover `.npmrc`;
  - `.nvmrc`.
- **C. Orquestração**: `turbo.json` (seis tasks, outputs genéricos, sem inputs/outputs de
  framework).
- **D. Configs compartilhadas**:
  - remover presets e dependências web/React;
  - ajustar `base.json`;
  - resolver `only-warn` (D1);
  - reauditar e tratar as vulnerabilidades.
- **E. Fronteiras**: testes do script primeiro (`node:test`, falhando), depois o script, e
  a integração em `pnpm lint`.
- **F. Segurança Git**: `.gitignore`, `.gitattributes`, renormalização de finais de linha
  se necessária.
- **G. Documentação**:
  - `docs/adr/` com os 4 ADRs;
  - `docs/security/README.md`;
  - README reescrito (itens do §14 do input);
  - CLAUDE.md atualizado (`typecheck`, estrutura, comandos de teste).
- **H. Validação**: executar o [quickstart.md](quickstart.md) e registrar a saída real.
  Os itens não verificáveis ficam marcados como pendentes ou N/A.

## Estratégia de validação

Os passos, comandos e resultados esperados estão em [quickstart.md](quickstart.md).
Cobertura por critério:

| Critério       | Verificação                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| SC-001, SC-005 | Clone limpo + `pnpm install --frozen-lockfile` + tempo medido                                          |
| SC-002         | `pnpm ls -r --depth -1`, mais o script detectando `package.json` fora do lugar                         |
| SC-003         | As seis tasks na raiz e com `--filter` para cada pacote. `turbo run <task> --dry=json`                 |
| SC-004         | `git diff a1ef592 -- .specify/memory/constitution.md` vazio                                            |
| SC-006, SC-007 | `pnpm ls -r --depth 0` comparado à lista de justificativas no ADR 0003. Nenhuma pasta `apps/`          |
| SC-008         | `git ls-files` sem arquivos sensíveis, `git grep` de padrões de secret, `git check-ignore` de amostras |
| SC-009         | Teste do script com dois produtos fictícios em diretório temporário                                    |
| SC-010         | 4 ADRs presentes e aceitos pelo responsável                                                            |
| NFR-016        | **Pendente**: só macOS disponível. Linux e Windows ficam para a spec de CI.                            |

## Riscos e limitações

| Risco                                                  | Mitigação                                                                                       |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Node local 22 ≠ 24                                     | `.nvmrc` mais engine estrita. O quickstart orienta a instalação. Bloqueio B1.                   |
| Incompatibilidade de versões                           | Versões pesquisadas e fixadas. TS 7 sem typescript-eslint (Babel mantido).                      |
| Vulnerabilidades em ferramentas de dev                 | Remoção de presets, atualização dentro da 10.x e `overrides` justificados. Resíduo documentado. |
| Acoplamento entre produtos                             | Script de fronteiras no `lint` e isolamento do pnpm                                             |
| Script de fronteiras com falso negativo                | Testes com casos negativos e positivos. Limitações documentadas (imports dinâmicos).            |
| `trustPolicy`/`minimumReleaseAge` bloquear instalações | Exceções pontuais via `trustPolicyExclude`, registradas no ADR 0003                             |
| Cache incorreto                                        | Outputs genéricos e conservadores. Frameworks declaram os seus por pacote.                      |
| Sobrescrita do Spec Kit                                | `.specify/` e `.claude/skills/` não são tocados. `git diff` na validação.                       |
| Falsa sensação de segurança                            | Limitações explícitas no ADR 0004 e no README. Sem declaração de conformidade.                  |
| Validação incompleta (Windows, Linux, CI)              | Marcada como pendente, não como aprovada                                                        |
| Renomear `check-types` → `typecheck`                   | Atualizar CLAUDE.md e README. Não há consumidores.                                              |

## Desvios em relação ao input do plano (para aprovação)

1. **`tsconfig.base.json` na raiz → mantido o pacote `@nativcode/typescript-config`**.
   O pacote já existe. A alternativa exigiria um caminho relativo entre workspaces,
   proibido no §6 do input, e prejudicaria a extração.
2. **`docs/design`, `docs/engineering`, `docs/products`, `templates/`, `.github/`, `.gitkeep`
   não criados**. A spec FR-017 (clarificação Q3) e a Constitution proíbem diretórios vazios
   ou antecipados.
3. **ADR "Progressive Architecture" não criado** (D2).
4. **`scripts/` na raiz** (não listado no input): necessário para a verificação de
   fronteiras (FR-013, clarificação Q1).
5. **`.npmrc` removido**: o pnpm 11 lê dele apenas autenticação, registry, TLS e proxy.

## Decisões pendentes e bloqueios

- **B1**: ~~instalar Node 24 localmente~~ **Resolvido em 2026-12-02**: `nvm install 24` →
  `v24.23.0`; `corepack enable pnpm` no Node 24 → pnpm `11.25.0` (via `packageManager`);
  `pnpm ls -r` sem aviso de engine; turbo `2.11.13`, tsc `7.0.2`. O default do nvm continua
  `22.23.2` (cada terminal precisa de `nvm use`, que lerá o `.nvmrc` após a implementação).
- **B2**: **Resolvido em 2026-12-02**: branch `001-factory-foundation` criada a partir de
  `main` (`589d984`), autorizada pelo responsável.
- **D1**: **Aprovado**: remover `eslint-plugin-only-warn` (erros de lint falham a tarefa).
- **D2**: **Aprovado**: sem ADR de arquitetura progressiva; README resume e referencia os
  níveis da Constitution.
- **D3**: **Aprovado**: Node 24 LTS, por projeto via `.nvmrc` (sem alterar o default global
  do nvm).

Todas as decisões pendentes e bloqueios estão resolvidos.

## Critérios de conclusão (da implementação)

- Todas as verificações do quickstart executadas, com a saída real registrada.
- SC-001 a SC-010 atendidos ou marcados explicitamente como pendentes (NFR-016).
- Nenhuma vulnerabilidade crítica ou alta sem tratamento documentado.
- ADRs aceitos pelo responsável, Constitution intacta, Spec Kit preservado.
- DoD da Constitution com os itens N/A justificados.

## Complexity Tracking

Sem violações da Constitution a justificar.
