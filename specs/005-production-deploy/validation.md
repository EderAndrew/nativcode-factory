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
  `/srv/nativcode/site-api/current`, `interpreter` `/opt/nativcode/node/bin/node`,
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
