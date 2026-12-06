# Contrato — publicação da unidade `reciboja`

Extensão da spec 005 (contracts dela continuam valendo). Nada aqui muda as unidades
`site`, `site-api` e `precifica`.

## Unidade

| Item                  | Valor                                                                                     |
| --------------------- | ----------------------------------------------------------------------------------------- |
| Nome                  | `reciboja`                                                                                |
| Pasta                 | `apps/reciboja/web` (`out/` do build)                                                     |
| Tipo                  | estático (como `precifica`); sem pm2                                                      |
| Arquivos obrigatórios | `index.html`, `privacidade/index.html`, `termos/index.html`, `404.html`                   |
| Servidor              | `/srv/nativcode/reciboja/{releases,current}`                                              |
| Domínio               | `https://reciboja.nativcode.com.br` (sem `www`)                                           |
| Concorrência (CI)     | `producao-reciboja`                                                                       |
| Publica quando muda   | `apps/reciboja/web`, suas dependências `workspace:`, arquivos da raiz, `infra/`, workflow |

## Smoke test (`node infra/ci/smoke.mjs reciboja`)

User agent `nativcode-smoke/1` (vale para todas as unidades).

| Endereço                                 | Esperado                                                                                          |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `/`                                      | 200, HTML, texto "Seu recibo pronto em segundos.", `<meta>` de CSP, cabeçalhos comuns, `no-cache` |
| `/privacidade/`                          | 200, HTML, "Privacidade"                                                                          |
| `/termos/`                               | 200, HTML, "Termos de uso"                                                                        |
| `/nao-existe-<aleatório>`                | 404, HTML do app                                                                                  |
| `/_next/static/…` citado em `/`          | `public, max-age=31536000, immutable`                                                             |
| `/fontes/Inter-Regular.ttf`              | 200 (fonte do PDF disponível)                                                                     |
| `http://reciboja.nativcode.com.br/x?y=1` | 301 para `https://reciboja.nativcode.com.br/x?y=1`                                                |
| certificado                              | válido, cobre o domínio                                                                           |

## Nginx (`infra/nginx/reciboja.nativcode.com.br.conf`)

- Contexto `http` (topo do arquivo): `map $http_user_agent $reciboja_robo` e
  `log_format reciboja_visitas '$time_iso8601 $request_method $uri $status
$reciboja_robo';` (research §17).
- `server` 80: ACME em `/.well-known/acme-challenge/` e `301` para HTTPS.
- `server` 443: `root /srv/nativcode/reciboja/current`, `try_files $uri $uri.html
$uri/ =404`, `error_page 404 /404.html`, `include nativcode-cabecalhos.conf` em cada
  `location`, cache igual ao Precifica, `access_log /var/log/nginx/reciboja/visitas.log
reciboja_visitas;`.
- `server` 80: `access_log off;` (sem ele, herdaria o `combined` do `nginx.conf`, que
  grava o IP).
- O log fica numa subpasta (`/var/log/nginx/reciboja/`, `root:adm 755`, criada à mão):
  o `/var/log/nginx/*.log` do logrotate do pacote do Nginx não a alcança. Com o arquivo
  direto em `/var/log/nginx/`, as duas regras pegavam o mesmo log e o logrotate pulava o
  `/etc/logrotate.d/nginx` inteiro ("duplicate log entry"; T067, 2026-12-06).
- Nenhuma variável `$remote_addr`, `$http_user_agent` (fora do `map`), `$http_referer`
  ou `$args` em formato de log (teste estático).

## Registros e métrica

- `infra/servidor/logrotate-reciboja` → `/etc/logrotate.d/nativcode-reciboja`, para
  `/var/log/nginx/reciboja/visitas.log`: semanal,
  `rotate 53`, `compress`, `delaycompress`, `missingok`, `notifempty`, `create 0640
www-data adm`, `postrotate` com `nginx -s reopen` só se `nginx -t` passar.
- `infra/servidor/visitas-reciboja.sh` (bash, `set -euo pipefail`, só leitura):

  ```text
  $ sudo bash visitas-reciboja.sh [dias]
  # visitas ReciboJá (GET / 200, sem robôs) — gerado em 2026-12-20T10:00Z
  2026-12-18 37
  2026-12-19 52
  ```

  Lê `/var/log/nginx/reciboja/visitas.log*` (inclusive `.gz`), filtra `GET` em `/` com status `200` e
  robô `0`, agrupa por data (UTC do log). Sem argumentos: todo o histórico disponível.

## Workflow (`.github/workflows/principal.yml`)

- `verificar`: E2E inclui `--filter=@nativcode/reciboja-web`; `shellcheck` inclui
  `visitas-reciboja.sh`; passo "Pacotes" empacota `reciboja`; artefato `pacote-reciboja`.
- `publicar-reciboja`: igual ao `publicar-precifica` (decisão, `receber`, `ativar`,
  smoke, reversão automática), `environment: production`.
- `workflow_dispatch`: `unidade` ganha `reciboja`; `reverter` aceita `reciboja`.

## Servidor (responsável, `infra/README.md`)

Cada passo com fazer, conferir e desfazer:

1. DNS `A reciboja` → IPv4 do VPS (sem `AAAA`, como os outros).
2. `install -d -o nativcode -g nativcode -m 755 /srv/nativcode/reciboja`.
3. Reinstalar `publicar.mjs` (versão com `reciboja`), conferindo o SHA-256; `estado`
   mostra `reciboja: null`.
4. Certificado: `certbot certonly --webroot -w /var/www/letsencrypt -d
reciboja.nativcode.com.br`, `renew --dry-run --cert-name`.
5. Nginx: copiar o arquivo, `ln -s` em `sites-enabled`, `nginx -t`, `systemctl reload
nginx`; conferir que os outros domínios respondem igual (hash do `nginx -T` muda só
   pelo novo arquivo).
6. logrotate: copiar o arquivo, `logrotate -d` sem erros.
7. Primeira publicação pelo `workflow_dispatch` (`reciboja`) depois do merge.
8. Levantamento antes e depois (`levantamento.sh`), comparado como na T051 da spec 005.
