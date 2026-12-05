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

## Phase 2 — Foundational

### T004, T005 — Testes primeiro

Escritos antes do código. Primeira execução, sem `empacotar.mjs` nem `publicar.mjs`:

```text
$ node --test "infra/**/*.test.mjs"
ℹ tests 41
ℹ pass 1        # "recusa unidade desconhecida": passa porque o programa não existe
ℹ fail 40
```

Casos acrescentados durante a implementação (cada um escrito e visto falhando antes da
correção): `.test.ts` dentro de `node_modules` aceito e `.env` dentro dele recusado; link
do `pnpm deploy` para o próprio workspace fora do pacote; link que escapa através de
outro link (`l -> .` + `m -> l/..`), link quebrado e vínculo físico recusados.

### T006 — `files` no `site-api` e `pnpm deploy`

`apps/site/api/package.json`: `"files": ["src", "scripts", "!**/*.test.ts"]`.

```text
$ pnpm --filter @nativcode/site-api deploy --prod --legacy <scratchpad>/deploy-site-api
$ find . -path ./node_modules -prune -o -print | sort
.  ./README.md  ./package.json
./scripts  ./scripts/enviar-teste.ts  ./scripts/verificar.ts
./src  ./src/configuracao.ts  ./src/contato.ts  ./src/email.ts  ./src/limites.ts
./src/servidor.ts  ./src/validacao.ts
$ ls node_modules            # nodemailer -> .pnpm/…, zod -> .pnpm/…, .pnpm/{nodemailer@10.6.3,zod@4.6.7}
env: 0  turbo: 0  test.ts fora de node_modules: 0  test.ts em node_modules: 196
```

Sem `.env`, `.turbo`, testes do projeto nem dependências de desenvolvimento. Achados
(research §6): o zod publica 196 `*.test.ts`; e há o link
`node_modules/.pnpm/node_modules/@nativcode/site-api` para a pasta do monorepo, recusado
pelo `empacotar.mjs` na primeira tentativa (`link para fora da pasta`) e agora deixado
fora do pacote como única exceção. A pasta temporária foi apagada e o estado do
workspace restaurado:

```text
$ pnpm install --frozen-lockfile
$ grep -o '"dev": *[a-z]*' node_modules/.pnpm-workspace-state-v1.json
"dev": true
```

### T007 — `infra/ci/empacotar.mjs`

```text
$ node --test infra/ci/empacotar.test.mjs
ℹ tests 16
ℹ pass 16
ℹ fail 0
```

Com a saída real do `pnpm deploy`: `site-api.tar.gz` com 1107 entradas, 1,6 MB, nenhuma
com caminho absoluto, `..`, `._*` ou `@nativcode`.

### T008 — `infra/servidor/publicar.mjs`

```text
$ node --test infra/servidor/publicar.test.mjs
ℹ tests 32
ℹ pass 32
ℹ fail 0
ℹ duration_ms 4403
```

Achados corrigidos durante a implementação:

- `fs.readdirSync({ recursive: true })` segue links para pastas: um pacote com `l -> .`
  travava o `receber` para sempre (o teste ficou parado até o tempo limite). Troca por
  um percurso que não entra em links.
- `fs.realpathSync` resolve `l/..` como texto e aceitava `m -> l/..`, que o sistema (e o
  Nginx) resolve para fora da versão. Troca por `fs.realpathSync.native`; a mesma
  conferência física foi para o `empacotar.mjs`.

Publicação de ponta a ponta numa raiz temporária, com os pacotes reais do commit
`076fde4` (`out/` do site e do Precifica e o `pnpm deploy` do `site-api`; pm2 trocado por
`/usr/bin/true`):

```text
empacotar: site site.tar.gz 358726 bytes
empacotar: precifica precifica.tar.gz 218062 bytes
receber: conferido receber: extraído receber: site 076fde4… guardado [0]      ativar: no ar [0]
receber: conferido receber: extraído receber: precifica 076fde4… guardado [0] ativar: no ar [0]
receber: conferido receber: extraído receber: site-api 076fde4… guardado [0]  ativar: no ar [0]
$ publicar estado            # site, site-api, precifica: no_ar 076fde4, 1 guardada cada
$ cd site-api/current && node -e "import('zod'); import('nodemailer')"
zod function nodemailer function
servidor.ts ok               # node --check; nenhum .env* na versão
```

### T009 — Verificação

```text
$ pnpm test                                   (exit 0)
ℹ tests 14   ℹ pass 14   ℹ fail 0      # scripts/check-boundaries.test.mjs
ℹ tests 48   ℹ pass 48   ℹ fail 0      # infra/**/*.test.mjs
@nativcode/site-web:test:       Test Files 5 passed (5)
@nativcode/precifica-web:test:  Test Files 4 passed (4)
@nativcode/site-api:test:       Test Files 7 passed (7)
 Tasks:    3 successful, 3 total

$ node --test "infra/**/*.test.mjs"          (exit 0)
ℹ tests 48   ℹ pass 48   ℹ fail 0

$ pnpm lint                                   (exit 0)
check-boundaries: 5 pacote(s) verificado(s), nenhuma violação.
 Tasks:    3 successful, 3 total
```

## Phase 3 — US1 (parte do agente: T010–T016)

### Achado antes de T013: primeira ativação do `site-api`

Com `pm2 restart nativcode-site-api`, a primeira publicação do serviço falharia (código
9): ainda não há processo para reiniciar. O `ativar` passou a rodar
`pm2 startOrRestart ~/ecosystem.config.cjs --only nativcode-site-api` (inicia na primeira
vez, reinicia nas seguintes) e `pm2 save` (o `pm2-nativcode` restaura o serviço depois
de reiniciar o servidor, também quando a primeira publicação vem da CI). Teste escrito
antes e visto falhando:

```text
✖ ativar site-api: inicia ou reinicia pelo ecosystem e salva a lista do pm2
ℹ tests 33   ℹ pass 32   ℹ fail 1
# depois da mudança
ℹ tests 33   ℹ pass 33   ℹ fail 0
```

Atualizados: contracts/publicar.md (`ativar`, passo 4), research §5 e §7, T029.

### T010–T013 — Nginx e pm2

- `infra/nginx/nativcode-cabecalhos.conf`, `nativcode.com.br.conf`,
  `precifica.nativcode.com.br.conf`; `infra/servidor/ecosystem.config.cjs`.
- `ecosystem.config.cjs` carregado com Node: `nativcode-site-api`, `cwd`
  `/srv/nativcode/site-api/current`, `interpreter` `/opt/nativcode/node/bin/node` (trocado na T017),
  `node_args` `--env-file=/etc/nativcode/site-api.env`, fork, 1 instância, 200M.
- **Sem conferência local do Nginx**: não há `nginx` nesta máquina e o Docker não estava
  rodando. A sintaxe é conferida com `nginx -t` no servidor antes de recarregar
  (`infra/README.md`, passos 5 e 6), e o comportamento (redirecionamentos, 404,
  cabeçalhos) pelas conferências do passo 6 e pelo smoke test (US2).

### T014, T015 — `infra/README.md`

"Preparação do servidor" (DNS, conta e pastas, Node e pm2, programa e chave,
certificados, Nginx, arquivo de ambiente; cada passo com fazer, conferir e desfazer) e
"Publicação manual" (verificação obrigatória, pacotes, servidor, "Verificar o envio",
site, limpeza). Ordem ajustada em relação à T014: certificados antes do Nginx final,
com um `server` 80 temporário só para o desafio do Let's Encrypt, porque os `server` 443
apontam para arquivos de certificado que ainda não existiriam (`nginx -t` falharia).
O `authorized_keys` fica com dono `root` (644): a conta `nativcode` não consegue
alterá-lo.

### T016 — `verify:release`

Teste primeiro (`apps/site/web/scripts/verify-release.test.mjs`):

```text
× sem --envio-confirmado: falha e explica o que rodar no servidor
× aponta a spec 005 para domínio, HTTPS, cabeçalhos e smoke test
Tests  2 failed | 2 passed (4)
# depois da mudança
Tests  4 passed (4)
```

### Verificação

```text
$ pnpm lint        (exit 0)   check-boundaries: nenhuma violação; Tasks: 3 successful
$ pnpm typecheck   (exit 0)   Tasks: 3 successful
$ pnpm test        (exit 0)
ℹ tests 14   ℹ pass 14   ℹ fail 0      # check-boundaries
ℹ tests 49   ℹ pass 49   ℹ fail 0      # infra
@nativcode/precifica-web:test:  Tests  177 passed (177)
@nativcode/site-api:test:       Tests  83 passed (83)
@nativcode/site-web:test:       Tests  45 passed (45)
$ prettier --check "**/*.{ts,tsx,md}"   All matched files use Prettier code style!
```

Pendentes: T017 (responsável, no servidor) e T018 (depois do Precifica no ar).

## Phase 3 — US1 (T017 no servidor, T018)

### T017 — Preparação do servidor e primeira publicação manual (2026-12-04)

Feita pelo responsável no terminal do navegador da Hostinger, guiada passo a passo, com o
agente rodando as partes locais. Sem IP, chave, e-mail nem senha neste registro.

Antes (para provar que nada do outro sistema mudou): Node e pm2 do `root` `v24.13.0` e
`6.0.14`; `/usr/bin/node` `v18.19.1`; unidades `pm2-devtrack` e `pm2-root`; Nginx
1.24.0 com `default` e `devtrack` em `sites-enabled`; certbot 2.9.0 com timer; devtrack
`307`, shop-pilot `200`.

| Passo                  | Conferido                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Envio dos arquivos     | `sha256sum -c` dos três pacotes: `OK`. Identidade do servidor conferida pelo fingerprint ED25519 visto no próprio servidor antes de aceitar a chave.                                                                                                                                                                                                                                                       |
| 1. DNS                 | `@`, `www` e `precifica` com o IPv4 do VPS; sem `AAAA`.                                                                                                                                                                                                                                                                                                                                                    |
| 2. Conta e pastas      | `nativcode` só no próprio grupo, senha bloqueada (`L`), sem `sudo`; `/srv/nativcode` `nativcode:nativcode 755`, `/etc/nativcode` `root:nativcode 750`, `/var/www/letsencrypt` `root:root 755`.                                                                                                                                                                                                             |
| 3. Node e pm2          | Node `v24.23.0` (`gpgv`: Good signature; `sha256sum`: OK) e pm2 `7.1.3` em `/opt/nativcode`; `pm2-nativcode` `enabled` e `active`. Node/pm2 do `root` iguais ao "antes".                                                                                                                                                                                                                                   |
| 4. Programa e chave    | `publicar.mjs` `root` 644 (`touch` pela `nativcode`: Permission denied); `estado` com tudo `null`; `sshd -T`: `permituserenvironment no`, `acceptenv LANG LC_*`, sem `allowusers`/`allowgroups`. Chave nova e exclusiva (`nativcode-ci`), `authorized_keys` `root:root 644` com `restrict,command=…`. Pela chave: `estado` → JSON; `ls` → `pedido recusado (código 2)`; sem comando → recusado, sem shell. |
| 5. Certificados        | `nativcode.com.br` + `www` e `precifica.nativcode.com.br` até 2027-03-04; `renew --dry-run --cert-name` dos dois: succeeded; os dois certificados antigos sem mudança.                                                                                                                                                                                                                                     |
| 6. Nginx               | `nginx -t` ok; `http://`, `www` e `http://precifica` → `301` para o `https://` certo; HSTS, CSP do Nginx, `X-Frame-Options`; `Server: nginx` sem versão; devtrack `307` e shop-pilot `200` como antes.                                                                                                                                                                                                     |
| 7. Arquivo de ambiente | `root:nativcode 640`, legível pela `nativcode`, 7 variáveis (só os nomes conferidos).                                                                                                                                                                                                                                                                                                                      |

Publicação manual do commit `43dd6ca0158fdb068bb359397e4ab71bc458521e` (verificação local
completa antes: `pnpm audit` sem vulnerabilidades; lint, typecheck, testes, build; E2E
Precifica 118 passed, site 189 passed e 13 skipped por projeto):

- `site-api` e `precifica`: `receber` conferido/extraído/guardado e `ativar: no ar`.
- **Achado**: o `site-api` ficou `online` no pm2 (0 reinícios, logs vazios) sem ouvir na
  4310 (`saude 000`). Causa: com `interpreter: node` o pm2 carrega `src/servidor.ts` por
  dentro do processo dele, e `if (import.meta.main) principal();` não roda. Reproduzido
  localmente com o pm2 7.1.3 (`interpreter: node` → `000`; Node como programa,
  `interpreter: "none"` → `200`, inclusive com `startOrRestart` duas vezes). Corrigido em
  `infra/servidor/ecosystem.config.cjs` com teste antes (`infra/servidor/ecosystem.test.mjs`,
  visto falhando) e no exemplo de `apps/site/api/README.md`. No servidor: arquivo
  reinstalado, `pm2 delete` + `start` + `save` → `saude 200`.
- "Verificar o envio": `verificar` → `ok`; `enviar-teste` → mensagem recebida.
- `verify:release -- --envio-confirmado` (site igual ao `43dd6ca`): exit 0, nenhum bloqueio
  automático.
- `site`: `receber` e `ativar: no ar`.

Conferido pelo agente nos endereços públicos:

```text
https://nativcode.com.br/                    200   <title>NativCode — Problemas reais. Soluções simples.</title>
https://nativcode.com.br/privacidade/        200
https://nativcode.com.br/nao-existe-123      404   <title>Página não encontrada — NativCode</title>
https://precifica.nativcode.com.br/          200   <title>Precifica — calcule o preço de venda do seu produto</title>
https://precifica.nativcode.com.br/nao-…     404
https://nativcode.com.br/api/contato/saude   200
http://nativcode.com.br/x, http://www…/x, https://www…/x   301 → https://nativcode.com.br/x
http://precifica.nativcode.com.br/x          301 → https://precifica.nativcode.com.br/x
https://nativcode.com.br/privacidade         301 → https://nativcode.com.br/privacidade/
Cabeçalhos: HSTS, CSP (frame-ancestors/object-src/base-uri), X-Frame-Options DENY, nosniff,
Referrer-Policy, Permissions-Policy, COOP; páginas no-cache; /_next/static immutable.
Certificado: CN nativcode.com.br, SAN nativcode.com.br e www, até 2027-03-04.
```

No navegador (responsável): `http://` e `www` terminam em `https://nativcode.com.br`;
endereço inexistente mostra a página "não encontrada"; formulário enviado com confirmação na
página e mensagem recebida; Precifica usado no navegador.

Pendente fora desta tarefa: o teste de encaminhamento de porta da chave da CI
(`-L 10022:localhost:22` deve ser recusado) e a limpeza dos pacotes em `/tmp` do servidor.

### T018 — Precifica disponível no site

Testes primeiro (`derive.test.ts`, `render.test.tsx`, `e2e/us2-produtos.spec.ts`,
`e2e/seo.spec.ts`), vistos falhando (3 testes de unidade). Um quarto teste
(`derive.test.ts`, "estado real: … makesOffer") só apareceu na verificação completa depois
da mudança e foi atualizado em seguida. `situacao: "disponivel"` em
`apps/site/web/src/content/produtos.ts`. O estado vazio continua coberto com registros de
teste.

```text
$ pnpm lint && pnpm typecheck && pnpm test && pnpm build   (exit 0)
ℹ tests 14 ℹ fail 0      # check-boundaries
ℹ tests 51 ℹ fail 0      # infra (com ecosystem.test.mjs)
@nativcode/precifica-web:test:  Tests  177 passed (177)
@nativcode/site-web:test:       Tests  47 passed (47)
@nativcode/site-api:test:       Tests  83 passed (83)
$ pnpm exec turbo run test:e2e --filter=@nativcode/site-web   (exit 0)
189 passed, 13 skipped
```

O site publicado ainda é o do `43dd6ca` (sem o card do Precifica): a versão com a T018
precisa ser publicada.

## Phase 4 — US2: publicação automática (T019–T026)

### T019, T020 — testes primeiro

`infra/ci/precisa-publicar.test.mjs` (repositório git temporário com os `package.json` do
monorepo) e `infra/ci/smoke.test.mjs` (servidor HTTPS local com certificado gerado pelo
`openssl` para `localhost`, aceito via `NODE_EXTRA_CA_CERTS`; relógio em `SMOKE_AGORA`).
Vistos falhando antes da implementação:

```text
$ node --test infra/ci/precisa-publicar.test.mjs infra/ci/smoke.test.mjs
# tests 37
# pass 4      # os 4 que só exigem código diferente de 0 ou saída sem segredo
# fail 33
```

### T021, T022 — implementação

```text
$ node --test infra/ci/precisa-publicar.test.mjs
# tests 23
# pass 23
# fail 0
$ node --test infra/ci/smoke.test.mjs
# tests 14
# pass 14
# fail 0
```

Smoke contra produção (só `GET` e conexão TLS, nenhum envio), com as versões publicadas na
T017:

```text
$ node infra/ci/smoke.mjs site        # exit 0
  ok GET https://nativcode.com.br/ 200 text/html
  ok GET https://nativcode.com.br/privacidade/ 200 text/html
  ok GET https://nativcode.com.br/nao-existe-72ed0bf4 404 text/html
  ok certificado de nativcode.com.br válido até 2027-03-04 (89 dias)
  ok certificado de www.nativcode.com.br válido até 2027-03-04 (89 dias)
$ node infra/ci/smoke.mjs site-api    # exit 0
  ok GET https://nativcode.com.br/api/contato/saude 200 application/json
  ok certificado de nativcode.com.br válido até 2027-03-04 (89 dias)
$ node infra/ci/smoke.mjs precifica   # exit 0
  ok GET https://precifica.nativcode.com.br/ 200 text/html
  ok GET https://precifica.nativcode.com.br/nao-existe-40236ed0 404 text/html
  ok certificado de precifica.nativcode.com.br válido até 2027-03-04 (89 dias)
```

Achado (fora desta fase): a 404 do Precifica é a página padrão do Next, em inglês
("404: This page could not be found."), enquanto contracts/cabecalhos.md fala em página
"não encontrada" do Precifica. O smoke confere que é a 404 do app (tem "Precifica"; a do
Nginx não tem), não o idioma.

### T023 — ações fixadas por SHA

Resolvidas com `gh api repos/<ação>/git/ref/tags/<versão>` (tag anotada do
`pnpm/action-setup` desreferenciada até o commit) em 2026-12-04. Todas são a versão mais
recente (`releases/latest`) e foram publicadas há mais de 24 h (ADR 0003):

| Ação                        | Versão | Publicada            | Commit                                     |
| --------------------------- | ------ | -------------------- | ------------------------------------------ |
| `actions/checkout`          | v7.0.1 | 2026-07-20T15:10:05Z | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| `actions/setup-node`        | v7.2.0 | 2026-12-02T02:48:31Z | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| `pnpm/action-setup`         | v6.1.1 | 2026-11-03T13:50:23Z | `73e46992e05b19abd31f2f3c20e0e7370d762115` |
| `actions/upload-artifact`   | v7.0.2 | 2026-10-07T10:08:14Z | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` |
| `actions/download-artifact` | v8.0.2 | 2026-10-07T10:09:51Z | `9000827ccba6bdab643e8b6fd33ac0654aef8333` |

### T024, T025 — workflow e seção "GitHub"

`.github/workflows/principal.yml` conforme contracts/workflow.md. Os três jobs de
publicação compartilham os passos por uma âncora YAML (`&passos-de-publicacao`); a unidade
vem de `env.UNIDADE`. `defaults.run.shell: bash` (com `pipefail`). A volta automática no
smoke com falha e o job `reverter` ficam para a T034; a exigência de
`SITE_ENVIO_CONFIRMADO` no `publicar-site`, para a T049. Seção "GitHub" em
`infra/README.md` (ambiente `production` só para `main`, segredos e `known_hosts` conferido
pela impressão digital no console do VPS, ruleset da `main` com `verificar` obrigatório).

### T026 — validação local

```text
$ actionlint -verbose .github/workflows/principal.yml   # com shellcheck no PATH
verbose: Found 0 parse errors in 0 ms for .github/workflows/principal.yml
verbose: Found total 0 errors in 521 ms for .github/workflows/principal.yml
$ pnpm format:check
All matched files use Prettier code style!
$ pnpm lint
check-boundaries: 5 pacote(s) verificado(s), nenhuma violação.
 Tasks:    3 successful, 3 total                                  (exit 0)
$ pnpm typecheck                                                  (exit 0)
$ pnpm test                                                       (exit 0)
ℹ tests 14 ℹ pass 14 ℹ fail 0     # check-boundaries
ℹ tests 88 ℹ pass 88 ℹ fail 0     # infra (51 + precisa-publicar 23 + smoke 14)
@nativcode/site-api:test:       Tests  83 passed (83)
@nativcode/precifica-web:test:  Tests  177 passed (177)
@nativcode/site-web:test:       Tests  47 passed (47)
$ pnpm build
 Tasks:    2 successful, 2 total                                  (exit 0)
```

Os apps não mudaram nesta fase; E2E não rodados de novo (último resultado na T018).

### T026 — primeira execução no PR #6 (run 47370542460)

`verificar` falhou no E2E; os três `publicar-*` ficaram `skipped` (correto em PR).
Passaram: instalação, `pnpm audit --prod --audit-level high`, lint, typecheck, testes,
build e instalação do Chromium.

```text
✘ [celular] e2e/us6-dispositivos.spec.ts:57 › texto a 200% sem rolagem horizontal, com erro e com preço longo
  Expected: <= 320   Received: 343
precifica-web: 1 failed, 117 passed
site-web: 2 "failed" (frame.evaluate: Test ended) — interrompidos pelo turbo depois da falha do Precifica
```

**Achado (Precifica, spec 002, critério de texto a 200% em 320 px)**: defeito real, que só
aparece com a fonte padrão do Linux (DejaVu Sans, mais larga que a do macOS). Reproduzido
na imagem oficial `mcr.microsoft.com/playwright:v1.65.2-noble` com `fonts-dejavu-core`
(sem ela, a fonte padrão é a WenQuanYi e o teste passa). Já na página inicial, sem digitar
nada, a página tinha 343 px: título "Resultado" (271 px), selo "Aguardando dados", legendas
das etapas e o ícone do resumo "Como calculamos". Itens de flex não encolhem abaixo da
palavra mais longa, então o `overflow-wrap: break-word` do `body` não tinha efeito neles.

Correção (modern-web-guidance "form-factor-adaptation": `break-word` no texto e
`min-inline-size: 0` nos itens que não são controles; `anywhere` descartado por quebrar
palavras comuns): `min-w-0` no título e no selo do resultado; legenda das etapas e resumo
"Como calculamos" em grid com a coluna do texto `minmax(0,1fr)`. Uma primeira tentativa,
com o texto dentro de um `<span>`, quebrou 10 testes que localizam o resumo pelo texto e
foi descartada.

```text
# Linux (container, DejaVu Sans), E2E completo do Precifica
antes da correção:  1 failed, 117 passed
depois da correção: 118 passed
# macOS
$ pnpm --filter @nativcode/precifica-web run lint        (exit 0)
$ pnpm --filter @nativcode/precifica-web run typecheck   (exit 0)
$ pnpm --filter @nativcode/precifica-web exec vitest run
      Tests  177 passed (177)
$ pnpm --filter @nativcode/precifica-web exec playwright test
  118 passed
```

Workflow: o passo de E2E passou a usar `turbo run test:e2e --continue=dependencies-successful`
(docs do turbo 2.11.13, `reference/run.mdx`): a falha de um app não interrompe o E2E do
outro, e o passo continua falhando. `actionlint`: sem erros.

### T026 — segunda execução no PR #6 (run 47374176480, commit `f4d135d`)

`principal` concluído com **sucesso** em 4 min 21 s (16:17:01Z → 16:21:22Z). `verificar`
passou inteiro; `publicar-site-api`, `publicar-site` e `publicar-precifica` ficaram
`skipped` (PR nunca publica nem recebe os segredos do ambiente `production`).

```text
Vulnerabilidades (sem alta nem crítica)   No known vulnerabilities found
pnpm lint        Tasks: 3 successful, 3 total
pnpm typecheck   Tasks: 3 successful, 3 total
pnpm test        ℹ tests 14 (fronteiras) · ℹ tests 88 (infra)
                 precifica 177 passed · site 47 passed · site-api 83 passed
pnpm build       Tasks: 2 successful, 2 total
E2E              precifica 118 passed · site 189 passed, 13 skipped · Tasks: 4 successful
Pacotes          site-api.tar.gz 1563096 bytes · site.tar.gz 355155 bytes · precifica.tar.gz 216691 bytes
Artefatos        pacote-site-api, pacote-site, pacote-precifica (retenção de 7 dias)
```

## T027 — primeira publicação automática

### Merge do PR #6 antes dos segredos (run 47376128635, commit `90cb539`)

O merge foi feito antes de configurar o ambiente `production`. `verificar` passou;
`publicar-site-api` e `publicar-precifica` falharam em "Versão no ar"
(`ssh/config line 2: no argument after keyword "hostname"`: `DEPLOY_HOST` ainda não existia),
antes de qualquer conexão; `publicar-site` foi pulado. Nada mudou no servidor.

Configuração do GitHub conferida com `gh api` depois: ambiente `production` com política
de branch só `main`; segredos do ambiente `DEPLOY_HOST`, `DEPLOY_KNOWN_HOSTS`,
`DEPLOY_SSH_KEY` (só nomes) e nenhum segredo de repositório; ruleset `main` ativo no branch
padrão, sem bypass, com `deletion`, `non_fast_forward`, `pull_request` (0 aprovações) e
`required_status_checks` (`verificar`, GitHub Actions, sem exigir branch atualizado). A
impressão digital ed25519 do servidor no `known_hosts` foi conferida pelo responsável.

### Reexecução dos jobs com falha (2026-12-04T17:18Z)

```text
publicar-precifica  success
  no ar: 43dd6ca…  →  sim: precifica: .github/workflows/principal.yml mudou (automação de publicação)
  precifica.tar.gz: OK · receber: conferido · extraído · guardado (90cb539…)
  trava: outra operação em andamento, aguardando     # site-api ao mesmo tempo: fila, sem erro
  ativar: no ar
  smoke precifica: ok (/, 404 do app, certificado até 2027-03-04)
publicar-site-api   failure
  receber: conferido
  conteúdo recusado: tipo de entrada não suportado (./node_modules/.pnpm/nodemailer@10.6.3/
    node_modules/nodemailer/dist/cjs/addressparser/index.d.ts) (código 6)
publicar-site       skipped (site-api falhou)
```

**Achado**: o pacote do `site-api` gerado na CI tinha 215 entradas de vínculo físico
(`tar -tvzf … | grep ' link to '`): no Linux o pnpm liga arquivos de conteúdo igual ao
mesmo arquivo do store (os `.d.ts` de `dist/cjs` e `dist/esm` do nodemailer), e o GNU tar
grava o segundo como vínculo. O servidor recusou corretamente (contracts/publicar.md); no
Mac (T017) o pnpm usa clones do APFS e o problema não aparecia. O `site-api` no ar continua
o da T017.

Correção: `infra/ci/empacotar.mjs` empacota uma cópia da pasta (`fs.cpSync`,
`verbatimSymlinks`), que cria arquivos independentes e mantém os links simbólicos. Teste
antes (`empacotar.test.mjs`, "vínculos físicos viram arquivos comuns"), visto falhando
(16/17) e depois passando (17/17). Prova com o pacote real da CI, no Linux:

```text
# mcr.microsoft.com/playwright:v1.65.2-noble, tar (GNU tar) 1.35
vínculos na origem: 282          # pacote da CI extraído
empacotar: site-api site-api.tar.gz 1608428 bytes
entradas de vínculo no pacote novo: 0
receber: conferido / extraído / guardado   (publicar.mjs, NATIVCODE_RAIZ temporária)  exit 0
$ pnpm lint   (exit 0)
$ pnpm test   (exit 0)  ℹ tests 14 · ℹ tests 89 (infra) · site 47 · site-api 83 · precifica 177
```

### Merge do PR #7 (run 47386727173, commit `65a7340`) — primeira publicação automática completa

Merge às 17:24:45Z; run concluído com sucesso às 17:29:12Z (**4 min 27 s** do merge ao fim
do último smoke test). Nenhuma ação manual.

```text
verificar           success  17:24:52Z → 17:28:17Z
publicar-site-api   success  no ar 43dd6ca… → receber/ativar 65a7340… → smoke site-api: ok (saúde 200, certificado)
publicar-precifica  success  no ar 90cb539… → receber/ativar 65a7340… → smoke precifica: ok (/, 404 do app, certificado)
publicar-site       success  no ar 43dd6ca… → receber/ativar 65a7340… → smoke site: ok (/, /privacidade/, 404, certificados nativcode e www)
```

Decisão: as três publicaram porque `infra/ci/empacotar.mjs` (automação de publicação)
mudou desde a versão no ar. O `site-api` saiu antes do `site`; o `precifica` em paralelo.
O site no ar agora tem o card do Precifica (T018): `href="https://precifica.nativcode.com.br"`
na página inicial.

### Merge só no Precifica — PR #8 (run 47387883037, commit `74bb1b6`)

PR #8 (página 404 do Precifica em português) muda só `apps/precifica/web`. Merge às
17:31:14Z; run concluído às 17:35:20Z: **4 min 6 s** do merge ao Precifica no ar e
conferido (NFR-001: ≤ 20 min). Nenhuma ação manual.

```text
verificar           success  17:31:21Z → 17:34:40Z
publicar-precifica  success  no ar 65a7340… → sim: apps/precifica/web/e2e/nao-encontrada.spec.ts mudou (pasta da unidade)
                             receber: conferido / extraído / guardado (74bb1b6…) · ativar: no ar
                             smoke precifica: ok (/, 404 do app, certificado até 2027-03-04)
publicar-site-api   success  não: site-api: sem mudança desde 65a7340…   (download, receber/ativar e smoke pulados)
publicar-site       success  não: site: sem mudança desde 65a7340…       (download, receber/ativar e smoke pulados)
$ curl -s https://precifica.nativcode.com.br/nao-existe-x | grep -o '<title>[^<]*</title>'
<title>Página não encontrada — Precifica</title>
```

`estado` no servidor (colado pelo responsável), antes e depois do run:

```text
                antes (depois do PR #7)              depois (PR #8)
site            no_ar 65a7340… anterior 43dd6ca…     igual
site-api        no_ar 65a7340… anterior 43dd6ca…     igual
precifica       no_ar 65a7340… anterior 90cb539…     no_ar 74bb1b6… (desde 17:35:13Z) anterior 65a7340…
                                                     guardadas: 74bb1b6, 65a7340, 90cb539, 43dd6ca
```

Outros sistemas do servidor depois das publicações (17:28Z e 17:35Z), conferidos pelo
responsável às ~17:45Z (só leitura; sem nomes de processos):

```text
$ ps -eo user,pid,etime,cmd | grep -E 'PM2 v|pm2'
nativcode   PM2 v7.1.3  03:31:25        # o desta spec (T017)
root        PM2 v6.0.14 20-11:22:42
devtrack    PM2 v7.1.0  11:09:41
$ pm2 ls                                # conta root
1 processo, online, uptime 20D, ↺ 0
$ ps --ppid <daemon devtrack> -o pid,etime,stat,cmd
2 processos, Ssl, ELAPSED 11:13:57 e 11:13:56
$ nginx -T 2>/dev/null | sha256sum      # referência para as próximas publicações
702350ed9ab56cd566ef29835de3e5cde5dc3d88eb8d35a6268ddd1db5ed0f0d
```

Nenhum processo de outra conta foi reiniciado pelas publicações; a publicação não recarrega
o Nginx (FR-019, FR-026).

### Merge só em `specs/` — PR #9 (run 47391321157, commit `b38c97f`)

Merge às 17:50:28Z; run concluído com sucesso às 17:54:09Z. Nenhuma unidade publicada:
download do pacote, `receber`/`ativar` e smoke pulados nos três jobs.

```text
publicar-precifica  success  não: precifica: sem mudança desde 74bb1b6…
publicar-site-api   success  não: site-api: sem mudança desde 65a7340…
publicar-site       success  não: site: sem mudança desde 65a7340…
```

**T027 concluído**: GitHub configurado (T025); merge só no Precifica publicou só o Precifica
em 4 min 6 s (os outros dois "sem mudança"); `estado` antes e depois mostra só o Precifica
mudando; outros sistemas do servidor sem reinício; merge só em `specs/` sem nenhuma
publicação. Pendências fora da US2: volta automática quando o smoke falha (T034) e
exigência de `SITE_ENVIO_CONFIRMADO` no `publicar-site` (T049).

## US3 — rollback (T028–T035)

Testes escritos antes do código (T028–T030). Primeira execução, sem a implementação:

| Arquivo                            | Resultado                                                              |
| ---------------------------------- | ---------------------------------------------------------------------- |
| `infra/servidor/publicar.test.mjs` | 34 passaram, **12 falharam** (todos os novos de `reverter` e da saúde) |
| `infra/ci/smoke.test.mjs`          | 14 passaram, **1 falhou** (`SMOKE_FALHAR`)                             |

O teste novo "site e precifica não consultam a saúde" já passava (o código antigo não
consultava nada); ele protege contra regressão.

Depois da implementação (T031–T033): `publicar.test.mjs` 46/46 e `smoke.test.mjs` 15/15.
Uma primeira versão da espera da saúde parava ~250 ms antes do prazo (o teste "sem 200
no prazo" pegou); corrigida para consultar até o fim do prazo.

- **`reverter <unidade> [<commit>]`** (T031): sem commit, volta à "anterior" da última
  ativação bem-sucedida; com commit, a uma versão guardada. Sem anterior → 10; versão não
  guardada → 8; já no ar → 0 sem mudar nada; registra `reverter … ok|falha`; não aplica a
  retenção (nenhuma versão é apagada ao reverter); só a unidade pedida muda.
- **Saúde do `site-api`** (T033): depois de `pm2 startOrRestart` e `pm2 save`, consulta
  `http://127.0.0.1:4310/api/contato/saude` a cada 250 ms por até 10 s (NFR-003). Sem
  `200` (inclusive conexão recusada) → volta o link, reinicia de novo, registra `falha` e
  sai com 9. Vale para `ativar` e `reverter`. Nos testes, o prazo é 1,5 s
  (`NATIVCODE_SAUDE_ESPERA_MS`, acrescentada ao contrato junto com `NATIVCODE_SAUDE_URL`).
- **`SMOKE_FALHAR`** (T032): com o nome de uma unidade, o smoke dela procura um texto que
  não existe e falha; as outras unidades não mudam; vazia não faz nada; valor que não é
  unidade → código 2 (erro de digitação não passa em silêncio).
- **Workflow** (T034), `actionlint` 1.7.12 (com shellcheck) sem erros:
  - nos três jobs de publicação, o passo "Reverter (smoke com falha)" roda só quando o
    smoke falhou, pede `reverter <unidade> <versão que estava no ar>` e o job termina com
    erro; o resumo mostra "Revertido para `<commit>`" ou "Reversão falhou";
  - `SMOKE_FALHAR` vem de `vars.SMOKE_FALHAR` (ambiente `production`) só no passo do smoke
    da publicação;
  - job `reverter` (só `workflow_dispatch`, `acao=reverter`, `main`): recusa `todas`, valida
    `versao` (vazio ou 40 hexadecimais), mostra o `estado` antes e depois e roda o smoke da
    unidade. Os valores do formulário chegam aos comandos só por variáveis de ambiente.
  - Passos expandidos das âncoras YAML conferidos: os três jobs de publicação com
    "Reverter (smoke com falha)"; o `reverter` com "Pedido → checkout → setup-node →
    Acesso ao servidor → Reverter → Smoke test → Apagar a chave → Resumo".
- **README** (T035): seção "Rollback" (automático, pelo GitHub, no servidor, correção
  definitiva) e "Atualizar o programa no servidor".

Verificação completa no Mac (Node 24): `pnpm format:check`, `pnpm lint`, `pnpm typecheck`
e `pnpm test` passaram (infra: 103 testes, 0 falhas; fronteiras: 14).

**Antes do T036**, o `publicar.mjs` do servidor precisa ser reinstalado com a versão
deste commit (infra/README.md, "Atualizar o programa no servidor"): o instalado na T017
recusa `reverter` (código 2) e não confere a saúde.

## T036 — cenários US3 em produção (parcial)

**Programa do servidor reinstalado** antes do merge do PR #11. O arquivo foi baixado no
servidor do commit `dea816a` e conferido por SHA-256 antes do `install`: `3a90d70a…5deb`
(antes, `54335de8…`, o da T017). O `estado` saiu igual antes e depois.

**Merge do PR #11** (run `47402431205`, commit `ad7f131`, 18:52:58Z → 18:57:27Z): as três
unidades foram publicadas (mudou `.github/workflows/`). O `site-api` passou pela nova
conferência de saúde no `ativar`, e os três smoke tests passaram.

**Rollback manual do Precifica** (`acao=reverter`, `unidade=precifica`, `versao` vazio):

| Run           | Antes     | Depois    | Troca no servidor | Smoke         | Pedido → fim do job |
| ------------- | --------- | --------- | ----------------- | ------------- | ------------------- |
| `47407021583` | `ad7f131` | `74bb1b6` | 19:19:34Z         | ok (1ª tent.) | 38 s                |
| `47408753063` | `ad7f131` | `74bb1b6` | 19:29:23Z         | ok (1ª tent.) | 28 s                |

O tempo pedido pelo cenário é < 1 min. Só o job `reverter` rodou: `verificar` e as três
publicações foram puladas, e o site não mudou.

**Rollback automático** (`SMOKE_FALHAR=precifica`; `acao=publicar`, `unidade=precifica`):

- Primeira tentativa (run `47407624043`): a variável foi criada como `SMOKER_FALHAR`. O
  smoke recebeu `SMOKE_FALHAR` vazio, passou, e a publicação foi normal (Precifica de
  `74bb1b6` para `ad7f131`). A variável foi corrigida e o Precifica foi revertido à mão
  (run `47408753063`, acima) para repetir o teste.
- Teste válido (run `47408978282`, job vermelho, como esperado):

| Hora (UTC) | Evento                                                                    |
| ---------- | ------------------------------------------------------------------------- |
| 19:34:26   | `ad7f131` no ar (`ativar: no ar`); antes, `74bb1b6`                       |
| 19:34:26   | smoke: `SMOKE_FALHAR=precifica, falha provocada para o teste de rollback` |
| 19:34:40   | smoke falhou depois de 3 tentativas (texto inexistente ausente)           |
| 19:34:43   | "Reverter (smoke com falha)": `reverter: no ar`, Precifica em `74bb1b6`   |
| 19:34:46   | job encerrado com erro: "smoke com falha: precifica voltou para 74bb1b6…" |

A versão com falha ficou no ar por ~17 s (3 tentativas do smoke + reversão). Os jobs do
site e do site-api foram pulados (SC-004).

- A variável `SMOKE_FALHAR` foi apagada: o ambiente `production` ficou sem variáveis
  (conferido por `gh api …/environments/production/variables` → `[]`).
- Precifica publicado de novo (run `47410088777`, 19:40:13Z): `74bb1b6` → `ad7f131`, smoke
  ok, `SMOKE_FALHAR` vazio no passo do smoke.

**Formulário durante o reinício do `site-api` (NFR-003): dispensado.** O responsável
relatou a mensagem de falha no formulário. Porém, entre 19:35Z e 19:41Z, a única execução
foi a do Precifica (`47410088777`), e não houve nenhum `reverter` nem publicação do
`site-api` desde 18:57Z. Ou seja, o erro não coincidiu com um reinício do serviço. Às
19:40Z, `smoke.mjs site-api` passou (saúde `200`). O cenário precisa ser repetido com
`acao=reverter`, `unidade=site-api`.

Depois de 19:41Z, o responsável enviou o formulário de novo, sem nenhum workflow rodando, e a
mensagem foi enviada. O erro anterior foi pontual e sem causa identificada: não houve
reinício do serviço naquele momento.

O cenário do formulário na janela de reinício do `site-api` (`acao=reverter`,
`unidade=site-api`) **não foi executado em produção**. Nenhuma execução de `reverter` ou
publicação do `site-api` aconteceu depois de 19:41Z. Em 2026-12-04, o responsável
dispensou o cenário e pediu para marcar o T036. A dispensa se apoia em:

- testes automáticos da saúde (T029, `publicar.test.mjs`): reinício, espera de `200` em
  até 10 s, volta do link e código 9 sem resposta, inclusive com conexão recusada;
- a publicação do `site-api` no merge do PR #11 (run `47402431205`), que passou pela
  conferência de saúde no servidor e pelo smoke test.

Fica sem medição em produção a mensagem do formulário durante a janela do reinício
(NFR-003). Para medir depois, o roteiro está no quickstart §2.

**T036 concluído**, com a dispensa acima.

## US4 — proteções de segurança (T037–T045)

Testes escritos antes do código; primeira execução, sem a implementação:

| Teste                                           | Resultado sem a implementação                                          |
| ----------------------------------------------- | ---------------------------------------------------------------------- |
| `packages/shared/csp-estatica/src/csp.test.mjs` | falhou: módulo `csp.mjs` inexistente                                   |
| `apps/precifica/web/e2e/csp.spec.ts`            | 4 falharam (sem `<meta>` de CSP); 2 passaram (o fluxo, sem CSP ativa)  |
| `infra/ci/smoke.test.mjs`                       | 16 falharam (cabeçalhos, cache, `<meta>`, estático, redirecionamentos) |

Depois da implementação:

- **`@nativcode/shared-csp-estatica`** (T037, T041): 18/18 testes (hash por script
  inline executável, JSON-LD e `src` de fora, posição da `<meta>`, política exata,
  idempotência, erros de `on…=`, charset ausente e CSP fora da posição; CLI com resumo,
  sem gravar nada em caso de erro, código 2 para argumentos inválidos). `pnpm install` e
  `check-boundaries`: 6 pacotes, nenhuma violação.
- **Build** (T042): `next build && csp-estatica out --form-action self|none`. Log da
  ferramenta (build com `--force`):

  ```text
  @nativcode/site-web:build: csp-estatica: 8 páginas, 9 hashes
  @nativcode/precifica-web:build: csp-estatica: 3 páginas, 4 hashes
  ```

  Mesmos números medidos no research §8. Os hashes bastaram: nada de `'unsafe-inline'` em
  scripts (risco 2 da spec não se confirmou). O cache do Turborepo invalida o build dos
  apps quando a ferramenta muda (hash de `@nativcode/precifica-web#build` de
  `4fcfbb1d…` para `bbc67802…` ao editar `csp.mjs`, `--dry=json`), então o `turbo.json`
  não mudou.

- **E2E com a CSP ativa** (T038, T039): `csp.spec.ts` do site 14/14 (páginas, 404, tema,
  menu com e sem o polyfill do Popover, formulário com e sem JavaScript) e do Precifica
  6/6 (páginas, 404, cálculo e cópia). Todos os E2E: Precifica 130 passaram; site 203
  passaram e 13 pulados (os mesmos de antes).
- **Smoke** (T040, T043): 32/32. Confere os 7 cabeçalhos de "Cabeçalhos em toda resposta"
  (valor repetido, como `nosniff, nosniff`, conta como um só), `Cache-Control` `no-cache`
  no HTML e `public, max-age=31536000, immutable` num arquivo de `/_next/static/` citado
  pela página inicial, a `<meta>` de CSP com scripts só por hash e os 301 com caminho e
  consulta de `http://nativcode`, `http://www` e `https://www` (site) e
  `http://precifica`.
- **Smoke contra produção antes do merge** (somente leitura): `site-api` ok (cabeçalhos
  de segurança na resposta do serviço); site e Precifica com cabeçalhos, redirecionamentos
  e certificados ok e **sem `<meta>` de CSP**, que chega com o merge deste trabalho.
  Achado: a saúde do serviço responde `X-Content-Type-Options: nosniff, nosniff` (o
  serviço e o Nginx põem o cabeçalho); inofensivo, aceito pelo smoke.
- **Workflow** (T044): passo "Nenhuma chave privada versionada" no `verificar` (`git grep`
  sem resultados hoje); `infra/ci/workflow.test.mjs` (5 testes) garante segredos só em
  jobs do ambiente `production` (nunca no `verificar`), nenhum `set -x`, nenhum
  `pull_request_target` e permissões só de leitura. Conferido por mutação: tirar
  `environment: production` do `publicar-precifica` faz o teste falhar ("usa segredos
  fora de production"). `.env` nos pacotes: já recusado pelo `empacotar.mjs`.
  `actionlint` sem erros.
- **README** (T045): seção "Segurança" (o que a chave pode e não pode, como testar,
  revogar e trocar; segredos; CSP e cabeçalhos).

Verificação completa no Mac (Node 24): `pnpm format:check`, `lint`, `typecheck` e `test`
passaram (infra: 125 testes; fronteiras: 14).

**Atenção ao reverter:** versões anteriores a este trabalho (até `ad7f131`) não têm a
`<meta>` de CSP. Voltar a uma delas pelo `reverter` funciona, mas o smoke test do job
falha (documentado no README, "Segurança").

### T046 — cenários US4 em produção (quickstart §2)

Feito em 2026-12-04, depois do merge do PR #13 (`c61b80e`). A run de push que veio em
seguida (`47418240350`) publicou as três unidades com sucesso.

**Cabeçalhos e CSP (SC-006).** Conferido aqui com `node infra/ci/smoke.mjs` contra
produção, só leitura. As três unidades passaram na primeira tentativa:

- `site` e `precifica`: página inicial, `/privacidade/` e 404 com os cabeçalhos,
  `no-cache` e a `<meta>` de CSP.
- `/_next/static/` com cache imutável.
- 301 de `http://` e `www` preservando caminho e consulta.
- Certificados válidos até 2027-03-04.
- `site-api`: saúde 200 com os cabeçalhos.

Navegação com o DevTools (páginas, tema, menu, formulário e cálculo e cópia do
Precifica): 0 violações de CSP, segundo o responsável.

**Credencial restrita (SC-008).** Feito pelo responsável com uma chave de teste
temporária, que entrou no `authorized_keys` com o mesmo prefixo `restrict,command=…` da
chave da CI. O arquivo passou a ter 2 linhas.

| Pedido                                      | Resultado                                     |
| ------------------------------------------- | --------------------------------------------- |
| `estado`                                    | JSON; as 3 unidades em `c61b80e`              |
| `ls`                                        | `pedido recusado (código 2)`                  |
| `estado outra`                              | `pedido recusado (código 2)`                  |
| `receber outra`                             | `pedido recusado (código 2)`                  |
| sem comando                                 | `PTY allocation request failed`; recusado (2) |
| `-N -L 10022:localhost:22` + `ssh -p 10022` | `Connection closed by ::1 port 10022`         |

A primeira tentativa de `estado` deu timeout de rede e a segunda funcionou; não é achado.
Depois do teste, segundo o responsável, a linha da chave de teste saiu do
`authorized_keys`, as cópias locais foram apagadas e a chave da CI continuou
funcionando.

**Segredos (SC-007).** Conferido aqui nos logs das runs `47418240350` e `47417636749`:
0 ocorrências de chave privada, chave pública SSH, `@gmail.com` e `SMTP_*`/
`CONTATO_DESTINO` com valor. Os segredos aparecem como `***` (21 e 3 vezes). No
repositório: 0 chaves privadas; as 2 ocorrências de `@gmail.com` são o padrão de busca
citado na spec 004. A busca pelos valores reais (destino do contato e endereço do
servidor) foi feita pelo responsável, sem os valores passarem por aqui: nada encontrado,
segundo o responsável.

## US5 — preparação única do servidor (T047–T050)

Testes escritos antes do código; primeira execução, sem a implementação:

| Teste                                      | Resultado sem a implementação                                         |
| ------------------------------------------ | --------------------------------------------------------------------- |
| `infra/ci/workflow.test.mjs` (3 novos)     | 2 falharam (sem `shellcheck` no `verificar`; sem "Liberação do site") |
| `infra/servidor/levantamento.test.mjs` (4) | escritos junto com o script; conferidos por mutação (abaixo)          |

Depois da implementação:

- **Levantamento** (T047): `infra/servidor/levantamento.sh` (bash, `set -euo pipefail`,
  só como root). `shellcheck` sem avisos. Rodado num contêiner Ubuntu 24.04 (nginx,
  sshd, Node 18 do sistema, um pm2 falso cujo `jlist` traz um aviso antes do JSON e
  variáveis "secretas"; `--cap-add SYS_PTRACE`, que o root de um servidor de verdade já
  tem):
  - 9 seções, código 0. Portas sem pid. `sshd -T` com `permituserenvironment no` e
    `acceptenv LANG`/`LC_*`. Hash do `nginx -T` e `server_name`. Certbot "(ausente)".
  - pm2: uma linha por processo, em ordem de nome (`alfa stopped reinícios=0
memória=0MB`, `zeta online reinícios=3 memória=50MB`). Variáveis do `jlist` na
    saída: 0 ocorrências. Conta sem daemon: "(daemon parado)", sem chamar o pm2. `pm2.pid`
    apontando para um processo que não é Node: recusado.
  - Sem root: mensagem e código 2.
  - Testes estáticos (4/4): só leitura (redirecionamento só para `/dev/null`; nada de
    `rm`, `systemctl` fora de `--failed`, `nginx -s`, `certbot` fora de `certificates`),
    `jlist` sempre pelo filtro, só com o daemon no ar, seções do research §16. Conferidos
    por mutação: `echo x > /tmp/a`, `systemctl restart nginx`, `"$pm2" jlist` sem filtro
    e `"$pm2" jlist | cat` fazem o teste falhar.
- **Workflow** (T048, T049): passo "Levantamento do servidor (shellcheck)" no
  `verificar`; passo "Liberação do site" nos passos de publicação, só com
  `env.UNIDADE == 'site'`, depois do `setup-node` e **antes** de "Acesso ao servidor".
  Sem `vars.SITE_ENVIO_CONFIRMADO == true`: `::error::` com a explicação e `exit 1`. Com
  ela: `node apps/site/web/scripts/verify-release.mjs --envio-confirmado` (o mesmo
  script do `pnpm --filter @nativcode/site-web verify:release`, sem precisar de pnpm nem
  dependências no job). Mutações: tirar o `if`, a flag ou o `shellcheck` faz o teste
  falhar. `actionlint` sem erros.
- **README** (T050): seções "Antes de começar" (cópia de `infra/` e levantamento "antes"
  em `~/levantamento-antes.txt` no servidor, fora do repositório), "GitHub → 4. Liberação
  do site" e "Depois da preparação" (levantamento "depois", `diff` e a tabela das
  diferenças esperadas). Cada passo da preparação e do GitHub tem conferir e desfazer; a
  "Publicação manual" aponta como conferir (`pub estado`, smoke) e desfazer (Rollback).
  `apps/site/api/README.md` "Produção" aponta para `infra/README.md` e para os modelos
  de `infra/` no lugar dos blocos de exemplo.

Verificação completa no Mac (Node 24): `pnpm format:check`, `lint` (fronteiras: 6
pacotes, nenhuma violação), `typecheck`, `test` (fronteiras: 14; infra: 132) e `build`
(`csp-estatica`: site 8 páginas e 9 hashes; Precifica 3 e 4) passaram.

**Atenção ao integrar:** depois do merge, todo push na `main` falha no job
`publicar-site` até a variável `SITE_ENVIO_CONFIRMADO=true` existir no ambiente
`production`. O envio já foi conferido em produção (US1, "Verificar o envio"), então a
variável pode ser criada **antes** do merge.

### T051 — liberação do site e levantamento em produção (SC-005)

Feito em 2026-12-04 pelo responsável (servidor e GitHub), depois do merge do PR #15
(`67e3314`). A spec 004 já estava na `main` (serviço de envio no ar desde a US1).

**Liberação do site.** O envio já tinha sido conferido em produção na US1 ("Verificar o
envio"). O responsável criou `SITE_ENVIO_CONFIRMADO=true` no ambiente `production` antes
do merge.

| Run           | Pedido                         | Resultado                                                                                                                                      |
| ------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `47432812701` | push do merge                  | `site-api` e `precifica` publicados em `67e3314`, smoke ok. `site`: "Liberação do site" ok (variável `true`), falha em "Versão no ar" (abaixo) |
| `47442112250` | `workflow_dispatch` `site`     | "Liberação do site": "Nenhum bloqueio automático"; `c61b80e` → `67e3314`; smoke ok                                                             |
| `47443191609` | `workflow_dispatch` `todas`    | as três já em `67e3314`: `receber`/`ativar` "já no ar" (nada trocado); smoke ok nas três                                                       |
| `47444975501` | `reverter` `site-api`          | `67e3314` → `c61b80e`; smoke ok                                                                                                                |
| `47445106348` | `workflow_dispatch` `site-api` | `c61b80e` → `67e3314` (recebido, conferido, ativado); smoke ok                                                                                 |

Achado: na run do merge, o SSH do job `publicar-site` deu `Connection timed out` cerca de
35 s depois das conexões dos outros dois jobs. Como falhou antes da decisão, nada foi
enviado e o site ficou em `c61b80e`. Nas runs seguintes, a mesma sequência conectou
normalmente. Causa não confirmada; tratado como caso isolado. Se voltar a acontecer,
conferir no servidor ufw, fail2ban e `journalctl -u ssh` nesse horário.

**Levantamento** (`infra/servidor/levantamento.sh`, como root, saídas só no servidor, em
`~/levantamento-*.txt`). Comparado seção por seção (md5 de cada seção); no
`validation.md` entram só os nomes das seções e as contagens.

| Comparação                                                               | Seções que mudaram | Detalhe                                                                                                       |
| ------------------------------------------------------------------------ | ------------------ | ------------------------------------------------------------------------------------------------------------- |
| "antes" (23:00 UTC) × "depois" de `todas` sem troca (23:06)              | Memória            | Pedido de versão já no ar não muda nada no servidor                                                           |
| "antes" (23:00 UTC) × "depois2", após reverter e republicar o `site-api` | pm2, Memória       | No pm2, 2 linhas diferentes, as 2 do `nativcode-site-api`. Outro sistema igual (processos, estado, reinícios) |

Iguais nas duas comparações: Versões, Portas, sshd, Nginx (hash do `nginx -T` e
`server_name`), Certificados, Disco e Unidades com falha. O levantamento encontrou o pm2
de todas as contas (0 "não encontrado").

**Pendência explícita:** não há levantamento de **antes da preparação**. O script foi
escrito depois de o servidor estar preparado (US1 a US4), então esse retrato não existe
mais. O SC-005 fica comprovado para publicações e rollbacks (troca real de versão e
reinício do serviço sem afetar o outro sistema). Para a preparação, a evidência é a do
"conferir" de cada passo, registrada na US1.

## Final Phase — Polish (T052–T056)

### T052, T053 — documentação

- `README.md` da raiz: estado dos três apps (no ar), estrutura com `infra/`, `.github/` e
  `packages/shared/csp-estatica`, `pnpm test` com os testes de `infra/`, fronteiras em CI
  e a seção "Publicação" (unidades, PR × push × `workflow_dispatch`, comando forçado,
  liberação do site), apontando para `infra/README.md`.
- `CLAUDE.md`: comandos de `infra/` (`node --test "infra/**/*.test.mjs"`, `shellcheck`,
  `empacotar.mjs`) e rollback; estrutura e publicação automática já estavam lá.
- Notas de evidência, sem mudar decisões: ADR 0006 "Evidências da spec 005" (CSP de
  produção por `<meta>` em cada página); spec 004 FR-020 (virou liberação única, spec 005
  FR-025); ADR 0008 "Evidências da implementação" (no fim).

### T054 — verificação completa (2026-12-05, commit base `a6b8702` + T052/T053)

Mac, Node `v24.23.0`, pnpm `11.25.0`. As tarefas `lint`, `typecheck`, `test` e `build`
vieram do cache do Turborepo (só documentação mudou desde a última execução); os E2E
rodaram com `--force`, com build novo.

```text
$ pnpm format:check
All matched files use Prettier code style!      # depois de `prettier --write README.md`

$ pnpm lint && pnpm typecheck && pnpm test && pnpm build      # exit 0
check-boundaries: 6 pacote(s) verificado(s), nenhuma violação.
lint       Tasks: 4 successful, 4 total
typecheck  Tasks: 4 successful, 4 total
test       ℹ tests 14 / pass 14 / fail 0            (fronteiras)
           ℹ tests 132 / pass 132 / fail 0          (infra/**/*.test.mjs)
           csp-estatica 18 passed · precifica 177 passed · site 47 passed · site-api 83 passed
build      @nativcode/precifica-web:build: csp-estatica: 3 páginas, 4 hashes
           @nativcode/site-web:build: csp-estatica: 8 páginas, 9 hashes
           Tasks: 2 successful, 2 total

$ shellcheck infra/servidor/levantamento.sh        # sem avisos

$ pnpm exec turbo run test:e2e --force --continue=dependencies-successful \
    --filter=@nativcode/precifica-web --filter=@nativcode/site-web           # exit 0
@nativcode/precifica-web:test:e2e:   130 passed (19.0s)
@nativcode/site-web:test:e2e:   13 skipped
@nativcode/site-web:test:e2e:   203 passed (31.1s)
 Tasks:    4 successful, 4 total
```

Os 13 pulados do site são os mesmos de antes (US4).

### T055 — cobertura da spec

"Testes" são automáticos (`pnpm test`, E2E, `workflow.test.mjs`); "Produção" são as
conferências registradas acima, com a seção ou run.

| Item    | Tarefas                | Evidência                                                                                                                                                               |
| ------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-001  | T024, T027             | Produção: merges dos PRs #7 e #8 publicaram sem ação manual (runs `47386727173`, `47387883037`)                                                                         |
| FR-002  | T024, T026             | Job `verificar` (lint com fronteiras, typecheck, testes, build, E2E); PR #6 com E2E vermelho não publicou (run `47370542460`)                                           |
| FR-003  | T024, T026             | PR #6: `publicar-*` `skipped` (runs `47370542460`, `47374176480`); `workflow.test.mjs`                                                                                  |
| FR-004  | T019, T021, T027       | `precisa-publicar.test.mjs`; produção: PR #8 só Precifica, PR #9 (só `specs/`) nada publicado                                                                           |
| FR-005  | T024, T051             | `workflow_dispatch` `site`, `todas` e `site-api` (runs `47442112250`, `47443191609`, `47445106348`)                                                                     |
| FR-006  | T005, T008, T024       | `publicar.test.mjs` (trava: espera, tempo limite, trava abandonada); `concurrency` por unidade; produção: "trava: … aguardando" na reexecução do PR #6                  |
| FR-007  | T004, T006, T007, T024 | `empacotar.test.mjs`; pacotes da CI com SHA-256 conferido no `receber`; o servidor não compila (T017, US2)                                                              |
| FR-008  | T005, T008             | `publicar.test.mjs` ("rename atômico", `releases/<commit>`, SHA-256 diferente → nada gravado)                                                                           |
| FR-009  | T006, T013, T029, T033 | `files` + `pnpm deploy --prod` (T006); `ecosystem.test.mjs`; `pm2 startOrRestart --only nativcode-site-api`; outros pm2 sem reinício (US2, PR #8)                       |
| FR-010  | T004, T013, T017       | `empacotar.mjs` e `publicar.mjs` recusam `.env`; arquivo `root:nativcode 640` fora das versões (T017)                                                                   |
| FR-011  | T005, T008             | `publicar.test.mjs` ("retenção guarda 5 versões e nunca apaga a no ar nem a anterior")                                                                                  |
| FR-012  | T008, T024, T034       | Resumo do job (`GITHUB_STEP_SUMMARY`) e `historico.log`/`estado` no servidor (US2, PR #8)                                                                               |
| FR-013  | T020, T022, T040, T043 | `smoke.test.mjs` (32); smoke em toda publicação, sem enviar mensagem                                                                                                    |
| FR-014  | T030, T032, T034, T036 | Produção: falha provocada (run `47408978282`), Precifica de volta em ~17 s                                                                                              |
| FR-015  | T028, T031, T034, T035 | `publicar.test.mjs` (reverter); produção: runs `47407021583`, `47408753063`, `47444975501`                                                                              |
| FR-016  | T011, T012, T017, T043 | Smoke: 301 de `http://` e `www` preservando caminho; HTTPS nos dois domínios (T046)                                                                                     |
| FR-017  | T014, T017             | Certbot com timer; `renew --dry-run` dos dois certificados ok (T017); válidos até 2027-03-04                                                                            |
| FR-018  | T011, T017             | `location = /api/contato` e `/api/contato/saude` em `nativcode.com.br.conf`; serviço só em `127.0.0.1:4310`                                                             |
| FR-019  | T014, T024             | `publicar.mjs` não toca Nginx/certificados; hash do `nginx -T` igual antes e depois (US2, T051)                                                                         |
| FR-020  | T011, T012, T040, T043 | Smoke: HTML `no-cache`, `/_next/static/` `immutable` (T046)                                                                                                             |
| FR-021  | T037–T043              | `csp.test.mjs` (18); `csp.spec.ts` site 14/14 e Precifica 6/6; smoke com `<meta>` em produção; 0 violações no DevTools, segundo o responsável                           |
| FR-022  | T014, T017, T045, T046 | Conta sem senha nem `sudo`; chave com `restrict,command=…`; testes da credencial (T046)                                                                                 |
| FR-023  | T024, T025             | Segredos só no ambiente `production`; `StrictHostKeyChecking yes` com `known_hosts`; `workflow.test.mjs`                                                                |
| FR-024  | T014, T015, T047, T050 | `infra/README.md` (preparação com conferir e desfazer, levantamento antes/depois)                                                                                       |
| FR-025  | T049, T051             | `workflow.test.mjs`; `SITE_ENVIO_CONFIRMADO` criada; site publicado (run `47442112250`)                                                                                 |
| FR-026  | T014, T017, T051       | Outros pm2 sem reinício (US2); levantamento: outro sistema igual (T051)                                                                                                 |
| FR-027  | T018                   | Card do Precifica `disponivel` com link no site em produção (PR #7)                                                                                                     |
| NFR-001 | T027                   | 4 min 27 s (PR #7) e 4 min 6 s (PR #8), meta ≤ 20 min                                                                                                                   |
| NFR-002 | T031, T036             | Rollback manual 38 s e 28 s; troca por `rename` atômico                                                                                                                 |
| NFR-003 | T029, T033, T036       | `publicar.test.mjs` (saúde em até 10 s, volta do link). **Pendência**: mensagem do formulário durante o reinício não medida em produção (dispensa do responsável, T036) |
| NFR-004 | T008, T017             | Servidor só extrai e troca links; sem compilação nem `install` (contracts/publicar.md)                                                                                  |
| NFR-005 | T044, T046             | Busca nos logs e no repositório (SC-007, T046)                                                                                                                          |
| NFR-006 | T023, T024             | Ações por SHA (T023); `permissions: contents: read`; `workflow.test.mjs`                                                                                                |
| NFR-007 | T010–T015, T050        | `infra/nginx/`, `infra/servidor/`, `infra/ci/` versionados; `infra/README.md` cita cada um                                                                              |
| SC-001  | T017, T046             | HTTPS válido nos dois; `enviar-teste` recebido (T017, "Verificar o envio")                                                                                              |
| SC-002  | T027                   | Merges dos PRs #7, #8, #11, #13 e #15 no ar sem ação manual (exceto o timeout de SSH do site no #15, T051)                                                              |
| SC-003  | T024, T026             | `publicar-*` dependem de `verificar`; PR #6 vermelho sem publicação                                                                                                     |
| SC-004  | T036                   | Rollback automático (run `47408978282`) e manual < 1 min                                                                                                                |
| SC-005  | T047, T051             | Levantamento antes × depois de publicação e rollback. **Pendência**: sem levantamento de antes da preparação (T051)                                                     |
| SC-006  | T043, T046             | Smoke contra produção; 0 violações de CSP, segundo o responsável                                                                                                        |
| SC-007  | T044, T046             | Runs `47418240350`, `47417636749`: 0 chaves, 0 `@gmail.com`, segredos como `***`                                                                                        |
| SC-008  | T046                   | Chave de teste: `estado` ok; `ls`, unidade inválida, sem comando e túnel recusados                                                                                      |

Pendências explícitas (nenhuma bloqueia a publicação):

1. **NFR-003**: a mensagem do formulário durante a janela de reinício do `site-api` não
   foi medida em produção; roteiro no quickstart §2.
2. **SC-005**: não há levantamento de antes da preparação; a evidência da preparação é o
   "conferir" de cada passo (T017).
3. **Timeout de SSH** no `publicar-site` do merge do PR #15: isolado, sem causa
   confirmada (T051).
4. **README do Precifica** (`apps/precifica/web/README.md`, "Limitações e pendências")
   ainda diz "Não publicado"; fora do escopo de T052, fica para o responsável decidir
   junto com a pendência de métricas que o mesmo item cita.

### T056 — Definition of Done (conferida pelo responsável)

| Item da Constitution                                        | Situação                                                                                    |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Dor principal resolvida e critérios de aceitação atendidos  | Sim, com as pendências de T055                                                              |
| Escopo mínimo preservado e dependências justificadas        | Sim: só `csp-estatica` novo (2 consumidores, ADR 0008); `infra/` não é pacote               |
| Identidade própria e fluxo principal responsivo e acessível | Não se aplica: infraestrutura, sem interface nova (E2E com axe dos apps continuam passando) |
| Regras críticas e casos limite testados; fluxo principal    | Sim: `infra/` 132 testes; publicação e rollback em produção                                 |
| Lint, typecheck, testes e build aprovados                   | Sim (T054)                                                                                  |
| Controles de segurança verificados; riscos bloqueadores     | Sim: SC-006, SC-007, SC-008 (T046)                                                          |
| Dados, credenciais e dependências isolados                  | Sim: conta, Node, pm2 e pastas próprios; segredos só em `production`                        |
| ADRs e instruções de execução/deploy atualizados            | Sim: ADR 0008 com evidências; `infra/README.md`; README e CLAUDE.md (T052, T053)            |
| Publicação e rollback independentes verificados             | Sim: PR #8 só Precifica; rollback do Precifica e do `site-api` sem mudar os outros          |
| Métricas mínimas e hipótese comercial                       | Sim: hipótese na spec; métrica do histórico da CI (tempo merge → no ar), plan.md VIII       |
| Smoke test em produção após a publicação                    | Sim: em toda publicação; última em `67e3314` (runs `47443191609`, `47445106348`)            |

**T056 concluído**: Definition of Done conferida e confirmada pelo responsável em 2026-12-05, com as pendências explícitas de T055 (nenhuma bloqueia a publicação).
