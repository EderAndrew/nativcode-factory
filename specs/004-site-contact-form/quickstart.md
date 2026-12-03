# Quickstart: validar o formulário de contato

Pré-requisitos: Node 24 (`nvm use`), `pnpm install --frozen-lockfile`, Chromium do
Playwright instalado (`pnpm --filter @nativcode/site-web exec playwright install
chromium`).

## 1. Serviço de envio (sem e-mail real)

```sh
pnpm --filter @nativcode/site-api lint
pnpm --filter @nativcode/site-api typecheck
pnpm --filter @nativcode/site-api test
```

Esperado: testes de validação, limites (relógio injetado), montagem do e-mail, tratamento
da requisição (cada linha da tabela de [contracts/api.md](contracts/api.md)), configuração
e integração HTTP com transporte de teste, todos passando.

## 2. Site e E2E

```sh
pnpm --filter @nativcode/site-web test
pnpm exec turbo run test:e2e --filter=@nativcode/site-web
```

O servidor dos E2E sobe o serviço com `CONTATO_TRANSPORTE=arquivo:<tmp>` e encaminha
`/api/contato`. Esperado: estados do formulário ([contracts/ui.md](contracts/ui.md)),
envio sem JavaScript (páginas de resultado), isca, limite, axe sem violações e nenhuma
ocorrência do destino de teste no HTML/JS entregue.

## 3. Destino fora do repositório

```sh
git grep -nE "@gmail\.com" -- ':!*.lock' || echo "nenhum Gmail no repositório"
```

Esperado: nenhuma ocorrência (SC-003). Os testes usam só `@exemplo.test`.

## 4. Verificação completa

```sh
pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm format:check
pnpm audit --prod
```

Esperado: tudo passando; Precifica sem mudanças.

## 5. Envio real (manual, máquina local, com autorização do responsável)

1. Criar `apps/site/api/.env` (ignorado pelo git) a partir de `.env.example`, com a senha
   de app do Gmail e o destino.
2. `pnpm --filter @nativcode/site-api verificar` → `ok`.
3. `pnpm --filter @nativcode/site-api enviar-teste` → `enviado`; a mensagem chega à
   caixa de entrada em até 1 minuto (SC-001).
4. Subir o serviço com `ORIGEM_PERMITIDA=http://localhost:4174` e o site com o servidor
   dos E2E; enviar pelo formulário; responder ao e-mail recebido e conferir que a resposta
   vai para o e-mail do visitante.
5. Apagar `apps/site/api/.env` se não for mais usado.

## 6. Produção (spec de publicação)

Levantamento do servidor antes, Nginx, pm2, arquivo de ambiente no servidor, `verificar`
e `enviar-teste` no servidor, e confirmação de que o sistema existente segue no ar
(SC-007). Fora desta spec; só com autorização explícita.
