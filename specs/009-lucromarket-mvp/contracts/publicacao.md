# Contrato — publicação da unidade `lucromarket`

Extensão da spec 005 e do padrão das unidades estáticas com visitas e sinal
(`printcost`, contracts/publicacao.md da spec 008, que continua valendo). Executado pelo
procedimento da skill do repositório `nova-unidade-estatica`. Nada aqui muda o
comportamento de `site`, `site-api`, `precifica`, `reciboja`, `orcapro` e `printcost`; as
mudanças compartilhadas são a unidade nova nas listas de `infra/`, no workflow e no
`visitas.sh` (saída das outras inalterada).

## Unidade

| Item                  | Valor                                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------------------------- |
| Nome                  | `lucromarket`                                                                                              |
| Pasta                 | `apps/lucromarket/web` (`out/` do build)                                                                   |
| Tipo                  | estático; sem pm2                                                                                          |
| Arquivos obrigatórios | `index.html`, `404.html`, `perguntas-frequentes/index.html`, `privacidade/index.html`, `termos/index.html` |
| Servidor              | `/srv/nativcode/lucromarket/{releases,current}`                                                            |
| Domínio               | `https://lucromarket.nativcode.com.br` (sem `www`)                                                         |
| Concorrência (CI)     | `producao-lucromarket`                                                                                     |
| Publica quando muda   | `apps/lucromarket/web`, suas dependências `workspace:`, arquivos da raiz, `infra/`, workflow               |

Mudanças: acrescentar `lucromarket` às listas de `infra/ci/precisa-publicar.mjs`,
`infra/ci/empacotar.mjs`, `infra/ci/smoke.mjs`, `infra/ci/apps-e2e.mjs` e
`infra/servidor/publicar.mjs`, com os casos nos testes existentes.

## Smoke test (`node infra/ci/smoke.mjs lucromarket`)

| Endereço                                              | Esperado                                                                                                                    |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `/`                                                   | 200, HTML, texto "Descubra quanto realmente sobra de cada venda.", `<meta>` de CSP, cabeçalhos comuns, `no-cache`, canônica |
| `/perguntas-frequentes/`, `/privacidade/`, `/termos/` | 200, HTML com o `<h1>` de cada página                                                                                       |
| `/nao-existe-<aleatório>`                             | 404, HTML com "LucroMarket"                                                                                                 |
| `/_next/static/…` citado em `/`                       | `public, max-age=31536000, immutable`                                                                                       |
| `/uso/calculo`                                        | 204, sem corpo, `Cache-Control: no-store`                                                                                   |
| `POST /uso/calculo`                                   | 405                                                                                                                         |
| `http://lucromarket.nativcode.com.br/x?y=1`           | 301 para `https://lucromarket.nativcode.com.br/x?y=1`                                                                       |
| certificado                                           | válido, cobre o domínio                                                                                                     |

`User-Agent: nativcode-smoke/1` (robô, fora das contagens). Variáveis de teste:
`SMOKE_BASE_LUCROMARKET`, `SMOKE_BASE_HTTP_LUCROMARKET`.

## Nginx (`infra/nginx/lucromarket.nativcode.com.br.conf`)

Cópia do arquivo do PrintCost com o nome trocado (autocontido): `map $http_user_agent
$lucromarket_robo`, `log_format lucromarket_visitas '$time_iso8601 $request_method $uri
$status $lucromarket_robo'`, `server` 80 (ACME, 301, sem registro), `server` 443 (`root
/srv/nativcode/lucromarket/current`, `try_files $uri $uri.html $uri/ =404`, `error_page 404
/404.html`, cabeçalhos comuns, cache igual ao PrintCost, `access_log
/var/log/nginx/lucromarket/visitas.log lucromarket_visitas`) e o `location = /uso/calculo`
igual ao do PrintCost (204, `no-store`, 405 para outros métodos, sem `deny` nem
`limit_req`). Teste estático (`node:test`): nenhuma variável de IP, user agent (fora do
`map`), referer ou consulta em formato de log.

## Registros e métrica

- `infra/servidor/logrotate-lucromarket` → `/etc/logrotate.d/nativcode-lucromarket`,
  mesmas opções do PrintCost.
- `infra/servidor/visitas.sh` aceita `lucromarket`, com três colunas como `printcost`:

  ```text
  $ sudo bash visitas.sh lucromarket 7
  # visitas LucroMarket (GET / 200 e GET /uso/calculo 204, sem robôs) — gerado em …
  # data visitas calculos
  ```

  As outras unidades mantêm a saída. `visitas.test.mjs` cobre a nova unidade.

## Workflow (`.github/workflows/principal.yml`)

- E2E por app (ADR 0012): `apps-e2e.mjs` conhece `@nativcode/lucromarket-web`; o job roda
  só quando o app é afetado.
- "Pacotes" empacota `lucromarket`; artefato `pacote-lucromarket`.
- `publicar-lucromarket`: igual ao `publicar-printcost`, `environment: production`, grupo
  `producao-lucromarket`.
- `workflow_dispatch`: `unidade` e `reverter` aceitam `lucromarket`.
- `workflow.test.mjs`: casos da nova unidade.

## Servidor (responsável, `infra/README.md`, seção do LucroMarket)

Os mesmos 12 passos do PrintCost (levantamento antes; DNS `A lucromarket` sem `AAAA`, pelo
MCP `hostinger` com autorização; pasta da unidade; reinstalar `publicar.mjs` **antes** do
merge com o job novo; certificado; pasta de registros; Nginx; logrotate; `visitas.sh`;
primeira publicação pelo `workflow_dispatch`; rollback de verificação; levantamento
depois), cada um com fazer, conferir e desfazer. Snapshot do VPS antes do passo do Nginx,
pelo MCP, só com autorização. Tarefas marcadas só com a saída real no `validation.md`.

## Site institucional (FR-058)

Só depois da primeira publicação e da verificação do responsável: entrada `lucromarket`
em `apps/site/web/src/content/produtos.ts` (research §23), ícone novo, testes do site para
cinco produtos; o card aparece quando o `site` publica.
