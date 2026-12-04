---
description: "Tasks — 005 Publicação em produção e deploy contínuo"
---

# Tasks: Publicação em produção e deploy contínuo

**Input**: `specs/005-production-deploy/` (spec.md, plan.md, research.md, data-model.md,
contracts/publicar.md, contracts/cabecalhos.md, contracts/workflow.md, quickstart.md)

**Prerequisites**: spec e plan.md; **ADR 0008 aceito pelo responsável** (T001); spec 004
integrada à `main` antes da primeira publicação (T051). Branch `005-production-deploy`.

**Tests**: pedidos pelo plano ("Testing") e pelos critérios SC-003, SC-004, SC-006 a
SC-008. Testes (`node:test`, Vitest, E2E) são escritos **antes** da implementação
correspondente e vistos falhando.

**Evidência**: toda saída de comando vai para `specs/005-production-deploy/validation.md`
(criado em T002). Nenhuma tarefa é marcada `[x]` sem evidência registrada.

**Servidor e GitHub**: tarefas marcadas **(responsável)** são feitas pelo responsável,
com autorização explícita, seguindo `infra/README.md`; o agente só escreve código,
modelos e documentação e confere saídas coladas por ele. Nunca registrar IP do servidor,
chave privada, destino do contato, senha SMTP nem conteúdo do arquivo de ambiente em
código, testes, specs, commits ou `validation.md`.

**Turborepo** (AGENTS.md): antes de mexer em `turbo.json` ou nos comandos do turbo, ler
`docs/` do pacote instalado (2.11.13). A decisão de publicar **não** usa o turbo
(research §2).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: User Story da spec.md (US1–US5)

## Phase 1: Setup

**Purpose**: aprovação estrutural e registro de evidências.

- [x] T001 Obter a aceitação do responsável para o ADR 0008 e atualizar o status para "Aceito (data)" em `docs/adr/0008-production-deploy.md` e no índice `docs/adr/README.md`; sem aceitação, parar aqui
- [x] T002 Criar `specs/005-production-deploy/validation.md` (cabeçalho, ambiente: versões de Node, pnpm e turbo, commit base) no formato de `specs/004-site-contact-form/validation.md`
- [x] T003 Acrescentar ao `package.json` da raiz, no script `test`, `node --test "infra/**/*.test.mjs"` depois do teste do verificador de fronteiras; confirmar com `pnpm test` que roda (zero testes por enquanto) e registrar em `validation.md`

---

## Phase 2: Foundational (pré-requisitos de toda publicação)

**Purpose**: pacotes publicáveis e o programa do servidor (receber, ativar, estado).
Nenhuma história começa antes.

### Testes primeiro

- [x] T004 [P] Escrever `infra/ci/empacotar.test.mjs` (`node:test`): gera `tar.gz` e `.sha256` de uma pasta temporária; recusa pasta com `.env` ou `.turbo` em qualquer nível, `*.test.ts` fora de `node_modules` (o zod publica os testes dele), link para fora (inclusive o que escapa através de outro link) e link quebrado; o SHA-256 bate com `crypto`; caminhos no arquivo são relativos (research §1, §6)
- [x] T005 [P] Escrever `infra/servidor/publicar.test.mjs` (`node:test`, raiz temporária em `NATIVCODE_RAIZ`, `pm2` falso em `NATIVCODE_PM2`) cobrindo, de contracts/publicar.md: validação de pedidos (código 2 para unidade, commit ou SHA fora das regras de `data-model.md` Unidade publicável e `data-model.md` Versão.commit, e para pedido desconhecido ou argumento a mais), `receber` (SHA errado → 5; limite 50 MB → 4; `.env`, caminho absoluto, `..`, link para fora (inclusive através de outro link, como `l -> .` + `m -> l/..`), link quebrado, vínculo físico ou arquivo gravado através de link → 6; conteúdo mínimo por unidade → 6; mesmo commit já no ar → 0 sem gravar nada, conforme `data-model.md` Versão.conteúdo), `ativar` (versão inexistente → 8; versão já no ar → 0 sem reiniciar; troca por `rename` sem estado intermediário; linha no `historico.log`; retenção de 5 nunca apagando a no ar nem a anterior, `data-model.md` Versão.dono e permissões `755/644`), `estado` (JSON do contrato) e trava (com a trava ocupada, espera e conclui quando ela é liberada; ocupada por mais de 120 s → 11, com o tempo de espera injetável no teste; trava com mais de 15 min é ignorada; `estado` não espera)

### Implementação

- [x] T006 Acrescentar `"files": ["src", "scripts", "!**/*.test.ts"]` em `apps/site/api/package.json`; rodar `pnpm --filter @nativcode/site-api deploy --prod --legacy <tmp>` (scratchpad) e registrar em `validation.md` a lista de arquivos do resultado, sem `.env`, `.turbo`, testes nem dependências de desenvolvimento; apagar a pasta temporária (research §6); depois, `pnpm install --frozen-lockfile` para restaurar o estado do workspace (achado de T003)
- [x] T007 Implementar `infra/ci/empacotar.mjs` (`node infra/ci/empacotar.mjs <unidade> <pasta> <destino>`: `tar.gz` com `tar -czf` e `<destino>.sha256`; recusas de T004) até T004 passar
- [x] T008 Implementar `infra/servidor/publicar.mjs` (Node 24, só `node:`; pedido de `SSH_ORIGINAL_COMMAND` ou de `process.argv`; raiz `NATIVCODE_RAIZ` ou `/srv/nativcode`) com `receber`, `ativar` (sem a verificação de saúde do `site-api`, que entra em T033), `estado`, trava, retenção e `historico.log` exatamente como contracts/publicar.md e `data-model.md` Versão (Versão.commit, Versão.conteúdo, Versão.dono), Versão no ar e Histórico, até T005 passar; nunca imprimir `process.env`
- [x] T009 Rodar `pnpm test` e `node --test "infra/**/*.test.mjs"`; registrar a saída em `validation.md`

**Checkpoint**: pacotes e programa do servidor testados localmente.

---

## Phase 3: User Story 1 - Site e Precifica no ar com HTTPS (Priority: P1) 🎯 MVP

**Goal**: os dois domínios servindo as versões publicadas, com HTTPS, redirecionamentos e
404 do próprio app, e o formulário entregando mensagens.

**Independent Test**: depois de uma publicação pelo caminho manual (T017), abrir os dois
endereços (com e sem `www`, com `http://`), um endereço inexistente, usar a calculadora e
enviar uma mensagem de teste (quickstart §2, linha US1).

- [x] T010 [P] [US1] Escrever `infra/nginx/nativcode-cabecalhos.conf` com os cabeçalhos de contracts/cabecalhos.md "Cabeçalhos em toda resposta" (com `always`), para incluir em **cada** `location` (research §9)
- [x] T011 [P] [US1] Escrever `infra/nginx/nativcode.com.br.conf`: `server` 80 (ACME em `/.well-known/acme-challenge/` de `/var/www/letsencrypt` e `301` para `https://nativcode.com.br$request_uri`); `server` 443 de `www` (`301`); `server` 443 de `nativcode.com.br` com `root /srv/nativcode/site/current`, `try_files $uri $uri/ =404`, `error_page 404 /404.html`, `server_tokens off`, cache de contracts/cabecalhos.md "Cache", `location`s de `/api/contato` e `/api/contato/saude` copiados de `apps/site/api/README.md` "Produção", e `include` do trecho de T010 em cada `location`; caminhos de certificado do Let's Encrypt
- [x] T012 [P] [US1] Escrever `infra/nginx/precifica.nativcode.com.br.conf`: igual a T011 para `precifica.nativcode.com.br` (sem `www`, sem `/api`), `root /srv/nativcode/precifica/current`, `try_files $uri $uri.html $uri/ =404`, `error_page 404 /404.html`
- [x] T013 [P] [US1] Escrever `infra/servidor/ecosystem.config.cjs` para o pm2 da conta `nativcode`: app `nativcode-site-api`, `cwd` `/srv/nativcode/site-api/current`, o Node da conta como programa (`interpreter: "none"`, `script` `/opt/nativcode/node/bin/node`, `args` `--env-file=/etc/nativcode/site-api.env src/servidor.ts`; corrigido na T017), `NODE_ENV=production`, modo fork, `max_memory_restart: "200M"` (research §5, §7; `data-model.md` Arquivo de ambiente do serviço de envio)
- [x] T014 [US1] Escrever `infra/README.md`, seção "Preparação do servidor" (um passo por item do quickstart §1, itens 2–7), cada passo com **o que fazer**, **como conferir** e **como desfazer**: DNS; conta `nativcode` e pastas (`data-model.md` Conta e credencial de publicação, Layout completo no servidor); Node 24 do tarball oficial conferido pelo `SHASUMS256.txt` e pm2 7.1.3 em `/opt/nativcode`, `pm2 startup systemd -u nativcode`, `pm2 save`; instalação de `publicar.mjs` em `/usr/local/lib/nativcode/` (root, 644) e da chave com `restrict,command=…`; Nginx (`nginx -t` antes de recarregar; conferir `open_file_cache`); `certbot certonly --webroot` e `deploy-hook` com `nginx -t && systemctl reload nginx` (conferir com `certbot renew --dry-run`); arquivo de ambiente (`data-model.md` Arquivo de ambiente do serviço de envio: dono, grupo e modo)
- [x] T015 [US1] Acrescentar a `infra/README.md` a seção "Publicação manual" (caminho de emergência e da primeira subida), começando pela verificação obrigatória da Constitution — `pnpm audit --prod --audit-level high`, `pnpm lint && pnpm typecheck && pnpm test && pnpm build` e os E2E dos apps web envolvidos, a partir de um checkout limpo do commit a publicar (sem publicar se algo falhar) —, `pnpm --filter @nativcode/site-api deploy --prod --legacy`, `node infra/ci/empacotar.mjs …`, cópia do pacote com o acesso de administrador do responsável (não com a chave da CI) e, no servidor, `sudo -u nativcode /opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs receber <unidade> <commit> <sha256> < pacote.tar.gz`, depois `… ativar …` e `… estado`; apagar o pacote copiado; e "Verificar o envio" com os comandos `verificar` e `enviar-teste` a partir de `/srv/nativcode/site-api/current` (quickstart §1, item 10)
- [x] T016 [US1] Atualizar a mensagem de `apps/site/web/scripts/verify-release.mjs` para apontar os comandos de "Verificar o envio" do `infra/README.md` em vez de `pnpm --filter …` no servidor, e trocar a linha "spec de publicação" pela referência à spec 005; ajustar `apps/site/web/scripts/verify-release.test.mjs` (teste primeiro, visto falhando); rodar os testes do site e registrar
- [x] T017 [US1] **(responsável)** Seguir `infra/README.md` "Preparação do servidor" (sem a liberação do site) e "Publicação manual" de `site-api`, `precifica` e `site`; colar as saídas de conferência (sem IP, chave, destino nem senha) e registrar em `validation.md`; conferir o teste independente da US1 e o envio da mensagem de teste
- [x] T018 [US1] (FR-027) Com o Precifica no ar, mudar `situacao` para `"disponivel"` em `apps/site/web/src/content/produtos.ts` (URL já é `https://precifica.nativcode.com.br`); atualizar os testes do site que dependem disso (teste primeiro); rodar lint, typecheck, testes, build e E2E do site e registrar

**Checkpoint**: US1 entregue pelo caminho manual; a automação vem na US2.

---

## Phase 4: User Story 2 - Publicar automaticamente ao fazer merge na `main` (Priority: P1)

**Goal**: push na `main` verifica e publica só as unidades afetadas, uma publicação por
vez, com registro do que está no ar.

**Independent Test**: merge de uma mudança visível só no Precifica → ela aparece em
produção sem ação manual, o site não é republicado e o outro sistema não é tocado
(quickstart §2, linhas US2).

- [x] T019 [P] [US2] Escrever `infra/ci/precisa-publicar.test.mjs` (`node:test`, com um repositório git temporário e `package.json` de exemplo): sem commit no ar → publica; commit no ar fora do histórico → publica; mudança só em `apps/precifica/web` → só `precifica`; só em `apps/site/api` → só `site-api` (o `site` **não**, apesar do `devDependency` de teste); só em `apps/site/web` → só `site`; em `packages/shared/*` → as unidades que o declaram como dependência `workspace:`; em `infra/**`, `.github/workflows/**`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.nvmrc` ou `turbo.json` da raiz → todas; só `specs/**` ou `docs/**` → nenhuma; `--forcar` (dispatch `acao=publicar`) → publica (research §2)
- [x] T020 [P] [US2] Escrever `infra/ci/smoke.test.mjs` (`node:test`, servidor HTTP local): por unidade, confere status, `Content-Type` e texto esperado das páginas de contracts/cabecalhos.md "Endereços", `404` em endereço inexistente, `GET /api/contato/saude` = `200` (`site-api`), validade do certificado de contracts/cabecalhos.md "Certificado" (≥ 14 dias, via `node:tls`, com o relógio injetável), até 3 tentativas com intervalo configurável; base dos endereços injetável para teste; saída sem segredos
- [x] T021 [US2] Implementar `infra/ci/precisa-publicar.mjs <unidade> <commit-no-ar|-> <commit> [--forcar]` (pastas das dependências `workspace:` lidas do `package.json` da unidade, ignorando dependências entre aplicações; `git diff --name-only`; imprime `sim` ou `não` e o motivo, e escreve `publicar=true|false` em `$GITHUB_OUTPUT` quando existir) até T019 passar
- [x] T022 [US2] Implementar `infra/ci/smoke.mjs <unidade>` (base padrão `https://nativcode.com.br` e `https://precifica.nativcode.com.br`) até T020 passar
- [x] T023 [US2] Resolver os SHAs de commit das versões do plan.md "Primary Dependencies" (`actions/checkout` v7.0.1, `actions/setup-node` v7.2.0, `pnpm/action-setup` v6.1.1, `actions/upload-artifact` v7.0.2, `actions/download-artifact` v8.0.2) com `gh api`, conferindo a regra das 24 h do ADR 0003; registrar versão → SHA em `validation.md`
- [x] T024 [US2] Escrever `.github/workflows/principal.yml` conforme contracts/workflow.md: gatilhos (`push` e `pull_request` em `main`, `workflow_dispatch` com `acao`, `unidade`, `versao`); `permissions: contents: read`; ações fixadas pelos SHAs de T023; job `verificar` (Node da `.nvmrc`, pnpm, `pnpm install --frozen-lockfile`, `pnpm audit --prod --audit-level high`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `playwright install --with-deps chromium` e `test:e2e` dos dois apps web, `pnpm deploy` do `site-api` e `infra/ci/empacotar.mjs` de cada unidade, artefatos com retenção de 7 dias); jobs `publicar-site-api`, `publicar-site` (depende do anterior com sucesso ou pulado) e `publicar-precifica` no ambiente `production`, só em `main` com `push`/`workflow_dispatch` (com `unidade` do job ou `todas`), checkout com `fetch-depth: 0` e `filter: blob:none`, cada um com `concurrency: { group: producao-<unidade>, cancel-in-progress: false }`; em cada um: chave em arquivo `600` a partir de `DEPLOY_SSH_KEY`, `known_hosts` de `DEPLOY_KNOWN_HOSTS`, `StrictHostKeyChecking=yes`, `estado` → `infra/ci/precisa-publicar.mjs` (sem mudança: termina com sucesso e "sem mudança desde <commit>" no resumo) → `receber` → `ativar` → `infra/ci/smoke.mjs`, chave apagada em `if: always()`; resumo em `$GITHUB_STEP_SUMMARY` (unidade, commit ou "sem mudança", anterior, smoke) sem endereço do servidor
- [x] T025 [US2] Acrescentar a `infra/README.md` a seção "GitHub": ambiente `production` com regra de branch só `main`, segredos e variáveis de contracts/workflow.md "Segredos e variáveis" (como gerar a chave ed25519 exclusiva e obter `DEPLOY_KNOWN_HOSTS` com `ssh-keyscan`, conferindo a impressão digital no console do VPS), proteção da branch `main` (PR obrigatório, verificação `verificar` exigida)
- [x] T026 [US2] Validar o workflow localmente: `pnpm test` (T019, T020 passando) e, se disponível, `actionlint` ou checagem de sintaxe YAML; abrir um PR de teste e registrar em `validation.md` que `verificar` roda (com o `pnpm audit`) e nenhum job de publicação roda no PR
- [x] T027 [US2] **(responsável)** Configurar o GitHub (T025); fazer merge de uma mudança só no Precifica e registrar em `validation.md`: só o Precifica foi publicado (os outros jobs com "sem mudança"), tempo merge → no ar, `estado` no servidor, levantamento sem diferença no outro sistema; depois um merge só em `specs/` com todos os jobs de publicação em "sem mudança"

**Checkpoint**: publicação automática funcionando para o Precifica e o `site-api`.

---

## Phase 5: User Story 3 - Voltar à versão anterior (Priority: P1)

**Goal**: rollback automático no smoke test com falha, rollback manual em segundos e volta
do serviço quando a saúde falha.

**Independent Test**: provocar falha do smoke test e ver a anterior voltar; pedir o
rollback manual de um app e ver só ele mudar (quickstart §2, linhas US3).

- [x] T028 [P] [US3] Acrescentar a `infra/servidor/publicar.test.mjs`: `reverter` sem commit volta à "anterior" do `historico.log`; com commit guardado vai a ele; sem anterior → 10 e nada muda; commit inexistente → 8; evento `reverter` registrado; reverter uma unidade não muda as outras
- [x] T029 [P] [US3] Acrescentar a `infra/servidor/publicar.test.mjs`: `ativar site-api` chama `pm2 startOrRestart ~/ecosystem.config.cjs --only nativcode-site-api` e `pm2 save` (pm2 falso em `NATIVCODE_PM2` registra a chamada) e espera `200` na saúde (porta local de teste via `NATIVCODE_SAUDE_URL` só nos testes); sem `200` em 10 s volta o link, reinicia de novo, registra `falha` e sai com 9
- [x] T030 [P] [US3] Acrescentar a `infra/ci/smoke.test.mjs`: com `SMOKE_FALHAR=<unidade>` o smoke procura um texto inexistente e falha só para aquela unidade
- [x] T031 [US3] Implementar `reverter` em `infra/servidor/publicar.mjs` até T028 passar
- [x] T032 [US3] Implementar `SMOKE_FALHAR` em `infra/ci/smoke.mjs` até T030 passar
- [x] T033 [US3] Implementar a verificação de saúde e a volta automática do `site-api` em `infra/servidor/publicar.mjs` até T029 passar (NFR-003: reinício e saúde em até 10 s)
- [x] T034 [US3] Em `.github/workflows/principal.yml`: nos três jobs de publicação, se o smoke falhar, `ssh … reverter <unidade>` e o job termina com erro, registrando a reversão no resumo; job `reverter` para `workflow_dispatch` com `acao=reverter` (recusa `unidade=todas`; `versao` opcional validada como 40 hexadecimais), seguido do smoke da unidade; `SMOKE_FALHAR` lido da variável do ambiente `production`
- [x] T035 [US3] Acrescentar a `infra/README.md` a seção "Rollback": pelo GitHub (`acao=reverter`), no servidor como `nativcode` (`node /usr/local/lib/nativcode/publicar.mjs reverter <unidade> [<commit>]`), e a correção definitiva por novo commit
- [ ] T036 [US3] **(responsável)** Executar os cenários US3 do quickstart §2 (falha provocada com `SMOKE_FALHAR=precifica` e remoção da variável depois; rollback manual do Precifica com tempo medido; durante uma publicação do `site-api`, enviar o formulário e confirmar a mensagem de falha da spec 004 na janela do reinício, NFR-003) e registrar em `validation.md`

**Checkpoint**: publicação automática com volta garantida.

---

## Phase 6: User Story 4 - Produção com proteções de segurança (Priority: P2)

**Goal**: CSP por hash em cada página, cabeçalhos conferidos a cada publicação, credencial
restrita e nenhum segredo em logs.

**Independent Test**: cabeçalhos e CSP conferidos com `curl -sI` e no navegador, sem
violações; tentativas de uso indevido da credencial recusadas; busca por segredos sem
resultado (quickstart §2, linhas US4).

### Testes primeiro

- [ ] T037 [P] [US4] Criar o pacote `packages/shared/csp-estatica` (`@nativcode/shared-csp-estatica`, `private`, `type: module`, `bin: { "csp-estatica": "./src/cli.mjs" }`, sem dependências de produção; `eslint.config.mjs`, `tsconfig.json`, `vitest.config.ts` com as configs da fundação; Vitest na mesma versão do site) e escrever `packages/shared/csp-estatica/src/csp.test.mjs`: hash SHA-256 base64 de cada `<script>` inline executável (sem `src`; `type` ausente, `text/javascript` ou `module`); JSON-LD e scripts com `src` ignorados; `<meta http-equiv>` inserida logo depois de `<meta charSet="utf-8"/>`; política exata de contracts/cabecalhos.md "CSP por página" com `form-action` configurável; idempotência (rodar duas vezes = mesmo resultado); erro com atributo `on…=`, sem `<meta charSet>` ou com outra CSP fora da posição; `pnpm install` e conferir `node scripts/check-boundaries.mjs`
- [ ] T038 [P] [US4] Escrever `apps/site/web/e2e/csp.spec.ts`: registra `securitypolicyviolation` (via `page.addInitScript`) e falha se houver alguma ao abrir `/`, `/privacidade/`, uma 404, trocar o tema, abrir o menu (polyfill do Popover quando aplicável) e enviar o formulário com e sem JavaScript; confere a `<meta>` de CSP na página
- [ ] T039 [P] [US4] Escrever `apps/precifica/web/e2e/csp.spec.ts`: o mesmo para `/`, uma 404 e o fluxo de cálculo e cópia do Precifica
- [ ] T040 [P] [US4] Acrescentar a `infra/ci/smoke.test.mjs`: o smoke confere os cabeçalhos de contracts/cabecalhos.md "Cabeçalhos em toda resposta" e "Cache" (HTML `no-cache`, `/_next/static/` imutável), a `<meta>` de CSP nas páginas e os redirecionamentos `http://`/`www` de "Endereços"; falta de qualquer um → falha

### Implementação

- [ ] T041 [US4] Implementar `packages/shared/csp-estatica/src/csp.mjs` e `src/cli.mjs` (`csp-estatica <out> --form-action self|none`; imprime `csp-estatica: <n> páginas, <m> hashes`) até T037 passar; `README.md` do pacote
- [ ] T042 [US4] Adicionar `@nativcode/shared-csp-estatica` (`workspace:*`, dev) e trocar o `build` para `next build && csp-estatica out --form-action self` em `apps/site/web/package.json` e `next build && csp-estatica out --form-action none` em `apps/precifica/web/package.json`; rodar o build e os E2E dos dois apps até T038 e T039 passarem; registrar o log da ferramenta e os resultados em `validation.md`. Se não for possível sem `unsafe-inline` em scripts, parar e voltar ao responsável (spec, risco 2)
- [ ] T043 [US4] Implementar as conferências de cabeçalhos, cache, CSP e redirecionamentos em `infra/ci/smoke.mjs` até T040 passar
- [ ] T044 [US4] Em `.github/workflows/principal.yml`, no job `verificar`, conferir que os pacotes não contêm `.env` (já em `empacotar.mjs`) e que nenhum arquivo versionado contém chave privada (`-----BEGIN .*PRIVATE KEY-----`); confirmar que nenhum segredo é referenciado fora dos jobs do ambiente `production` e que não há `set -x`
- [ ] T045 [US4] Acrescentar a `infra/README.md` a seção "Segurança": o que a chave pode e não pode fazer, como testar (quickstart §1 item 5: `estado` funciona; `ls`, encaminhamento de porta e unidade inválida recusados), como **revogar** a chave (apagar a linha do `authorized_keys` e o segredo do GitHub) e como trocá-la
- [ ] T046 [US4] **(responsável)** Executar os cenários US4 do quickstart §2 (`curl -sI` nos dois domínios; navegação com DevTools sem violações; testes da credencial; busca por segredos nos logs dos workflows) e registrar em `validation.md`

**Checkpoint**: produção conferida contra o contrato de segurança.

---

## Phase 7: User Story 5 - Preparar o servidor uma única vez (Priority: P2)

**Goal**: passo a passo completo e reversível, levantamento antes e depois, e liberação
única do site.

**Independent Test**: seguir o passo a passo e comparar os levantamentos de antes e depois:
só os itens desta spec mudaram e o outro sistema responde (quickstart §1, itens 1 e 12).

- [ ] T047 [P] [US5] Escrever `infra/servidor/levantamento.sh` (bash, só leitura, `set -euo pipefail`): versões de SO, Node do sistema, Nginx e certbot; `ss -ltnp`; para cada usuário com `~/.pm2`, nome, estado, reinícios e memória dos processos (sem variáveis de ambiente); `sshd -T` filtrado para `permituserenvironment` e `acceptenv` (contracts/publicar.md); `nginx -T | sha256sum` e a lista de `server_name`; `certbot certificates` (nomes e validade); `df -h`; `free -m`; `systemctl --failed`; saída com data no topo, pronta para `diff` (research §16)
- [ ] T048 [US5] Acrescentar `shellcheck infra/servidor/levantamento.sh` ao job `verificar` de `.github/workflows/principal.yml` e corrigir os avisos
- [ ] T049 [US5] Em `.github/workflows/principal.yml`, no job `publicar-site`: sem `vars.SITE_ENVIO_CONFIRMADO == 'true'`, terminar com erro e a mensagem que explica a liberação **antes** de enviar arquivos; com ela, rodar `pnpm --filter @nativcode/site-web verify:release -- --envio-confirmado` (research §14; `data-model.md` Liberação do site)
- [ ] T050 [US5] Completar `infra/README.md`: "Antes de começar" (levantamento "antes", com o comando exato e onde guardar a saída fora do repositório), "Liberação do site" (quickstart §1 itens 10–11), "Depois" (levantamento "depois" e `diff`), e revisar que **cada** passo tem conferir e desfazer; apontar este README em `apps/site/api/README.md` "Produção" no lugar dos modelos (que passam a ser os de `infra/`)
- [ ] T051 [US5] **(responsável)** Integrar a spec 004 à `main`; rodar o levantamento antes e depois da preparação e depois de uma publicação; criar `SITE_ENVIO_CONFIRMADO`; publicar o `site` pelo `workflow_dispatch`; registrar o `diff` resumido (sem segredos) em `validation.md` (SC-005)

**Checkpoint**: todas as histórias entregues e conferidas em produção.

---

## Final Phase: Polish & Cross-Cutting Concerns

- [ ] T052 [P] Atualizar `README.md` da raiz (estrutura com `infra/`, `.github/` e `packages/shared/csp-estatica`; "Bibliotecas compartilhadas"; seção "Publicação" apontando para `infra/README.md`) e `CLAUDE.md` (estrutura, comandos de `infra/`, `node --test "infra/**/*.test.mjs"`, publicação automática e rollback)
- [ ] T053 [P] Acrescentar notas de evidência, sem reescrever decisões: em `docs/adr/0006-institutional-site.md` (CSP de produção resolvida pela spec 005, `<meta>` por página) e em `specs/004-site-contact-form/` (FR-020 virou liberação única, spec 005 FR-025); evidências da implementação no fim de `docs/adr/0008-production-deploy.md`
- [ ] T054 Rodar a verificação completa `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, `pnpm format:check` e os E2E dos dois apps; registrar as saídas em `validation.md`
- [ ] T055 Revisar a cobertura da spec em `validation.md`: cada FR, NFR e SC com a tarefa e a evidência correspondentes; pendências explícitas
- [ ] T056 **(responsável)** Conferir a Definition of Done da Constitution (publicação e rollback independentes verificados, smoke test em produção feito) e registrar o resultado em `validation.md`

---

## Dependencies & Execution Order

- **Phase 1** → **Phase 2** → **US1 (Phase 3)**. US1 traz o servidor no ar pelo caminho
  manual e é pré-requisito de toda tarefa **(responsável)** seguinte.
- **US2 (Phase 4)**: código (T019–T026) depende só da Phase 2; T027 depende de T017.
- **US3 (Phase 5)**: T028–T033 dependem só da Phase 2 (T034 de T024); T036 depende de T027.
- **US4 (Phase 6)**: T037–T043 dependem só da Phase 2 (T043 de T022; T044 de T024) e
  podem correr em paralelo com US1–US3; o ideal é terminar T042 **antes** de T017, para a
  primeira publicação já sair com CSP. T046 depende de T027.
- **US5 (Phase 7)**: T047 pode começar logo; T048–T049 dependem de T024; T051 é a última
  tarefa no servidor (precisa da US1 e da US2).
- **Final Phase**: depois das histórias.

### Parallel Opportunities

- Phase 2: T004 ‖ T005; depois T006 ‖ T007, T008 em sequência por usar os testes de T005.
- US1: T010 ‖ T011 ‖ T012 ‖ T013, depois T014 → T015.
- US2: T019 ‖ T020 ‖ T023.
- US3: T028 ‖ T029 ‖ T030.
- US4: T037 ‖ T038 ‖ T039 ‖ T040 (e em paralelo com US1–US3).
- US5: T047 em paralelo com qualquer fase.
- Final: T052 ‖ T053.

```text
# Exemplo (Phase 2, testes primeiro):
T004 empacotar.test.mjs  |  T005 publicar.test.mjs
# Exemplo (US4, testes primeiro):
T037 csp.test.mjs  |  T038 site e2e/csp.spec.ts  |  T039 precifica e2e/csp.spec.ts  |  T040 smoke.test.mjs
```

## Implementation Strategy

- **MVP**: Phases 1–3 (servidor preparado e apps no ar pelo caminho manual, com rollback
  manual possível pela troca do link). Recomendado incluir T037–T042 (CSP) antes da
  primeira publicação.
- **Incremental**: US2 (automação) → US3 (rollback automático) → US4 (conferências de
  segurança) → US5 (levantamento e liberação) → Final, com commit por fase quando o
  responsável pedir.
- Cada fase termina com lint, typecheck, testes e build do que mudou, saída real em
  `validation.md`. Nada no servidor nem no GitHub sem o responsável.
