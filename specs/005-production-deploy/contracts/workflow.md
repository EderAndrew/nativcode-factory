# Contrato: workflow de verificação e publicação (`.github/workflows/principal.yml`)

## Gatilhos

| Evento                       | Faz                                                                                          |
| ---------------------------- | -------------------------------------------------------------------------------------------- |
| `pull_request` para `main`   | `verificar`. Nunca publica nem lê segredos de produção                                       |
| `push` em `main`             | `verificar` + jobs de publicação (cada um decide se a unidade mudou desde o no ar)           |
| `workflow_dispatch` (`main`) | `acao=publicar`: verifica e publica `unidade` mesmo sem mudança; `acao=reverter`: só reverte |

Entradas do `workflow_dispatch`:

| Entrada   | Valores                                      | Padrão     |
| --------- | -------------------------------------------- | ---------- |
| `acao`    | `publicar`, `reverter`                       | `publicar` |
| `unidade` | `todas`, `site`, `site-api`, `precifica`     | `todas`    |
| `versao`  | commit de 40 caracteres (só para `reverter`) | vazio      |

`reverter` com `unidade=todas` é recusado (reverter um app por vez).

## Jobs

| Job                  | Depende de           | Ambiente     | Faz                                                                                                                               |
| -------------------- | -------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `verificar`          | —                    | —            | `pnpm audit --prod --audit-level high`; lint, typecheck, testes, build e E2E de tudo; pacotes das 3 unidades + SHA-256; artefatos |
| `publicar-site-api`  | `verificar`          | `production` | `estado` → `precisa-publicar.mjs` → (se sim) `receber` → `ativar` → smoke `site-api` → (falha) `reverter`                         |
| `publicar-site`      | `publicar-site-api`¹ | `production` | Exige `SITE_ENVIO_CONFIRMADO`; depois igual, para `site`                                                                          |
| `publicar-precifica` | `verificar`          | `production` | Igual, para `precifica`                                                                                                           |
| `reverter`           | —                    | `production` | Só no `workflow_dispatch` com `acao=reverter`: `reverter` → smoke da unidade                                                      |

¹ Roda quando `publicar-site-api` termina com sucesso, inclusive sem publicar (unidade sem
mudança) ou pulado; não roda se ele falhou.

Os jobs de publicação têm `if:` com `github.ref == 'refs/heads/main'` e evento `push` ou
`workflow_dispatch` (com `unidade` igual à do job ou `todas`). Checkout com
`fetch-depth: 0` e `filter: blob:none` (para `git diff` contra o commit no ar). Cada job
usa `concurrency: { group: producao-<unidade>, cancel-in-progress: false }`; o job
`reverter` usa o grupo da unidade pedida. Sem mudança na unidade, o job termina com
sucesso e escreve "sem mudança desde <commit>" no resumo.

## Artefatos (entre `verificar` e publicação)

| Nome               | Conteúdo                                             |
| ------------------ | ---------------------------------------------------- |
| `site.tar.gz`      | `apps/site/web/out/` (com a CSP inserida)            |
| `precifica.tar.gz` | `apps/precifica/web/out/` (com a CSP inserida)       |
| `site-api.tar.gz`  | saída do `pnpm deploy --prod --legacy` do `site-api` |
| `*.sha256`         | SHA-256 de cada pacote                               |

Retenção dos artefatos: 7 dias.

## Segredos e variáveis (ambiente `production`, regra de branch: só `main`)

| Nome                    | Tipo     | Conteúdo                                                                           |
| ----------------------- | -------- | ---------------------------------------------------------------------------------- |
| `DEPLOY_SSH_KEY`        | segredo  | Chave privada ed25519 exclusiva da publicação                                      |
| `DEPLOY_HOST`           | segredo  | Endereço (IP ou nome) do VPS                                                       |
| `DEPLOY_PORT`           | variável | Porta SSH (padrão 22)                                                              |
| `DEPLOY_KNOWN_HOSTS`    | segredo  | Linha(s) `known_hosts` do VPS (de `ssh-keyscan`, conferida pela impressão digital) |
| `SITE_ENVIO_CONFIRMADO` | variável | `true` depois de `verificar` e `enviar-teste` no servidor (FR-025)                 |
| `SMOKE_FALHAR`          | variável | Só para o teste de rollback (quickstart §2); removida depois                       |

Nenhum segredo no job `verificar`; `pull_request` de fork nunca os recebe.

## Resumo do workflow

Cada job de publicação escreve no resumo (`$GITHUB_STEP_SUMMARY`): unidade, commit
publicado (ou "sem mudança"), commit anterior, resultado do smoke test e, quando houver,
a reversão — sem endereço do servidor nem saída de segredos.
