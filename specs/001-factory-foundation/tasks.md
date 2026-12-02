---
description: "Tasks — 001 Factory Foundation"
---

# Tasks: Factory Foundation — NativCode Micro-SaaS Factory

**Input**: `specs/001-factory-foundation/` (spec.md, plan.md, research.md, quickstart.md)

**Prerequisites**: plan.md e spec.md aprovados; decisões D1–D3 e bloqueios B1–B2 resolvidos
(plan.md, "Decisões pendentes e bloqueios").

**Tests**: só o script de fronteiras tem testes automatizados (`node:test`, escritos antes da
implementação, conforme plan.md "Estratégia de implementação", etapa E). As demais tarefas
são verificadas por comandos, com a saída real registrada em `validation.md`.

**Organization**: as fases seguem o template do Spec Kit. As fases A–H do input foram
mapeadas assim: A → Phase 1; B e F (proteção) → Phase 2; C → US4; D → US3; E → US2;
F → US5; G → US6/US7; H → Final Phase.

**Evidência**: toda saída de verificação vai para
`specs/001-factory-foundation/validation.md`, criado em T005. Nenhuma tarefa é marcada `[x]`
sem a evidência registrada ali.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: User Story da spec.md (US1–US7)

## Path Conventions

Monorepo. Os caminhos são relativos à raiz do repositório. Nenhum `apps/`,
`packages/products/` ou `src/` é criado nesta feature.

---

## Phase 1: Setup — Inspeção do ambiente (Fase A)

**Purpose**: conhecer o estado real antes de qualquer alteração. Somente leitura, exceto T005.

- [x] T001 [P] Verificar que a branch ativa é `001-factory-foundation` e que `git status` está limpo, sem descartar alterações locais existentes (repositório raiz)
- [x] T002 [P] Rodar `nvm use 24` e verificar as versões: `node -v` (24.x), `pnpm -v` (11.25.0), `git --version`, `./node_modules/.bin/turbo --version` (2.11.13) e `./node_modules/.bin/tsc -v` (7.0.2). Comparar com research.md §2–§5. Nada é reinstalado se já estiver correto
- [x] T003 [P] Verificar a integridade da Constitution e do Spec Kit: `git diff a1ef592 -- .specify/memory/constitution.md` deve ser vazio, e `git diff a1ef592 --stat -- .specify .claude/skills` serve de linha de base
- [x] T004 [P] Inventariar os arquivos a alterar, preservar e remover e confirmar o estado descrito em research.md §1: `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.gitignore`, `.npmrc`, `packages/shared/eslint-config/*` e `packages/shared/typescript-config/*`
- [x] T005 Criar `specs/001-factory-foundation/validation.md` com a seção "Fase A" e a saída real de T001–T004, incluindo divergências encontradas

**Checkpoint A**: ambiente compatível (Node 24, pnpm 11.25.0) e estado inicial registrado.

---

## Phase 2: Foundational — Proteção e workspace (Fases B e F-proteção)

**Purpose**: proteger arquivos sensíveis **antes** de qualquer instalação e fixar o workspace.
Bloqueia todas as User Stories.

- [x] T006 [P] Ampliar `.gitignore` (FR-021):
  - substituir as entradas específicas de `.env` por `.env` e `.env.*`, com a exceção `!.env.example`;
  - adicionar `*.key`, `*.p12`, `*.pfx`, `*.tsbuildinfo` e `.eslintcache`;
  - preservar `*.pem`, `.claude/settings.local.json`, `.turbo`, `node_modules`, saídas de build e logs.
- [x] T007 [P] Criar `.gitattributes` com `* text=auto eol=lf` (NFR-016). Rodar `git add --renormalize --dry-run .` e registrar se algum arquivo seria renormalizado; não renormalizar sem revisar
- [x] T008 [P] Criar `.nvmrc` com o conteúdo `24` (FR-007, decisão D3)
- [x] T009 Atualizar o `package.json` da raiz (FR-007):
  - manter `name: nativcode-factory`, `private: true` e `packageManager: pnpm@11.25.0`;
  - definir `engines.node` como `">=24 <25"`;
  - fixar `turbo` em `2.11.13` exato, sem `^`;
  - manter `typescript` 7.0.2 e `prettier` 3.9.6 exatos.
- [x] T010 Confirmar na documentação oficial do pnpm `version-11.x` os nomes e valores das chaves (research.md §3) e registrar as fontes em `specs/001-factory-foundation/validation.md`:
  - verificação estrita de engines;
  - prefixo de versão exato;
  - `minimumReleaseAge`, `trustPolicy`, `strictDepBuilds` e `blockExoticSubdeps`.
- [x] T011 Atualizar `pnpm-workspace.yaml` (FR-002, FR-003, FR-007):
  - manter os globs `apps/*/*`, `packages/shared/*` e `packages/products/*/*`;
  - adicionar as configurações confirmadas em T010, com `minimumReleaseAge: 1440` e `trustPolicy: no-downgrade`;
  - sem hoisting e sem `allowBuilds`.
- [x] T012 Remover `.npmrc`, que está vazio e é ignorado pelo pnpm 11 para essas chaves (research.md §3)
- [x] T013 Rodar `pnpm install` e conferir:
  - `pnpm-lock.yaml` atualizado sem dependências novas;
  - `pnpm config get <chave>` retorna cada valor de T011;
  - `pnpm ls -r --depth -1` lista os 3 projetos.

  Registrar a saída em `specs/001-factory-foundation/validation.md` (SC-002).

**Checkpoint B**: proteção de secrets ativa, workspace configurado e lockfile consistente.

---

## Phase 3: User Story 1 — Inicializar a fábrica (Priority: P1) 🎯 MVP

**Goal**: um novo desenvolvedor configura o ambiente apenas com o README.

**Independent Test**: em clone limpo, seguir o README até `pnpm install --frozen-lockfile`
concluir sem erro. Não há aplicações no repositório.

- [x] T014 [US1] Reescrever `README.md` com estas seções (FR-008):
  - propósito da fábrica e a declaração de que ainda não existem aplicações;
  - princípios, em resumo com link para `.specify/memory/constitution.md`, sem duplicá-la;
  - pré-requisitos: Node 24 via `nvm use` lendo `.nvmrc`, e `corepack enable pnpm`;
  - instalação com `pnpm install --frozen-lockfile`;
  - opt-out de telemetria do Turborepo.
- [x] T015 [US1] Verificar e registrar em `specs/001-factory-foundation/validation.md`:
  - ausência de `apps/` e de qualquer aplicação demonstrativa (SC-006);
  - comportamento de `nvm exec 22 pnpm install --frozen-lockfile`, que deve falhar indicando a versão exigida (US1, cenário 4);
  - depois, voltar para `nvm use 24`.

**Checkpoint**: US1 verificável. A reprodução em clone limpo é feita em T048.

---

## Phase 4: User Story 4 — Padronizar tarefas (Priority: P1)

**Goal**: seis tarefas padronizadas executáveis com zero produtos, inteiras ou filtradas.

**Independent Test**: `pnpm dev|build|lint|typecheck|test|clean` terminam com código 0, e
`--filter=@nativcode/eslint-config` processa só esse pacote.

- [x] T016 [US4] Reescrever `turbo.json` conforme a tabela "Orquestração" do plan.md:
  - `build`: `dependsOn ^build`, `outputs ["dist/**"]`;
  - `lint`, `typecheck` e `test`: sem `dependsOn`;
  - `dev`: `cache: false`, `persistent: true`;
  - `clean`: `cache: false`;
  - remover `.next/**`, `inputs .env*`, `^lint` e `check-types`;
  - sem remote cache, sem `globalEnv`.
- [x] T017 [US4] Definir os scripts do `package.json` da raiz:
  - `dev`, `build` e `typecheck` → `turbo run <task>`;
  - `lint` → `turbo run lint`, provisório até T023;
  - `test` → `turbo run test`, provisório até T023;
  - `clean` → `turbo run clean && node -e "require('node:fs').rmSync('.turbo',{recursive:true,force:true})"`;
  - `format` → `prettier --write "**/*.{ts,tsx,md}"`;
  - `format:check` → `prettier --check "**/*.{ts,tsx,md}"`.
- [x] T018 [US4] Executar e registrar em `specs/001-factory-foundation/validation.md` (SC-003, FR-018, FR-019):
  - cada script de T017 deve sair com 0;
  - `pnpm exec turbo run build lint typecheck test --dry=json`;
  - `pnpm exec turbo run lint --filter=@nativcode/eslint-config`;
  - `git status` depois de `pnpm clean`, sem nenhum arquivo versionado removido;
  - registrar que `pnpm dev` não tem tarefas, pois não há aplicações.
- [x] T019 [US4] Adicionar ao `README.md` a seção "Comandos": as seis tarefas, `format`/`format:check` e o uso de `--filter`. Deixar explícito que dev, build e test não têm o que executar até existir o primeiro produto
- [x] T020 [P] [US4] Atualizar `CLAUDE.md`: trocar `check-types` por `typecheck` e os comandos de verificação pelos scripts de T017

**Checkpoint C**: Turborepo interpretado corretamente, sem aplicações.

---

## Phase 5: User Story 2 — Produtos independentes (Priority: P1)

**Goal**: dependências entre produtos bloqueadas automaticamente (FR-013, clarificação Q1).

**Independent Test**: os testes de `scripts/check-boundaries.test.mjs` criam produtos
fictícios em diretório temporário e comprovam aceitação e rejeição. O repositório real passa.

- [x] T021 [US2] Escrever primeiro `scripts/check-boundaries.test.mjs`, com `node:test` e `node:assert`, criando workspaces em `fs.mkdtemp(os.tmpdir())` e executando o script com `cwd` temporário. Casos que devem falhar:
  - aplicação → módulo de outro produto;
  - aplicação → aplicação;
  - módulo → aplicação;
  - shared → produto;
  - dependência interna sem `workspace:`;
  - ciclo;
  - import relativo para fora do pacote;
  - `package.json` fora das localizações válidas;
  - nome duplicado;
  - nome fora do escopo `@nativcode/`.

  Casos que devem passar: dois produtos válidos, e aplicação → shared e próprio módulo. Executar e confirmar que **falham** (o script ainda não existe).

- [x] T022 [US2] Implementar `scripts/check-boundaries.mjs`:
  - apenas módulos nativos do Node, sem argumentos, com raiz em `process.cwd()`;
  - aplicar as regras da matriz "Verificação de fronteiras" do plan.md e research.md §6;
  - saída 0 sem violações, ou 1 com a lista de violações (pacote, tipo e detalhe);
  - caminhos tratados com `node:path` para funcionar no Windows.

  Rodar `node --test scripts/check-boundaries.test.mjs` até todos passarem.

- [x] T023 [US2] Integrar o script ao `package.json` da raiz:
  - `lint` → `node scripts/check-boundaries.mjs && turbo run lint`;
  - `test` → `node --test scripts/check-boundaries.test.mjs && turbo run test`.

  Rodar `pnpm lint` e `pnpm test` no repositório real e registrar a saída em `specs/001-factory-foundation/validation.md` (FR-013, SC-009). Alinhar o comando de `pnpm test` em `specs/001-factory-foundation/quickstart.md` §4.

- [x] T024 [US2] Adicionar ao `README.md` as seções sobre produtos:
  - estrutura do monorepo: destinos e profundidade exata dos diretórios;
  - convenções de nomenclatura: `@nativcode/<produto>-<app|modulo>`, `@nativcode/shared-<nome>` e a exceção `@nativcode/<ferramenta>-config`;
  - matriz de fronteiras;
  - configuração por produto: `turbo.json` com `extends: ["//"]` e `.env` dentro de cada aplicação;
  - extração futura (NFR-015);
  - limitações: imports dinâmicos não são detectados; imports não declarados dependem do isolamento do pnpm; ainda não há execução em CI.

**Checkpoint E**: fronteiras verificadas automaticamente e documentadas.

---

## Phase 6: User Story 3 — Recursos compartilhados (Priority: P2)

> Executada antes da US5 (P1) porque a auditoria de segurança (T032) depende da remoção
> das dependências feita aqui.

**Goal**: apenas as configurações base de lint e TypeScript, sem presets web/React (FR-016,
clarificação Q2).

**Independent Test**: os pacotes shared não dependem de produtos (`pnpm lint` passa), e
`pnpm ls -r --depth 0` não mostra dependências de Next.js/React.

- [x] T025 [P] [US3] Limpar `packages/shared/eslint-config`:
  - remover `next.js` e `react-internal.js`;
  - remover o bloco `onlyWarn` de `base.js` (decisão D1);
  - em `package.json`, deixar só `exports` de `./base` e remover `@next/eslint-plugin-next`, `eslint-plugin-react-hooks`, `globals` e `eslint-plugin-only-warn`;
  - atualizar `README.md` do pacote.
- [x] T026 [P] [US3] Limpar `packages/shared/typescript-config`:
  - remover `nextjs.json` e `react-library.json`;
  - reescrever `base.json` com as opções da seção "TypeScript" do plan.md: `lib: ["ES2022"]`, sem `DOM`, sem `declaration` e `declarationMap`, com `noImplicitOverride`, `noFallthroughCasesInSwitch`, `forceConsistentCasingInFileNames` e `noImplicitAny`.
- [x] T027 [US3] Rodar `pnpm install` para atualizar `pnpm-lock.yaml` e depois `pnpm lint` (fronteiras, incluindo shared → produto). Registrar `pnpm ls -r --depth 0` em `specs/001-factory-foundation/validation.md`
- [x] T028 [US3] Validar `packages/shared/typescript-config/base.json` com `tsc` 7.0.2 num diretório temporário fora do repositório: um `tsconfig.json` que o estende e um `.ts` mínimo, apagados em seguida. Registrar a saída e a limitação TS18003 (sem fontes no repositório, logo sem `typecheck` real) em `specs/001-factory-foundation/validation.md`
- [x] T029 [US3] Adicionar ao `README.md` a seção "Bibliotecas compartilhadas":
  - como estender `@nativcode/typescript-config/base.json` e `@nativcode/eslint-config/base`;
  - o que cada aplicação acrescenta: `DOM`, `jsx`, `Bundler`, decorators;
  - critério para criar uma nova biblioteca em `packages/shared/*`: necessidade concreta de reutilização, sem regra de negócio.

**Checkpoint D**: configuração TypeScript base válida e preparada para extensão.

---

## Phase 7: User Story 5 — Proteger o ambiente (Priority: P1)

**Goal**: controles iniciais de secrets e supply chain aplicados e verificados.

**Independent Test**: arquivos sensíveis de exemplo aparecem como ignorados; não há secrets
versionados; o audit está sem crítica/alta ou com cada ocorrência documentada.

- [x] T030 [US5] Verificar a eficácia do `.gitignore` com o bloco `git check-ignore` de `specs/001-factory-foundation/quickstart.md` §6:
  - `.env`, `.env.production`, `apps/x/web/.env.staging`, `id.key`, `cert.p12` e `.claude/settings.local.json` devem estar ignorados;
  - `.env.example` deve ser versionável;
  - `git ls-files` não deve conter arquivos sensíveis.

  Registrar em `specs/001-factory-foundation/validation.md`.

- [x] T031 [US5] Varrer secrets no conteúdo atual (`git grep` com os padrões do quickstart §6) e no histórico (`git log -p --all` com os mesmos padrões). Registrar em `specs/001-factory-foundation/validation.md` só a contagem e os arquivos, **nunca os valores** (SC-008)
- [x] T032 [US5] Rodar `pnpm audit --json` depois de T027 e registrar cada ocorrência (GHSA, severidade, caminho) em `specs/001-factory-foundation/validation.md`
- [x] T033 [US5] Tratar as ocorrências restantes conforme research.md §7, sem correção automática que quebre compatibilidade:
  1. atualizar `eslint` e, se necessário, `@eslint/js` para a última 10.x estável em `packages/shared/eslint-config/package.json`;
  2. reauditar;
  3. se ainda houver, adicionar `overrides` só para os transitivos corrigidos em `pnpm-workspace.yaml`;
  4. reauditar.

  Registrar o resultado final, e o risco residual se houver, em `specs/001-factory-foundation/validation.md`.

- [x] T034 [US5] Verificar os controles de supply chain e registrar em `specs/001-factory-foundation/validation.md`:
  - `pnpm config get` para cada chave de T011;
  - `pnpm install --frozen-lockfile` sem mudança no lockfile (`git diff --exit-code pnpm-lock.yaml`);
  - nenhum build script de dependência executado nem pendente de liberação;
  - caso negativo (spec US5, cenário 4): numa cópia temporária **fora do repositório**, alterar uma versão no `package.json` da cópia e confirmar que `pnpm install --frozen-lockfile` falha.
- [x] T035 [P] [US5] Criar `docs/security/README.md` (FR-024):
  - índice que aponta `SECURITY.md` como a política;
  - controles do baseline e suas limitações: sem varredura automatizada e sem CI;
  - estratégia de secrets por produto (`.env` por aplicação, credenciais exclusivas) e menor privilégio;
  - recomendação de ativar secret scanning e push protection no GitHub;
  - referências OWASP Top 10 (versão confirmada em owasp.org), API Security Top 10, ASVS, MASVS e LGPD, **sem declarar conformidade**.
- [x] T036 [US5] Revisar `SECURITY.md` e corrigir apenas o que ficou inexato após esta feature: a menção a `.env*` no `.gitignore` e o link para `docs/security/README.md`. Não ampliar a política

**Checkpoint F**: controles aplicados, verificações executadas, limitações documentadas.

---

## Phase 8: User Story 6 — Documentar decisões técnicas (Priority: P2)

**Goal**: decisões da fase rastreáveis em ADRs; documentação localizável a partir do README.

**Independent Test**: a partir do README, chegar a `docs/adr/` (4 ADRs) e a `docs/security/`.
A Constitution continua intacta.

Cada ADR contém título, status ("Proposto"), data, contexto, decisão, alternativas,
justificativa, consequências, **riscos, controles, forma de verificação**, implicações de
segurança e referências (Constitution, "ADRs e política de segurança").

- [x] T037 [P] [US6] Criar `docs/adr/README.md`: formato obrigatório com os campos exigidos pela Constitution (listados acima), estados (proposto, aceito, substituído, rejeitado), regra de numeração, regra "decisão aceita não é reescrita" e índice dos ADRs
- [x] T038 [P] [US6] Criar `docs/adr/0001-monorepo-turborepo-pnpm.md` com o conteúdo listado no plan.md, seção "ADRs", item 1
- [x] T039 [P] [US6] Criar `docs/adr/0002-product-independence-and-boundaries.md` com o conteúdo listado no plan.md, seção "ADRs", item 2. Incluir as limitações de T024 e a seção "Exceção à Constitution" (Governance):
  - escopo: fronteiras de importação verificadas em CI e identificação de produtos afetados pelo CI (Constitution VII e "Organização e limites do monorepo");
  - controle compensatório: `pnpm lint` local obrigatório;
  - prazo: antes do merge do primeiro produto em `apps/` ou `packages/products/`;
  - aprovação: responsável, 2026-12-02 (exceção aprovada; o ADR ainda segue para aceite em T043).
- [x] T040 [P] [US6] Criar `docs/adr/0003-dependency-and-runtime-management.md` com o conteúdo listado no plan.md, seção "ADRs", item 3, mais:
  - a lista de justificativa de **cada** dependência instalada (SC-007);
  - o resultado da auditoria de T032–T033;
  - exceções de `trustPolicy`, se houver;
  - justificativa de `@nativcode/eslint-config` e `@nativcode/typescript-config` como necessidade atual do FR-006 (configurações padronizadas), e não de uso futuro; os presets por framework só voltam com uma spec de produto.

  Depende de T033.

- [x] T041 [P] [US6] Criar `docs/adr/0004-initial-security-baseline.md` com o conteúdo listado no plan.md, seção "ADRs", item 4. Depende de T035
- [x] T042 [US6] Adicionar ao `README.md` a seção "Documentação" (FR-017):
  - Constitution, `specs/`, `docs/adr/`, `docs/security/` e `SECURITY.md`;
  - convenção de `docs/design/`, `docs/engineering/`, `docs/products/<produto>/` e `templates/`, que só são criados com o primeiro conteúdo real.
- [x] T043 [US6] Pedir ao responsável a revisão dos ADRs 0001–0004 e mudar o status para "Aceito" em `docs/adr/*.md` **somente** após aprovação explícita (SC-010)

**Checkpoint G**: documentação completa e decisões rastreáveis.

---

## Phase 9: User Story 7 — Evolução incremental (Priority: P3)

**Goal**: a estrutura acomoda os níveis A, B e C sem tecnologia obrigatória.

**Independent Test**: o README descreve o destino de cada nível, e nenhuma dependência fora
do escopo está instalada.

- [x] T044 [US7] Adicionar ao `README.md` a seção "Arquitetura progressiva": resumo dos níveis A, B e C com link para a Constitution, deixando explícito que nenhum produto é obrigado a ter banco, autenticação ou estado global (decisão D2, sem ADR)
- [x] T045 [US7] Comparar `pnpm ls -r --depth 0` com a lista "Fora do escopo" da spec.md: banco, ORM, autenticação, pagamentos, filas e cache, estado global, Zod, frameworks e testes. Registrar o resultado em `specs/001-factory-foundation/validation.md` (SC-007)

---

## Final Phase: Validação e encerramento (Fase H)

**Purpose**: evidência real de todos os critérios, mais pendências explícitas.

- [x] T046 Rodar `pnpm format:check` e corrigir a formatação dos arquivos alterados (`pnpm format`) até passar
- [x] T047 Executar `specs/001-factory-foundation/quickstart.md` §1–§8 por completo e registrar a saída real de cada passo em `specs/001-factory-foundation/validation.md`
- [x] T048 Reprodução em clone limpo, **depois de um commit autorizado pelo responsável**:
  - `git clone` local da branch num diretório temporário fora do repositório;
  - `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm test` e `pnpm build`;
  - medir o tempo (SC-001, SC-005), registrado como medição do agente, que já conhece o repositório; o SC-005 permanece **pendente** até uma pessoa sem conhecimento prévio repetir o processo usando só o README;
  - nunca usar operações destrutivas no repositório de trabalho;
  - registrar em `specs/001-factory-foundation/validation.md`.
- [x] T049 Fazer a verificação de governança e registrar em `specs/001-factory-foundation/validation.md`:
  - Constitution sem diff (SC-004) e Spec Kit sem diff (`.specify`, `.claude/skills`);
  - nenhum caminho absoluto, pelo `git grep` do quickstart §8 (NFR-017);
  - FR-023: nenhum serviço persistente, nenhuma configuração de remote cache (`turbo.json` sem `remoteCache`, nenhum `.turbo/config.json` com token) e nenhum token ou credencial versionado;
  - tabela FR/SC × evidência;
  - DoD da Constitution, com os itens N/A justificados: identidade, publicação, rollback, métricas e smoke test.
- [x] T050 Registrar em `specs/001-factory-foundation/validation.md` as pendências e limitações, cada uma com motivo, evidência disponível e condição para validação futura:
  - NFR-016 em Linux e Windows;
  - exceção do ADR 0002 (fronteiras e produtos afetados no CI), com o prazo "antes do merge do primeiro produto";
  - SC-005 aguardando validação por pessoa sem conhecimento prévio;
  - `dev` sem aplicações;
  - risco residual de auditoria;
  - status de aceitação dos ADRs.

**Checkpoint H**: fundação validada, resultados e pendências documentados.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Ph1)** → **Foundational (Ph2)** → User Stories → **Final**.
- A proteção (T006) vem antes da primeira instalação (T013).
- **US1 (Ph3)**: depende de Ph2.
- **US4 (Ph4)**: depende de Ph2.
- **US2 (Ph5)**: depende de T017, que cria os scripts da raiz.
- **US3 (Ph6)**: depende de Ph2. T027 usa o script de US2, então US2 vem antes.
- **US5 (Ph7)**: T032 e T033 dependem de T027 (US3).
- **US6 (Ph8)**: T040 depende de T033, T041 de T035 e T039 de T024.
- **US7 (Ph9)**: depende de US3 (lista final de dependências).
- **Final**: depende de todas as fases. T048 exige commit autorizado.

### Arquivos com edição sequencial (nunca [P] entre si)

- `README.md`: T014 → T019 → T024 → T029 → T042 → T044
- `package.json` (raiz): T009 → T017 → T023
- `pnpm-workspace.yaml`: T011 → T033 (overrides, se necessário)
- `specs/001-factory-foundation/validation.md`: tarefas que registram, na ordem dos IDs

### Dependências críticas

T006 → T013 (proteção antes de instalar) · T010 → T011 (chaves confirmadas) · T021 → T022
(testes antes do script) · T022 → T023 → T027 · T027 → T032 → T033 → T040 · T043 só com
aprovação · T048 só após commit autorizado.

### Parallel Opportunities

- Ph1: T001, T002, T003 e T004 (somente leitura).
- Ph2: T006, T007 e T008 (arquivos distintos).
- US4: T020 (CLAUDE.md) em paralelo com T019 (README.md).
- US3: T025 em paralelo com T026.
- US5: T035 em paralelo com T030–T034.
- US6: T037, T038 e T039 juntos; T040 após T033; T041 após T035.

```text
# Exemplo — US6
T037 docs/adr/README.md
T038 docs/adr/0001-monorepo-turborepo-pnpm.md
T039 docs/adr/0002-product-independence-and-boundaries.md
```

## Implementation Strategy

### Caminho mínimo (MVP = Ph1 + Ph2 + US1)

Ambiente verificado → proteção e workspace → README de instalação. Já entrega um repositório
reproduzível e seguro para instalar.

### Entrega incremental

1. Ph1 + Ph2 → Checkpoints A e B.
2. US1 → instalação documentada.
3. US4 → tarefas padronizadas (Checkpoint C).
4. US2 → fronteiras automatizadas (Checkpoint E).
5. US3 → configs base, sem presets (Checkpoint D).
6. US5 → segurança verificada (Checkpoint F).
7. US6 + US7 → ADRs e documentação (Checkpoint G).
8. Final → validação completa (Checkpoint H).

Cada etapa termina com uma verificação registrada em `validation.md`. Commits são feitos
apenas quando o responsável autorizar.

## Critérios de conclusão

- T001–T050 concluídas, com evidência em `validation.md`.
- SC-001 a SC-010 atendidos, ou marcados como pendentes com motivo (T050).
- Nenhuma vulnerabilidade crítica ou alta sem tratamento documentado.
- ADRs aceitos pelo responsável. Constitution e Spec Kit intactos.

## Limitações conhecidas

- Linux e Windows não são testados (sem CI). A garantia vem por construção: `.gitattributes`,
  scripts em Node e `node:path`.
- A verificação de fronteiras não detecta imports dinâmicos construídos em runtime.
- `dev`, `build` e `test` dos pacotes não têm o que executar até existir o primeiro produto.
- Varredura de secrets e auditoria são manuais e locais até a spec de CI.
