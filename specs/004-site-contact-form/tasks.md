---
description: "Tasks — 004 Formulário de contato do site institucional"
---

# Tasks: Formulário de contato do site institucional

**Input**: `specs/004-site-contact-form/` (spec.md, plan.md, research.md, data-model.md,
contracts/api.md, contracts/ui.md, quickstart.md)

**Prerequisites**: spec e plan.md; **ADR 0007 aceito pelo responsável** (T001). Branch
`004-site-contact-form`, a partir de `ec3e758`. Publicação fora desta spec (spec de
publicação), só com autorização explícita.

**Tests**: pedidos pela spec (SC-001 a SC-009) e pelo plano ("Testing"). Testes Vitest e
E2E são escritos **antes** da implementação correspondente e vistos falhando.

**Evidência**: toda saída de comando vai para `specs/004-site-contact-form/validation.md`
(criado em T002). Nenhuma tarefa é marcada `[x]` sem evidência registrada.

**Dados pessoais**: o endereço de destino real e a senha de app **nunca** entram em código,
testes, specs, commits ou `validation.md`. Testes usam só endereços `@exemplo.test`.

**Interface web** (CLAUDE.md): antes de cada tarefa de tela, consulte `modern-web-guidance`
(guias já levantados: research.md §13; `forms`, `accessible-error-announcement`,
`validate-input-after-interaction`).

**Textos**: os de contracts/ui.md, exatamente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: User Story da spec.md (US1–US4)

## Phase 1: Setup

**Purpose**: aprovação estrutural e pacote do serviço.

- [x] T001 Obter a aceitação do responsável para o ADR 0007 e atualizar o status para "Aceito (data)" em `docs/adr/0007-site-contact-service.md` e no índice `docs/adr/README.md`; sem aceitação, parar aqui
- [x] T002 Criar `specs/004-site-contact-form/validation.md` (cabeçalho, ambiente: versões de Node/pnpm, commit base) no formato do `specs/003-nativcode-landing/validation.md`
- [x] T003 Criar o pacote `apps/site/api/package.json` (`@nativcode/site-api`, `private`, `type: module`, `engines.node >=24 <25`, scripts `start`, `verificar`, `enviar-teste`, `lint`, `typecheck`, `test`, `clean` conforme contracts/api.md "Scripts de operação"; dependências e versões exatas do plan.md "Primary Dependencies", reconferindo a regra das 24 h do ADR 0003) e rodar `pnpm install`; registrar a saída e o `pnpm audit --prod` em `validation.md`
- [x] T004 [P] Criar `apps/site/api/tsconfig.json` (estende `@nativcode/typescript-config/base.json`; `erasableSyntaxOnly`, `allowImportingTsExtensions`, `noEmit`, `types: ["node"]`; research §3), `apps/site/api/eslint.config.mjs` (preset `@nativcode/eslint-config/base`) e `apps/site/api/vitest.config.ts` (ambiente Node)
- [x] T005 [P] Criar `apps/site/api/.env.example` com os nomes de data-model.md "Configuração de envio" sem valores, e conferir que o `.gitignore` da raiz já ignora `.env` e `.env.*` (exceto `.env.example`)
- [x] T006 Rodar `pnpm exec turbo run lint typecheck test --filter=@nativcode/site-api` e `node scripts/check-boundaries.mjs` com o pacote vazio (um teste trivial de fumaça em `apps/site/api/src/fumaca.test.ts`, removido em T011) e registrar em `validation.md`

---

## Phase 2: Foundational (serviço de envio)

**Purpose**: o núcleo do serviço, usado por todas as histórias. TDD: cada `*.test.ts` antes do módulo, visto falhando.

- [x] T007 [P] Escrever `apps/site/api/src/configuracao.test.ts`: aceita configuração completa; falha citando só o nome da variável para cada ausente/inválida (data-model.md `Configuração de envio.CONTATO_DESTINO`, `.SMTP_HOST`, `.SMTP_PORTA`, `.SMTP_USUARIO`, `.SMTP_SENHA`, `.ORIGEM_PERMITIDA`, `.PORTA`, `.CONTATO_TRANSPORTE`); a mensagem de erro nunca contém o valor; `CONTATO_TRANSPORTE` recusado com `NODE_ENV=production`; `ORIGEM_PERMITIDA` aceita `https://…` e `http://` só para `127.0.0.1`/`localhost`, e recusa `http://` para outros hosts e valores com caminho
- [x] T008 [P] Escrever `apps/site/api/src/validacao.test.ts` com os limites e regras de data-model.md `Mensagem de contato.email`, `.titulo`, `.mensagem` (bordas exatas: 2/3 e 120/121 no título, 9/10 e 5000/5001 na mensagem, 254/255 no e-mail; espaços nas pontas; só espaços = vazio; CR/LF/TAB recusados no título e no e-mail; quebra de linha aceita na mensagem; contagem por code point com emoji) e o retorno com a lista de campos inválidos
- [x] T009 [P] Escrever `apps/site/api/src/email.test.ts`: a mensagem montada segue data-model.md "E-mail gerado" (From com nome "Site NativCode", To = destino, Reply-To = visitante, Subject `[Site NativCode] {titulo}`, corpo só texto com data em `America/Sao_Paulo` a partir de um instante fixo), sem campo `html`
- [x] T010 Implementar `apps/site/api/src/configuracao.ts` (lê `process.env` e valida com Zod as regras de data-model.md `Configuração de envio.CONTATO_DESTINO`, `.SMTP_HOST`, `.SMTP_PORTA`, `.SMTP_USUARIO`, `.SMTP_SENHA`, `.ORIGEM_PERMITIDA`, `.PORTA` e `.CONTATO_TRANSPORTE`; cria o transporte Nodemailer: SMTP com TLS conforme a porta e tempo-limite de 8 s, ou `jsonTransport` gravando em arquivo para `CONTATO_TRANSPORTE=arquivo:<caminho>`; research §4, §9) até T007 passar
- [x] T011 [P] Implementar `apps/site/api/src/validacao.ts` (schema Zod com as regras de data-model.md `Mensagem de contato.email`, `.titulo`, `.mensagem` e `.site_web`; research §6) até T008 passar; remover `src/fumaca.test.ts`
- [x] T012 [P] Implementar `apps/site/api/src/email.ts` (`montarEmail(dados, destino, remetente, agora)` conforme data-model.md `E-mail gerado.From`, `.To`, `.Reply-To`, `.Subject` e `.Corpo`; research §5) até T009 passar
- [x] T013 Escrever `apps/site/api/src/contato.test.ts` cobrindo o caminho feliz e os erros de US1/US2 da tabela "Respostas" de contracts/api.md: enviado (JSON 200 e 303 `/contato/enviado/`), inválido (400 com `campos` e 303 `/contato/erro/?motivo=invalido`), falha do transporte (502 e 303 `/contato/erro/`), 415 para outro `Content-Type`, 413 acima de 16 KiB, 403 sem `Origin`/`Referer` da origem permitida; cabeçalhos `Cache-Control: no-store` e `nosniff`; nenhuma resposta contém o destino de teste; com transporte falso injetado
- [x] T014 Implementar `apps/site/api/src/contato.ts` (`tratarContato(requisicao, dependencias)` puro, sem HTTP, na ordem de contracts/api.md "Ordem das verificações", ainda sem isca e limites) até T013 passar
- [x] T015 Escrever `apps/site/api/src/servidor.test.ts` (integração): servidor real em porta aleatória em `127.0.0.1` com transporte em arquivo; `POST /api/contato` válido grava a mensagem; `GET /api/contato/saude` → `{"ok":true}`; outros caminhos 404 e métodos 405; corpo acima do limite interrompido sem ler tudo; logs (stdout capturado) só com os eventos de contracts/api.md "Registros", sem IP, e-mail, título, mensagem ou destino (inclusive em stderr); com transporte SMTP falso, nenhum arquivo é criado no diretório de trabalho nem em um diretório temporário vigiado (SC-005); memória residente do processo depois de 100 envios registrada em `validation.md` (meta do plan.md: crescimento de até 30 MB e total abaixo de 160 MB)
- [x] T016 Implementar `apps/site/api/src/servidor.ts` (`node:http`, só `127.0.0.1`, leitura do corpo com limite, `X-Real-IP`, roteamento, log JSON por evento, partida com `{"evento":"iniciado"}` e saída com erro se a configuração for inválida) até T015 passar
- [x] T017 [P] Implementar `apps/site/api/scripts/verificar.ts` e `apps/site/api/scripts/enviar-teste.ts` conforme contracts/api.md "Scripts de operação" (sem imprimir destino, usuário nem senha) e testá-los contra o transporte em arquivo em `apps/site/api/src/scripts.test.ts`
- [x] T018 Rodar lint, typecheck e testes do `@nativcode/site-api` e registrar em `validation.md`

**Checkpoint**: serviço funcional e testado sem e-mail real; o site ainda não o usa.

---

## Phase 3: User Story 1 - Enviar uma mensagem pelo site (Priority: P1) 🎯 MVP

**Goal**: o visitante envia e-mail, título e mensagem pela seção "Vamos conversar?" e a mensagem chega ao destino com o visitante como resposta; o destino nunca aparece.

**Independent Test**: preencher e enviar; ver a confirmação; a mensagem aparece no transporte de teste com Reply-To do visitante; o destino de teste não aparece no HTML/JS do build.

- [x] T019 [US1] Alterar `apps/site/web/e2e/serve-static.mjs` para, quando receber `--api <porta>`, encaminhar `POST /api/contato` e `GET /api/contato/saude` ao serviço em `127.0.0.1:<porta>` (repassando corpo, `Origin`, `Referer`, `Accept` e `X-Real-IP` do cliente); e `apps/site/web/playwright.config.ts` para subir também o serviço, declarando `@nativcode/site-api: workspace:*` em `devDependencies` de `apps/site/web/package.json` e resolvendo o arquivo pelo pacote (`import.meta.resolve("@nativcode/site-api/servidor")`, com `exports` em `apps/site/api/package.json`), nunca por caminho relativo entre aplicações, com `CONTATO_TRANSPORTE=arquivo:<tmp>`, `CONTATO_DESTINO=destino@exemplo.test`, `ORIGEM_PERMITIDA=http://127.0.0.1:4174` e porta própria; helper em `apps/site/web/e2e/helpers.ts` para ler e limpar as mensagens gravadas
- [x] T020 [P] [US1] Escrever `apps/site/web/src/content/contato.test.ts`: os limites exportados por `content/contato.ts` são os de data-model.md `Mensagem de contato.email`, `.titulo`, `.mensagem` e os textos são os de contracts/ui.md "Mensagens"
- [x] T021 [US1] Reescrever `apps/site/web/e2e/us6-contato.spec.ts` (US1 da 004): a seção tem o formulário com os rótulos, o aviso e o link da Política de contracts/ui.md; envio válido mostra "Mensagem enviada. Vamos responder no e-mail que você informou.", limpa os campos e a mensagem aparece no transporte com Subject `[Site NativCode] …` e Reply-To do visitante; não há `mailto:` nem `destino@exemplo.test` no HTML nem nos arquivos JS de `out/`; nenhuma requisição antes do envio; axe nos dois temas, 320 e 1280 px
- [x] T022 [US1] Criar `apps/site/web/src/content/contato.ts` (limites e textos de contracts/ui.md) até T020 passar
- [x] T023 [US1] Criar `apps/site/web/src/components/contact-form.tsx` (`"use client"`): `<form method="post" action="/api/contato">` com os campos e atributos de contracts/ui.md (citando data-model.md `Mensagem de contato.email`, `.titulo`, `.mensagem` pelos limites de `content/contato.ts`), isca `site_web` conforme contracts/ui.md, botão `buttonVariants` primário "Enviar mensagem", aviso de FR-017 com link `/privacidade/`, região `role="status"`; envio por `fetch` com `Accept: application/json` e tratamento do resultado `enviado` (limpar campos, foco no status)
- [x] T024 [US1] Alterar `apps/site/web/src/components/contact.tsx` para usar `<ContactForm />` no lugar do link de e-mail e estilizar os campos na faixa escura em `apps/site/web/src/app/globals.css` (rótulos acima, coluna até ~36rem, altura mínima 44 px, `font-size: max(1rem, 1em)`, foco visível, `textarea` só redimensionável na vertical; contraste medido nos dois temas e registrado) até T021 passar
- [x] T025 [US1] Remover o e-mail de contato do conteúdo: `contato` de `apps/site/web/src/content/site.ts`, `linkDeContato` e o `email` do JSON-LD em `apps/site/web/src/content/derive.ts` (com os testes correspondentes em `derive.test.ts` e `render.test.tsx`), o e-mail do rodapé em `apps/site/web/src/components/site-footer.tsx`; atualizar `apps/site/web/e2e/seo.spec.ts` se citar o e-mail
- [x] T026 [US1] Atualizar `apps/site/web/e2e/us3-acessar.spec.ts` e `apps/site/web/e2e/privacidade-e-rede.spec.ts`: em vez de "nenhum formulário", exigir exatamente um formulário (o de contato, `action="/api/contato"`) na página inicial e nenhum nas demais rotas; nenhuma requisição após o carregamento até o envio
- [x] T027 [US1] Rodar lint, typecheck, testes, build e E2E do site e registrar em `validation.md`

**Checkpoint**: MVP — o envio funciona de ponta a ponta com JavaScript.

---

## Phase 4: User Story 2 - Corrigir o que falta antes de enviar (Priority: P1)

**Goal**: erros claros por campo, contador, falhas visíveis sem perder o texto, sem envio duplo e funcionamento sem JavaScript.

**Independent Test**: campos vazios, e-mail inválido, textos no limite, serviço com falha e envio sem JavaScript; mensagens e foco corretos; texto preservado.

- [x] T028 [P] [US2] Escrever `apps/site/web/e2e/us2-corrigir.spec.ts` (004): envio vazio mostra os três erros de contracts/ui.md "Mensagens" e foca o e-mail; `aria-invalid` e `aria-describedby` só depois da interação; erro some ao corrigir; contador aparece nos últimos 20% e "Limite de caracteres atingido." no máximo; com o serviço respondendo 502 (rota interceptada) e sem conexão, aparece a mensagem de falha e o texto continua; resposta acima de 10 s vira falha; o botão mostra "Enviando…" e um segundo clique não gera segunda mensagem; axe nos estados com erro, enviando e falha
- [x] T029 [P] [US2] Escrever `apps/site/web/e2e/contato-sem-js.spec.ts` (contexto com `javaScriptEnabled: false`): envio válido leva a `/contato/enviado/`; um título curto enviado direto ao serviço (sem a validação nativa do navegador) leva a `/contato/erro/`; as três páginas de resultado têm o `h1`, o texto e o link "Voltar para o formulário" de contracts/ui.md, `noindex` e não estão no sitemap; axe nelas
- [x] T030 [US2] Implementar em `apps/site/web/src/components/contact-form.tsx` a validação com a API de restrições (`novalidate` aplicado só pelo JavaScript, `setCustomValidity` com os textos de `content/contato.ts`, `:user-invalid` sincronizado com `aria-invalid`/`aria-describedby` e anúncio único por região polite, foco no primeiro inválido; guia `accessible-error-announcement`), o contador e os estados enviando/inválido/limite/falha com `AbortController` de 10 s e `aria-busy`, mantendo o texto em falha, até T028 passar
- [x] T031 [US2] Criar `apps/site/web/src/app/contato/enviado/page.tsx`, `apps/site/web/src/app/contato/erro/page.tsx` e `apps/site/web/src/app/contato/aguarde/page.tsx` (metadados com `robots: noindex`, título próprio) e garantir que `apps/site/web/src/app/sitemap.ts` não as inclui, até T029 passar
- [x] T032 [US2] Rodar lint, typecheck, testes, build e E2E do site e registrar em `validation.md`

---

## Phase 5: User Story 3 - Receber só mensagens de pessoas (Priority: P2)

**Goal**: isca e limites barram robôs e inundação, sem afetar visitantes comuns.

**Independent Test**: isca preenchida e 6 envios seguidos da mesma origem: nada além de 5 mensagens chega; o visitante vê o aviso de limite.

- [x] T033 [P] [US3] Escrever `apps/site/api/src/limites.test.ts` conforme data-model.md "Contagem de envios": 5 por origem e 50 no total por janela fixa de 1 h com relógio injetado; nova janela zera; entradas vencidas removidas; origens diferentes independentes
- [x] T034 [US3] Implementar `apps/site/api/src/limites.ts` conforme data-model.md `Contagem de envios.Por origem`, `.Total` e `.Quando conta` até T033 passar
- [x] T035 [US3] Acrescentar a `apps/site/api/src/contato.test.ts` os casos de isca (200/303 de sucesso, nada enviado, evento `isca`, não conta nos limites), limite por origem e total (429 com `Retry-After` e 303 `/contato/aguarde/`; contagem conforme data-model.md `Contagem de envios.Quando conta`: inválidos e recusados pelo limite contam por origem; o total conta só envios tentados no SMTP, inclusive os que falham) e integrar `limites.ts` e a isca em `apps/site/api/src/contato.ts` na ordem de contracts/api.md até passar
- [x] T036 [US3] Escrever e fazer passar `apps/site/web/e2e/us3-antispam.spec.ts` (004): isca preenchida via script mostra a confirmação e nada chega ao transporte; o 6º envio seguido mostra "Você enviou muitas mensagens em pouco tempo. Tente de novo mais tarde."; a isca não recebe foco por teclado e não aparece na árvore de acessibilidade; o tratamento do resultado `limite` já existe (T030)
- [x] T037 [US3] Rodar os testes dos dois pacotes e registrar em `validation.md`

---

## Phase 6: User Story 4 - Saber o que acontece com meus dados (Priority: P2)

**Goal**: aviso junto ao formulário e Política atualizada descrevem exatamente o que o formulário faz.

**Independent Test**: ler o aviso e a Política e conferir com contracts/ui.md "Política de privacidade".

- [x] T038 [P] [US4] Atualizar `apps/site/web/e2e/privacidade-e-rede.spec.ts` (ou o teste de renderização da Política) para exigir a seção "Formulário de contato" com os itens de contracts/ui.md, a nova data e a ausência de "não recebe informações"; continua sem cookies, sem `localStorage` além do tema e sem terceiros
- [x] T039 [US4] Atualizar `apps/site/web/src/app/privacidade/page.tsx` com a seção "Formulário de contato", a revisão de "O que o site não faz" e a nova data, marcando o texto como proposta até aprovação, até T038 passar
- [x] T040 [US4] Rodar os testes e E2E do site e registrar em `validation.md`

---

## Final Phase: Polish & Cross-Cutting Concerns

- [x] T041 Alterar `apps/site/web/scripts/verify-release.mjs` (FR-020): deixar de exigir `contato.email` e falhar enquanto não receber `--envio-confirmado` (passado por quem publica depois de rodar `verificar` e `enviar-teste` no servidor e ver a mensagem de teste chegar), listando esses passos na saída; sem imprimir nenhum endereço; teste do script em `apps/site/web/scripts/verify-release.test.mjs` (falha sem a opção, passa com ela, nenhum `@` na saída)
- [x] T042 [P] Escrever `apps/site/api/README.md`: variáveis, scripts, exemplo de bloco do pm2 e de `location` do Nginx (`= /api/contato`, `= /api/contato/saude`, `client_max_body_size 16k`, `X-Real-IP`), senha de app do Gmail, troca de destino (SC-009), sem valores reais
- [x] T043 [P] Aplicar as mudanças da tabela "Mudanças na spec 003" de spec.md aos documentos da 003: nota de alteração em `specs/003-nativcode-landing/spec.md` (FR-016, NFR-018, NFR-019/NFR-020, SC-013), `specs/003-nativcode-landing/contracts/ui.md` (Contato, rodapé) apontando para `specs/004-site-contact-form/contracts/ui.md`; atualizar `apps/site/web/README.md`, `README.md` e `CLAUDE.md` (estrutura com `apps/site/api`, comandos do serviço)
- [x] T044 [P] Registrar no ADR 0006 (seção de evidências) que a CSP de produção precisa de `form-action 'self'` e `connect-src 'self'` e que o JavaScript do site continua dentro do orçamento (medir `out/index.html` gzip)
- [x] T045 Verificar o SC-003: `git grep` pelo destino de teste fora de testes e por `@gmail.com` em todo o repositório; busca pelo destino de teste em `out/`; registrar em `validation.md` (sem endereços reais)
- [x] T046 Rodar a verificação completa da raiz (`pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm format:check`, `pnpm audit --prod`), os E2E do site e os do Precifica (inalterado) e registrar em `validation.md`
- [ ] T047 Verificação manual com o responsável (quickstart §5): `verificar` e `enviar-teste` com o `.env` local, envio real pelo formulário, resposta indo ao visitante (SC-001), teste de 2 minutos no celular e no computador (SC-002), aprovação dos textos propostos e da Política; registrar só o resultado em `validation.md`
- [ ] T048 Fechar `validation.md` com a tabela requisito → evidência (FR-001 a FR-021, NFR-001 a NFR-007, SC-001 a SC-009) e as pendências para a spec de publicação (Nginx, pm2, segredos no servidor, CSP, SC-007)

---

## Dependencies & Execution Order

- **Phase 1** → **Phase 2** → **US1 (Phase 3)** → **US2 (Phase 4)**. US2 estende o componente de US1.
- **US3 (Phase 5)**: T033–T035 dependem só da Phase 2 e podem correr em paralelo com US1/US2; T036 depende de T030.
- **US4 (Phase 6)**: depende só do formulário existir (T023) para o aviso; a Política é independente.
- **Final Phase**: depois das histórias; T047 exige o responsável e a senha de app.

### Parallel Opportunities

- Phase 1: T004 ‖ T005.
- Phase 2: T007 ‖ T008 ‖ T009; depois T011 ‖ T012 (T010 em sequência por criar o transporte usado nos testes seguintes); T017 ao final.
- US1: T020 ‖ T021 (arquivos diferentes) antes de T022–T024.
- US2: T028 ‖ T029.
- US3: T033 pode começar logo após a Phase 2, em paralelo com US1.
- Final: T042 ‖ T043 ‖ T044.

```text
# Exemplo (Phase 2, testes primeiro):
T007 configuracao.test.ts  |  T008 validacao.test.ts  |  T009 email.test.ts
# Exemplo (US2):
T028 us2-corrigir.spec.ts  |  T029 contato-sem-js.spec.ts
```

## Implementation Strategy

- **MVP**: Phases 1–3 (serviço + envio com JavaScript). Ainda não publicável: faltam erros
  e sem JavaScript (US2), antispam (US3) e a Política (US4), todos exigidos antes da
  publicação.
- **Incremental**: US2 → US3 → US4 → Final, com commit por fase quando o responsável pedir.
- Cada fase termina com lint, typecheck, testes e build do pacote afetado, saída real em
  `validation.md`.
