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
