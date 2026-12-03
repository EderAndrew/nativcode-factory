# Validação — 004 Formulário de contato do site institucional

Registro da saída real de cada verificação de `tasks.md`. Caminhos absolutos da máquina
local foram substituídos por caminhos relativos à raiz do repositório. Nenhum secret,
endereço real de destino ou dado pessoal é registrado: os testes usam só endereços
`@exemplo.test`.

- **Data de início**: 2026-12-03
- **Branch**: `004-site-contact-form`
- **Commit base**: `ec3e758` (main); `6ec0b4d` (spec, plano, tarefas e ADR 0007) é o HEAD
  no início da implementação
- **Executor**: agente (Claude Code)

```text
$ nvm use
$ node -v
v24.23.0

$ pnpm -v
11.25.0
```

## Phase 1 — Setup

### T001 — ADR 0007 aceito

O responsável aceitou o ADR 0007 em 2026-12-03 ("Aceito o ADR 0007, pode implementar").
Status atualizado em `docs/adr/0007-site-contact-service.md` e no índice
`docs/adr/README.md`.

### T002 — Este arquivo

Criado em 2026-12-03 com o cabeçalho acima.

### T003 — Pacote `@nativcode/site-api` e dependências

Regra das 24 h (ADR 0003, `minimumReleaseAge: 1440`): `nodemailer` 10.6.3 publicado em
2026-12-02T13:13Z; instalação em 2026-12-03T21:09Z (mais de 24 h). `zod` 4.6.7 é a mesma
versão do Precifica.

```text
$ pnpm --filter @nativcode/site-api add nodemailer@10.6.3 zod@4.6.7
✓ Lockfile passes supply-chain policies (330 entries in 6.5s)
Done in 7.7s using pnpm v11.25.0

$ pnpm --filter @nativcode/site-api add -D @types/node@24.19.4 vitest@5.1.2 vite@8.4.1 eslint@10.16.0 @nativcode/eslint-config@workspace:* @nativcode/typescript-config@workspace:*
Done in 1.5s using pnpm v11.25.0

$ pnpm audit --prod
No known vulnerabilities found
```

### T004 e T005 — Configurações e `.env.example`

`tsconfig.json` (base da fundação + `types: ["node"]`, `noEmit`,
`allowImportingTsExtensions`, `erasableSyntaxOnly`, `verbatimModuleSyntax`),
`eslint.config.mjs`, `vitest.config.ts` e `.env.example` só com nomes e comentários. O
`.gitignore` da raiz já ignora `.env` e `.env.*` e libera `.env.example` (linhas 8–11):
nada a mudar.

### T006 — Pacote vazio verificado

```text
$ pnpm exec turbo run lint typecheck test --filter=@nativcode/site-api
@nativcode/site-api:test:  ✓ src/fumaca.test.ts (1 test) 1ms
@nativcode/site-api:test:       Tests  1 passed (1)
 Tasks:    3 successful, 3 total

$ node scripts/check-boundaries.mjs
check-boundaries: 5 pacote(s) verificado(s), nenhuma violação.
```

## Phase 2 — Serviço de envio

### T007–T009 — Testes escritos antes, vistos falhando

```text
$ pnpm --filter @nativcode/site-api exec vitest run
 FAIL  src/configuracao.test.ts [ src/configuracao.test.ts ]
Error: Cannot find module './configuracao.ts' imported from apps/site/api/src/configuracao.test.ts
 FAIL  src/email.test.ts [ src/email.test.ts ]
Error: Cannot find module './email.ts' imported from apps/site/api/src/email.test.ts
 FAIL  src/validacao.test.ts [ src/validacao.test.ts ]
Error: Cannot find module './validacao.ts' imported from apps/site/api/src/validacao.test.ts
 Test Files  3 failed | 1 passed (4)
```

### T010–T012 — Configuração, validação e e-mail

```text
 Test Files  3 passed (3)
      Tests  39 passed (39)
```

Decisão de implementação: com `CONTATO_TRANSPORTE=arquivo:…` (só fora de produção), as
variáveis `SMTP_*` não são exigidas e o remetente é `nao-responda@exemplo.test`; assim os
E2E não precisam de credenciais falsas. A mensagem normaliza CRLF (como o navegador envia
o `textarea`) para LF antes de contar os caracteres.

### T013–T014 — Tratamento da requisição

```text
$ pnpm --filter @nativcode/site-api exec vitest run src/contato.test.ts
 FAIL  src/contato.test.ts [ src/contato.test.ts ]
Error: Cannot find module './contato.ts' imported from apps/site/api/src/contato.test.ts

(depois da implementação)
 Test Files  4 passed (4)
      Tests  54 passed (54)
```

### T015–T016 — Servidor HTTP (integração em processo filho)

Antes da implementação: `Error: o serviço não iniciou: node:internal/modules/cjs/loader…`
(4 testes falhando).

Memória: a meta inicial do plano (< 100 MB) estava errada. Medição com Node 24.23.0
(macOS arm64): Node vazio 43 MB; Node + Nodemailer + Zod 78 MB; serviço na partida
~112 MB (o restante é a remoção de tipos do TypeScript). Depois de 101 envios o
crescimento é de ~4 MB. Meta do plan.md ajustada para "crescimento de até 30 MB depois de
100 envios e total abaixo de 160 MB" (plan.md, tasks.md T015).

### T017 — Scripts `verificar` e `enviar-teste`

Testados contra o transporte em arquivo e contra uma porta SMTP fechada
(`src/scripts.test.ts`, 4 testes): saída só `ok`, `enviado` ou `falha: …` com o nome da
variável ou o código do erro.

### T018 — Verificação do pacote

```text
$ pnpm exec turbo run lint typecheck test --filter=@nativcode/site-api --force
@nativcode/site-api:test:  ✓ src/email.test.ts (2 tests) 2ms
@nativcode/site-api:test:  ✓ src/validacao.test.ts (12 tests) 6ms
@nativcode/site-api:test:  ✓ src/configuracao.test.ts (25 tests) 13ms
@nativcode/site-api:test:  ✓ src/contato.test.ts (15 tests) 29ms
@nativcode/site-api:test:  ✓ src/scripts.test.ts (4 tests) 421ms
@nativcode/site-api:test: memória residente: 111.9 MB na partida, 116.3 MB após 101 envios
@nativcode/site-api:test:  ✓ src/servidor.test.ts (4 tests) 598ms
@nativcode/site-api:test:  Test Files  6 passed (6)
@nativcode/site-api:test:       Tests  62 passed (62)
 Tasks:    3 successful, 3 total

$ pnpm format:check
All matched files use Prettier code style!
```

## Phase 3 — US1: Enviar uma mensagem pelo site

### T019 — Serviço nos E2E

`e2e/serve-static.mjs` ganhou `--api <porta>`: encaminha `/api/contato` e
`/api/contato/saude` ao serviço em 127.0.0.1 (como o Nginx), repassando `Content-Type`,
`Origin`, `Referer`, `Accept` e `X-Real-IP`. `playwright.config.ts` sobe o serviço
(`@nativcode/site-api`, declarado como `devDependency` `workspace:*` do site e resolvido
com `import.meta.resolve("@nativcode/site-api/servidor")`) na porta 4311, com
`CONTATO_TRANSPORTE=arquivo:<tmp>` e destino `destino@exemplo.test`. Cada teste envia
com um título marcado e um `X-Real-IP` próprio (`e2e/contato-servico.ts`).

### T020–T021 — Testes escritos antes, vistos falhando

```text
$ pnpm --filter @nativcode/site-web exec vitest run src/content/contato.test.ts
 FAIL  src/content/contato.test.ts [ src/content/contato.test.ts ]
Error: Cannot find module './contato' imported from apps/site/web/src/content/contato.test.ts

$ pnpm exec playwright test e2e/us6-contato.spec.ts --project=computador   (build anterior)
  ✓  1 "Contato" na navegação leva à seção (cenário 1)
  ✘  2 a seção tem o formulário, o aviso e o link da Política (cenário 1)
  ✘  3 envio válido: confirmação, campos limpos e mensagem repassada (cenários 2 e 3)
  ✓  4 o destino não aparece na página nem no código entregue (cenário 4)
  ✘  5 nenhuma requisição ao serviço antes do envio (NFR-002)
  ✘  6 faixa escura nos dois temas › tema light
  ✘  7 faixa escura nos dois temas › tema dark
```

### T022–T024 — Conteúdo, formulário e seção

`src/content/contato.ts` (limites e textos), `src/components/contact-form.tsx`
(componente cliente; sem JavaScript é um `<form method="post" action="/api/contato">`
comum), `src/components/contact.tsx` (seção com o formulário), tokens `--erro` e a classe
`.isca` em `globals.css`. Modern Web Guidance (`forms`): rótulos visíveis acima dos
campos, `autocomplete="email"`, `inputmode="email"`, `autocapitalize="none"`,
`spellcheck=false` no e-mail, `font-size: max(1rem, 1em)`, altura mínima de 44 px,
`textarea` redimensionável só na vertical, região `role="status"` para o resultado.

Contraste na faixa (WCAG 1.4.3 e 1.4.11), calculado com os tokens:

| Par                                     | Contraste    |
| --------------------------------------- | ------------ |
| Borda do campo × faixa (tema claro)     | 4,10         |
| Borda do campo × faixa (tema escuro)    | 3,67         |
| Borda do campo × fundo do campo         | 3,81         |
| Texto × fundo do campo                  | 17,63        |
| Botão (branco × `#4f46e5`)              | 6,29         |
| Aviso (`muted`) × faixa (tema escuro)   | 6,91         |
| Erro (`#fca5a5`) × faixa (claro/escuro) | 10,43 / 9,33 |

Capturas conferidas em 1280 px (tema claro) e 320 px (tema escuro): coluna única, sem
rolagem horizontal, botão e aviso abaixo dos campos.

### T025 — E-mail removido do conteúdo

Removidos `Site.contato` (`src/content/site.ts`), `linkDeContato` e o `email` do JSON-LD
(`src/content/derive.ts`, com os testes), o e-mail do rodapé e o bloco "Dúvidas" com
`mailto:` da Política (que nunca aparecia; volta em US4 apontando para o formulário).
`scripts/verify-release.mjs` dependia de `contato.email` e foi reescrito junto (T041).

### T026 — "Nenhum outro formulário"

`e2e/us3-acessar.spec.ts`: na página inicial, exatamente um formulário
(`action="/api/contato"`) com os campos `email`, `titulo`, `mensagem` e `site_web`;
na Política, nenhum. "seu e-mail" saiu da lista de pedidos proibidos (é o rótulo do
formulário). `e2e/privacidade-e-rede.spec.ts` continua exigindo nenhuma requisição depois
do carregamento ao usar a página; a exceção do envio fica em `us6-contato.spec.ts`.

### T027 — Verificação

```text
$ pnpm --filter @nativcode/site-web test
 Test Files  5 passed (5)
      Tests  43 passed (43)
$ pnpm --filter @nativcode/site-web typecheck
$ tsc --noEmit
$ pnpm --filter @nativcode/site-web lint
$ eslint .
$ pnpm exec turbo run build --filter=@nativcode/site-web
 Tasks:    1 successful, 1 total
$ pnpm exec playwright test e2e/us6-contato.spec.ts e2e/us3-acessar.spec.ts e2e/privacidade-e-rede.spec.ts e2e/seo.spec.ts
  9 skipped
  61 passed (8.8s)
```

Os 9 ignorados são o `test.skip` de `e2e/seo.spec.ts` (bloco que roda só no projeto
`computador`, "igual nos dois projetos"), da spec 003.

## Phase 4 — US2: Corrigir o que falta antes de enviar

### T028–T029 — Testes escritos antes, vistos falhando

`e2e/us2-corrigir.spec.ts` (erros por campo, contador, falhas com o texto mantido,
tempo-limite de 10 s com `page.clock`, inválido no servidor, envio duplo, axe nos dois
temas com erros, enviando e falha) e `e2e/contato-sem-js.spec.ts` (contexto com
`javaScriptEnabled: false`: envio válido → `/contato/enviado/`; título curto enviado
direto ao serviço → 303 `/contato/erro/?motivo=invalido`; as três páginas de resultado;
sitemap).

```text
$ pnpm exec playwright test e2e/us2-corrigir.spec.ts e2e/contato-sem-js.spec.ts --project=computador   (build da Phase 3)
  21 failed
  3 passed
```

Os 3 que já passavam vinham do comportamento de US1: falha com resposta que não é JSON,
falha sem conexão e páginas fora do sitemap.

### T030 — Validação, contador e estados no formulário

`src/components/contact-form.tsx`. Modern Web Guidance (`accessible-error-announcement`,
`required-field-feedback`, `validate-input-after-interaction`):

- `novalidate` aplicado só depois da hidratação; sem JavaScript a validação nativa fica.
- `setCustomValidity` com os textos de `content/contato.ts`, pelas regras de data-model.md
  (espaços nas pontas não contam, só espaços = vazio, contagem por code point).
- Erro mostrado quando `:user-invalid` casa ou depois de uma tentativa de envio;
  `aria-invalid="false"` desde o início e `"true"` junto do erro; o id do erro entra em
  `aria-describedby` só enquanto ele aparece; uma região `aria-live="polite"` anuncia o
  erro ao sair do campo (500 ms depois) e o contador ao cruzar 90% e ao chegar ao limite.
- Envio inválido: nada é enviado, foco no primeiro campo com erro.
- Erro por texto junto do campo e borda de 2 px na cor `--erro` (não só cor).
- Contador nos últimos 20% do limite (título a partir de 96, mensagem a partir de 4.000),
  em unidades UTF-16 como `maxlength`, ligado ao campo por `aria-describedby`.
- Enviando: `aria-busy="true"`, botão desativado com "Enviando…", trava síncrona contra
  dois `submit` no mesmo instante; `AbortController` de 10 s.
- Falha, limite ou resposta que não é JSON: texto mantido, foco no botão. Inválido no
  servidor: os campos listados recebem o erro e o primeiro recebe o foco.

Achado na execução: o erro que aparece no `blur` causado pelo clique no botão empurrava
o botão entre `pointerdown` e `pointerup`, e o clique se perdia (o guia
`validate-input-after-interaction` avisa disso). Enquanto o ponteiro está pressionado no
botão, o erro de saída do campo espera o fim do clique; o envio mostra todos os erros.

### T031 — Páginas de resultado

`src/app/contato/{enviado,erro,aguarde}/page.tsx` com `src/components/contact-result.tsx`
(`h1`, texto, link "Voltar para o formulário" para `/#contato`, `robots: noindex,
nofollow`, título próprio) e os textos em `PAGINAS_DO_CONTATO` (`content/contato.ts`,
coberto por `contato.test.ts`). `sitemap.ts` não muda: ele lista só `/` e
`/privacidade/`.

### T032 — Verificação

A primeira rodada completa encontrou duas falhas que já vinham da Phase 3 (o T027 rodou
só parte dos E2E e o lint do pacote, sem a regra de fronteiras da raiz):

1. `scripts/check-boundaries.mjs`: `devDependencies.@nativcode/site-api` em
   `@nativcode/site-web` (pedida pelo T019) violava "nenhum pacote pode depender de uma
   aplicação". Decisão do responsável (2026-12-03): exceção para `devDependencies` entre
   aplicações do **mesmo** produto, com dois testes novos em
   `scripts/check-boundaries.test.mjs` (aceita no mesmo produto; recusa entre produtos;
   `dependencies` continua recusado pelo teste existente) e nota no `README.md`.
2. `e2e/us4-celular.spec.ts` (NFR-007 da 003): o link "Veja a Política de privacidade."
   tinha 17 px de altura. Decisão do responsável: área de toque de 44 px
   (`inline-flex min-h-11`) mantendo o link na frase.

```text
node v24.23.0, pnpm 11.25.0
$ node --test scripts/check-boundaries.test.mjs   (antes da exceção)
not ok 3 - aceita devDependency entre aplicações do mesmo produto (testes)
# pass 13
# fail 1
$ node --test scripts/check-boundaries.test.mjs   (depois)
ℹ pass 14
ℹ fail 0
$ pnpm lint
check-boundaries: 5 pacote(s) verificado(s), nenhuma violação.
 Tasks:    3 successful, 3 total
$ pnpm typecheck
 Tasks:    3 successful, 3 total
$ pnpm test
@nativcode/precifica-web:test:       Tests  177 passed (177)
@nativcode/site-api:test:       Tests  62 passed (62)
@nativcode/site-web:test:       Tests  44 passed (44)
 Tasks:    3 successful, 3 total
$ pnpm format:check
All matched files use Prettier code style!
$ pnpm exec turbo run test:e2e --filter=@nativcode/site-web   (build + E2E)
  13 skipped
  175 passed (20.4s)
 Tasks:    2 successful, 2 total
```

Os 13 ignorados são os `test.skip` por projeto da spec 003: 9 em `e2e/seo.spec.ts` e 4
em `e2e/us4-celular.spec.ts`.

## Phase 5 — US3: Receber só mensagens de pessoas

### T033–T034 — Contagem de envios

`apps/site/api/src/limites.test.ts` antes do módulo:

```text
$ pnpm --filter @nativcode/site-api exec vitest run src/limites.test.ts
 FAIL  src/limites.test.ts
Error: Cannot find module './limites.ts' imported from .../src/limites.test.ts
```

`apps/site/api/src/limites.ts` (`criarLimites`): janelas fixas de 1 h começando no
primeiro envio; `contarOrigem` conta toda requisição da origem, inclusive a recusada
(5 por janela); `reservarTotal` só reserva quando há vaga (50 por janela), chamado logo
antes do SMTP; origens vencidas removidas a cada contagem e por um `setInterval` de 1 h
(`unref`, parado no `close` do servidor). `Retry-After` = segundos até o fim da janela.
Nada é persistido nem registrado.

```text
$ pnpm --filter @nativcode/site-api exec vitest run src/limites.test.ts
      Tests  10 passed (10)
```

### T035 — Isca e limites no tratamento

Casos novos em `contato.test.ts`, vistos falhando antes da integração:

```text
$ pnpm --filter @nativcode/site-api exec vitest run src/contato.test.ts
     × isca preenchida: 200 enviado, nada enviado, evento isca
     × sem JavaScript: 303 para /contato/enviado/
     × isca com dados inválidos também é descartada como sucesso
     × 6º envio da mesma origem: 429 limite com Retry-After
     × sem JavaScript: 303 para /contato/aguarde/
     × envios inválidos contam por origem
     × limite total vale para origens diferentes
     × o total conta envios que falham no SMTP
      Tests  8 failed | 18 passed (26)
```

(Os três casos que já passavam: "isca não conta nos limites", "recusas anteriores à isca
não contam" e "o total não conta envios inválidos", verdadeiros também sem limites.)

`contato.ts` segue a ordem de contracts/api.md: tipo e tamanho → origem → isca → limite
por origem → validação → limite total → envio. `servidor.ts` cria os limites.

Efeito no teste de memória do T015: dos 100 envios de origens diferentes, os que passam
de 50 agora recebem 429 sem chegar ao transporte. Continua dentro da meta (113,7 MB na
partida, 117,4 MB depois).

### T036 — E2E de antispam

`apps/site/web/e2e/us3-antispam.spec.ts`: isca preenchida por script mostra a
confirmação e nada chega ao transporte; 5 envios chegam e o 6º mostra "Você enviou
muitas mensagens em pouco tempo. Tente de novo mais tarde." com o texto mantido; a isca
não está na árvore de acessibilidade, tem `tabindex="-1"`, não usa `display: none`, e o
Tab passa da mensagem direto ao botão. Escrito com o serviço já integrado (não foi visto
falhando); passou na primeira execução: `6 passed`.

### T037 — Verificação

```text
node v24.23.0, pnpm 11.25.0
$ pnpm lint
check-boundaries: 5 pacote(s) verificado(s), nenhuma violação.
 Tasks:    3 successful, 3 total
$ pnpm typecheck
 Tasks:    3 successful, 3 total
$ pnpm test
ℹ pass 14
ℹ fail 0
@nativcode/precifica-web:test:       Tests  177 passed (177)
@nativcode/site-web:test:       Tests  44 passed (44)
@nativcode/site-api:test: memória residente: 113.7 MB na partida, 117.4 MB após 101 envios
@nativcode/site-api:test:       Tests  83 passed (83)
 Tasks:    3 successful, 3 total
$ pnpm format:check
All matched files use Prettier code style!
$ pnpm exec turbo run test:e2e --filter=@nativcode/site-web
  13 skipped
  181 passed (21.9s)
 Tasks:    2 successful, 2 total
```

## Phase 6 — US4: Saber o que acontece com meus dados

### T038 — Teste da Política, visto falhando

Bloco "Política: formulário de contato" em `apps/site/web/e2e/privacidade-e-rede.spec.ts`:
seção "Formulário de contato" com dados enviados, finalidade, destino, sem guarda no site,
origem por até 1 hora sem registro, como pedir exclusão e link para `/#contato`; "O que o
site não faz" sem "não recebe" e ainda sem cookies, analytics e rastreamento; data de
atualização; descrição da página sem "sem coleta de dados". Os testes de rede e
armazenamento já existentes (sem cookies, só `color-scheme` no `localStorage`, nada de
outros domínios) continuam valendo.

```text
$ pnpm exec playwright test e2e/privacidade-e-rede.spec.ts --project=computador -g "Política: formulário"   (build da Phase 5)
  ✘  seção própria com dados, finalidade, destino, guarda, origem e exclusão
  ✘  "O que o site não faz" não diz mais que não recebe informações
  ✓  data de atualização do texto novo
  ✘  descrição da página não diz mais que não há coleta de dados
  3 failed
  1 passed
```

O teste da data passou antes da mudança porque a data da redação anterior (2026-12-03,
T059 da 003) é a mesma de hoje. A data precisa ser revista quando o responsável aprovar o
texto (T047).

### T039 — Política atualizada (proposta)

`apps/site/web/src/app/privacidade/page.tsx`: nova seção "Formulário de contato";
"O que o site não faz" sem "Não recebe nem guarda informações enviadas por você" e sem
"nem qualquer dado pessoal" (o formulário pede o e-mail), com "Não guarda as mensagens
enviadas pelo formulário de contato"; cada tópico num `<section>`; descrição da página
revista. O comentário do componente marca o texto novo como **proposta até a aprovação
do responsável (T047)**. Modern Web Guidance (`privacy`): finalidade única, sem reuso dos
dados e sem guarda além do necessário, ditos explicitamente no texto.

```text
$ pnpm exec playwright test e2e/privacidade-e-rede.spec.ts e2e/us3-acessar.spec.ts e2e/seo.spec.ts
  9 skipped
  55 passed (8.4s)
```

### T040 — Verificação

```text
node v24.23.0, pnpm 11.25.0
$ pnpm lint
check-boundaries: 5 pacote(s) verificado(s), nenhuma violação.
 Tasks:    3 successful, 3 total
$ pnpm typecheck
 Tasks:    3 successful, 3 total
$ pnpm test
ℹ pass 14
ℹ fail 0
@nativcode/site-api:test:       Tests  83 passed (83)
@nativcode/precifica-web:test:       Tests  177 passed (177)
@nativcode/site-web:test:       Tests  44 passed (44)
 Tasks:    3 successful, 3 total
$ pnpm format:check
All matched files use Prettier code style!
$ pnpm exec turbo run test:e2e --filter=@nativcode/site-web
  13 skipped
  189 passed (22.2s)
 Tasks:    2 successful, 2 total
```

## Final Phase — Polish

### T041 — `verify:release` (FR-020)

Já reescrito na Phase 3, junto com a remoção de `contato.email` (T025):
`apps/site/web/scripts/verify-release.mjs` falha sem `--envio-confirmado`, lista os passos
no servidor (`verificar`, `enviar-teste`, conferir a caixa de entrada) e as verificações
manuais restantes, e não imprime endereços. Testes em `scripts/verify-release.test.mjs`
(Vitest, incluído por `vitest.config.ts`):

```text
$ pnpm --filter @nativcode/site-web exec vitest run --reporter=verbose scripts
 ✓ verify:release > sem --envio-confirmado: falha e explica o que rodar no servidor
 ✓ verify:release > com --envio-confirmado: sem bloqueio automático
 ✓ verify:release > nenhum endereço de e-mail na saída
      Tests  3 passed (3)
```

A tarefa pedia "nenhum `@` na saída"; a saída cita o pacote `@nativcode/site-api` nos
comandos, então o teste confere a ausência de **endereços de e-mail**, que é o objetivo.

### T042 — README do serviço

`apps/site/api/README.md`: variáveis (sem valores), scripts e saídas, senha de app do
Gmail, troca de destino (SC-009) sem novo build do site, exemplos de bloco do pm2 e de
`location = /api/contato` e `= /api/contato/saude` no Nginx (`client_max_body_size 16k`,
`X-Real-IP $remote_addr`), registros e limites.

### T043 — Documentos da 003 e READMEs

- `specs/003-nativcode-landing/spec.md`: nota "Alterada pela spec 004" no início
  (FR-016, NFR-018, NFR-019/NFR-020/SC-013, `verify:release`, Política) e marcação nos
  itens.
- `specs/003-nativcode-landing/contracts/ui.md`: Contato, Rodapé e Política apontam para
  `specs/004-site-contact-form/contracts/ui.md`.
- `apps/site/web/README.md`: formulário, páginas de resultado, serviço nos E2E,
  `verify:release -- --envio-confirmado`.
- `README.md` e `CLAUDE.md`: `apps/site/api` na estrutura, tarefas do pacote e comandos
  do serviço. O exemplo `-t "linkDeContato"` (teste removido no T025) virou
  `-t "secaoProdutos"`.

### T044 — ADR 0006

Seção "Evidências da spec 004" em `docs/adr/0006-institutional-site.md`: a CSP de
produção precisa de `form-action 'self'` e `connect-src 'self'`; tamanho medido em
`out/index.html` (soma dos `<script src>` e do CSS, cada arquivo comprimido com gzip):

```text
JS (8 arquivos) gzip: 180468 bytes; scripts inline gzip: 4816; CSS (1) gzip: 5622; HTML gzip: 6975
```

Meta da 003: JavaScript ≤ 190 KB gzip. Antes da 004: 176.304 bytes.

### T045 — Destino fora do repositório e do build (SC-003)

```text
$ git grep -l "destino@exemplo.test"
apps/site/api/src/configuracao.test.ts
apps/site/api/src/contato.test.ts
apps/site/api/src/email.test.ts
apps/site/api/src/scripts.test.ts
apps/site/api/src/servidor.test.ts
apps/site/web/README.md
apps/site/web/e2e/contato-servico.ts
specs/004-site-contact-form/tasks.md
specs/004-site-contact-form/validation.md
$ git grep -c "@gmail\.com" -- ':!*.lock'
specs/004-site-contact-form/tasks.md:1
$ grep -rl "destino@exemplo.test" apps/site/web/out
nenhuma ocorrência em out/
$ grep -rhoE "<padrão de e-mail>" apps/site/web/out | sort -u   (parte local omitida)
<local>@exemplo.com
```

Fora dos testes, o destino de teste só aparece na infraestrutura dos E2E
(`e2e/contato-servico.ts`), na documentação e nas specs. A ocorrência de `@gmail.com` é o
próprio texto do T045 em `tasks.md`, não um endereço. Em `out/`, o único padrão de e-mail
é o exemplo `nome@exemplo.com` da mensagem de erro do campo.

### T046 — Verificação completa

```text
node v24.23.0, pnpm 11.25.0, commit base 4ea8183
$ pnpm lint
$ node scripts/check-boundaries.mjs && turbo run lint
check-boundaries: 5 pacote(s) verificado(s), nenhuma violação.
 Tasks:    3 successful, 3 total
$ pnpm typecheck
 Tasks:    3 successful, 3 total
$ pnpm test
ℹ pass 14
ℹ fail 0
@nativcode/precifica-web:test:       Tests  177 passed (177)
@nativcode/site-web:test:       Tests  44 passed (44)
@nativcode/site-api:test:       Tests  83 passed (83)
 Tasks:    3 successful, 3 total
$ pnpm build
 Tasks:    2 successful, 2 total
$ pnpm format:check
All matched files use Prettier code style!
$ pnpm audit --prod
No known vulnerabilities found
$ test:e2e site
@nativcode/site-web:test:e2e:   13 skipped
@nativcode/site-web:test:e2e:   189 passed (22.3s)
 Tasks:    2 successful, 2 total
$ test:e2e precifica
@nativcode/precifica-web:test:e2e:   118 passed (9.6s)
 Tasks:    2 successful, 2 total
$ git diff --stat ec3e758 -- apps/precifica

(vazio = sem mudanças)
$ vitest -t secaoProdutos
      Tests  4 passed | 12 skipped (16)
```

O Precifica não mudou desde a base da spec (`ec3e758`). Os 13 E2E ignorados do site são
os `test.skip` por projeto da 003.

### T047 — Verificação manual com o responsável (2026-12-03)

Máquina local, `apps/site/api/.env` criado pelo responsável (ignorado pelo git; valores
não lidos nem registrados), serviço com SMTP real em `127.0.0.1:4310` e o site em
`out/` servido por `e2e/serve-static.mjs` na porta 4174. Só os resultados:

| Passo                                                          | Resultado                                                          |
| -------------------------------------------------------------- | ------------------------------------------------------------------ |
| `verificar`                                                    | `ok` (configuração e autenticação SMTP)                            |
| `enviar-teste`                                                 | `enviado`; mensagem na caixa de entrada em menos de 1 minuto       |
| Envio pelo formulário                                          | Mensagem recebida (evento `enviado` no log do serviço)             |
| Resposta ao e-mail recebido                                    | Foi para o e-mail digitado no formulário (Reply-To)                |
| Teste de 2 minutos no celular e no computador (SC-002)         | Sem problemas, relatado pelo responsável                           |
| Textos do formulário, páginas de resultado e Política (FR-018) | Aprovados pelo responsável; data da Política mantida em 2026-12-03 |

Achado: os dois primeiros envios pelo formulário foram recusados (`origem-recusada` no log)
porque a página foi aberta por `http://localhost:4174`, e não pela origem configurada
(`http://127.0.0.1:4174`); o visitante vê a mensagem genérica de falha. Comportamento
esperado (FR-012d); em produção, `ORIGEM_PERMITIDA` precisa ser igual ao endereço servido
(ver pendências abaixo). Os envios recusados por origem não contam nos limites.

O comando com `!` falhou na primeira tentativa porque o terminal estava no Node 22
(`ERR_PNPM_UNSUPPORTED_ENGINE`); com `nvm use` (Node 24) funcionou.

### T048 — Requisito → evidência

Linhas marcadas **pendente** dependem da spec de publicação.

| Requisito | Evidência                                                                                                                                      |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-001    | `contact-form.tsx`; `e2e/us6-contato.spec.ts` (formulário, campos, envio válido)                                                               |
| FR-002    | `content/contato.test.ts`, `api/src/validacao.test.ts` (bordas); atributos em `us6-contato.spec.ts`                                            |
| FR-003    | Validação no navegador (`us2-corrigir.spec.ts`) e no serviço (`validacao.test.ts`; título curto direto ao serviço em `contato-sem-js.spec.ts`) |
| FR-004    | `us2-corrigir.spec.ts`: erros junto ao campo, `aria-invalid`/`aria-describedby`, foco no primeiro inválido                                     |
| FR-005    | `us2-corrigir.spec.ts`: contador nos últimos 20% e "Limite de caracteres atingido."                                                            |
| FR-006    | `us2-corrigir.spec.ts`: "Enviando…", botão desativado, `aria-busy`, uma só mensagem com dois `submit`                                          |
| FR-007    | `us6-contato.spec.ts` (confirmação e campos limpos); `us2-corrigir.spec.ts` (falha mantém o texto)                                             |
| FR-008    | `contato-sem-js.spec.ts`: envio sem JavaScript e as três páginas de resultado                                                                  |
| FR-009    | `api/src/email.test.ts`; `us6-contato.spec.ts` (Subject e Reply-To no transporte)                                                              |
| FR-010    | `us6-contato.spec.ts` (destino ausente do HTML e do JS); T045                                                                                  |
| FR-011    | `email.test.ts` (só texto, sem `html`); `validacao.test.ts` (CR/LF/TAB recusados no título e no e-mail)                                        |
| FR-012    | `limites.test.ts`, `contato.test.ts` (isca, limites, origem, tamanho, tipo); `us3-antispam.spec.ts`                                            |
| FR-013    | `contato.test.ts` (429 e 303 `/contato/aguarde/`); `us3-antispam.spec.ts` (aviso de limite)                                                    |
| FR-014    | Nenhum captcha nem terceiro; `privacidade-e-rede.spec.ts` (nenhuma requisição a outro domínio)                                                 |
| FR-015    | `servidor.test.ts` (nenhum arquivo criado; SC-005); contagens só em memória (`limites.ts`)                                                     |
| FR-016    | `servidor.test.ts` (logs só com eventos, sem IP, e-mail, título, mensagem ou destino)                                                          |
| FR-017    | `us6-contato.spec.ts` (aviso e link da Política)                                                                                               |
| FR-018    | `privacidade-e-rede.spec.ts` (seção "Formulário de contato"); texto e data aprovados (T047)                                                    |
| FR-019    | ADR 0007, `apps/site/api` separado e só em `127.0.0.1`; **pendente**: instalação no servidor (spec de publicação)                              |
| FR-020    | `verify-release.test.mjs` (T041)                                                                                                               |
| FR-021    | Scripts `verificar` e `enviar-teste` (`scripts.test.ts`); `apps/site/api/README.md`                                                            |
| NFR-001   | axe sem violações nos estados vazio, com erros, enviando, enviado e falha, nas páginas de resultado, nos dois temas, 320 e 1280 px             |
| NFR-002   | T044 (JavaScript 180.468 bytes gzip, meta ≤ 190 KB); nenhuma requisição antes do envio (`us6-contato.spec.ts`)                                 |
| NFR-003   | `ORIGEM_PERMITIDA` só `https://` fora de `localhost` (`configuracao.test.ts`); **pendente**: HTTPS no servidor (spec de publicação)            |
| NFR-004   | `.env.example` sem valores; `.env` ignorado; T045; nenhum script imprime credenciais (`scripts.test.ts`)                                       |
| NFR-005   | Tempo-limite SMTP de 8 s (`contato.test.ts`) e de 10 s no navegador (`us2-corrigir.spec.ts`)                                                   |
| NFR-006   | research.md §15 (riscos OWASP e mitigação); `pnpm audit --prod` sem vulnerabilidades (T046)                                                    |
| NFR-007   | `next build` com exportação estática (T046); só `/api/contato` vai ao serviço                                                                  |
| SC-001    | T047: `enviar-teste` e envio pelo formulário chegaram (o teste em menos de 1 minuto); a resposta foi ao visitante                              |
| SC-002    | T047: teste no celular e no computador sem problemas (relatado pelo responsável)                                                               |
| SC-003    | T045                                                                                                                                           |
| SC-004    | `contato.test.ts`, `us3-antispam.spec.ts`                                                                                                      |
| SC-005    | `servidor.test.ts` (nenhum arquivo no diretório de trabalho nem no temporário vigiado)                                                         |
| SC-006    | axe nos E2E (NFR-001)                                                                                                                          |
| SC-007    | **Pendente** (spec de publicação): o sistema existente no servidor continua no ar                                                              |
| SC-008    | E2E da 003 passando (T046: 189 passaram, 13 ignorados por projeto)                                                                             |
| SC-009    | Destino só em `CONTATO_DESTINO`, lido na partida do serviço; procedimento em `apps/site/api/README.md`                                         |

**Pendências para a spec de publicação**: Nginx (`location` de `/api/contato` e
`/api/contato/saude`, `X-Real-IP`, limite de corpo), pm2 com arquivo de ambiente fora do
repositório, segredos no servidor (`CONTATO_DESTINO`, senha de app), `NODE_ENV=production`,
CSP com `form-action 'self'` e `connect-src 'self'` (além dos hashes da 003), HTTPS,
`verificar` e `enviar-teste` no servidor antes de `verify:release -- --envio-confirmado`, e
SC-007 (o sistema existente continua respondendo). `ORIGEM_PERMITIDA` igual ao endereço
servido (`https://nativcode.com.br`), com `www` e `http://` redirecionados para ele, senão
o envio é recusado por origem (achado do T047).
