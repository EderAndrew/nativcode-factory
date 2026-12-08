# Contrato — publicação da unidade `orcapro`

Extensão da spec 005 e do padrão da unidade `reciboja` (contracts/publicacao.md da spec
006, que continua valendo). Nada aqui muda o comportamento das unidades `site`,
`site-api`, `precifica` e `reciboja`; a única mudança compartilhada é o script de
contagem de visitas (abaixo).

## Unidade

| Item                  | Valor                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------- |
| Nome                  | `orcapro`                                                                                |
| Pasta                 | `apps/orcapro/web` (`out/` do build)                                                     |
| Tipo                  | estático (como `precifica` e `reciboja`); sem pm2                                        |
| Arquivos obrigatórios | `index.html`, `privacidade/index.html`, `termos/index.html`, `404.html`                  |
| Servidor              | `/srv/nativcode/orcapro/{releases,current}`                                              |
| Domínio               | `https://orcapro.nativcode.com.br` (sem `www`)                                           |
| Concorrência (CI)     | `producao-orcapro`                                                                       |
| Publica quando muda   | `apps/orcapro/web`, suas dependências `workspace:`, arquivos da raiz, `infra/`, workflow |

Mudanças: acrescentar `orcapro` às listas de `infra/ci/precisa-publicar.mjs`,
`infra/ci/empacotar.mjs`, `infra/ci/smoke.mjs` e `infra/servidor/publicar.mjs`, com os
casos correspondentes nos testes existentes (sem nova abstração, FR-071).

## Smoke test (`node infra/ci/smoke.mjs orcapro`)

| Endereço                                | Esperado                                                                                               |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `/`                                     | 200, HTML, texto "Orçamentos profissionais, sem complicação.", `<meta>` de CSP, cabeçalhos, `no-cache` |
| `/privacidade/`                         | 200, HTML, "Privacidade"                                                                               |
| `/termos/`                              | 200, HTML, "Termos de uso"                                                                             |
| `/nao-existe-<aleatório>`               | 404, HTML com "OrçaPro"                                                                                |
| `/_next/static/…` citado em `/`         | `public, max-age=31536000, immutable`                                                                  |
| `/fontes/Inter-Regular.ttf`             | 200                                                                                                    |
| `http://orcapro.nativcode.com.br/x?y=1` | 301 para `https://orcapro.nativcode.com.br/x?y=1`                                                      |
| certificado                             | válido, cobre o domínio                                                                                |

Variáveis de teste: `SMOKE_BASE_ORCAPRO`, `SMOKE_BASE_HTTP_ORCAPRO`.

## Nginx (`infra/nginx/orcapro.nativcode.com.br.conf`)

Cópia do arquivo do ReciboJá com o nome trocado (autocontido; desligar um domínio não
afeta o outro):

- Contexto `http`: `map $http_user_agent $orcapro_robo` (mesma lista de robôs) e
  `log_format orcapro_visitas '$time_iso8601 $request_method $uri $status
$orcapro_robo';`.
- `server` 80: ACME, `301` para HTTPS, `access_log off;`.
- `server` 443: `root /srv/nativcode/orcapro/current`, `try_files $uri $uri.html $uri/
=404`, `error_page 404 /404.html`, cabeçalhos comuns em cada `location`, cache igual
  ao ReciboJá, `access_log /var/log/nginx/orcapro/visitas.log orcapro_visitas;`,
  `log_not_found off;`.
- Teste estático: nenhuma `$remote_addr`, `$http_user_agent` (fora do `map`),
  `$http_referer` ou `$args` em formato de log.

## Registros e métrica

- `infra/servidor/logrotate-orcapro` → `/etc/logrotate.d/nativcode-orcapro`, para
  `/var/log/nginx/orcapro/visitas.log`, com as mesmas opções do ReciboJá.
- **`infra/servidor/visitas.sh`** substitui `visitas-reciboja.sh` (FR-071):

  ```text
  $ sudo bash visitas.sh <reciboja|orcapro> [dias]
  # visitas OrçaPro (GET / 200, sem robôs) — gerado em 2026-12-20T10:00Z
  2026-12-18 12
  2026-12-19 20
  ```

  - Primeiro argumento obrigatório, de uma lista fechada (`reciboja` → ReciboJá,
    `orcapro` → OrçaPro); qualquer outro valor: uso e código 2.
  - Pasta `/var/log/nginx/<unidade>` (ou `VISITAS_PASTA` nos testes); mesmo filtro e
    saída do script anterior.
  - `visitas-reciboja.test.mjs` vira `visitas.test.mjs`, cobrindo as duas unidades,
    unidade inválida e dias inválidos; `shellcheck infra/servidor/visitas.sh` no
    `verificar`; `CLAUDE.md` e `infra/README.md` atualizados.

## Workflow (`.github/workflows/principal.yml`)

- `verificar`: E2E inclui `--filter=@nativcode/orcapro-web`; `shellcheck` troca para
  `visitas.sh`; "Pacotes" empacota `orcapro`; artefato `pacote-orcapro`.
- `publicar-orcapro`: igual ao `publicar-reciboja` (decisão, `receber`, `ativar`, smoke,
  reversão automática), `environment: production`, grupo `producao-orcapro`.
- `workflow_dispatch`: `unidade` ganha `orcapro`; `reverter` aceita `orcapro`.
- `workflow.test.mjs`: casos da nova unidade.

## Servidor (responsável, `infra/README.md`, seção do OrçaPro)

Cada passo com fazer, conferir e desfazer; a tarefa só é marcada com a saída real
registrada no `validation.md` (FR-068):

1. Levantamento antes (`levantamento.sh`).
2. DNS `A orcapro` → IPv4 do VPS (sem `AAAA`).
3. `install -d -o nativcode -g nativcode -m 755 /srv/nativcode/orcapro`.
4. Reinstalar `publicar.mjs` (com `orcapro`), conferindo o SHA-256; `estado` mostra
   `orcapro: null`. Precisa acontecer **antes** do merge com o job `publicar-orcapro`.
5. Certificado: `certbot certonly --webroot -w /var/www/letsencrypt -d
orcapro.nativcode.com.br`; `certbot renew --dry-run --cert-name
orcapro.nativcode.com.br`.
6. Pasta de registros `/var/log/nginx/orcapro` (`root:adm 755`).
7. Nginx: copiar o arquivo, `ln -s` em `sites-enabled`, `nginx -t`, `systemctl reload
nginx`; conferir que os outros domínios respondem igual (o `nginx -T` muda só pelo
   arquivo novo).
8. logrotate: copiar o arquivo, `logrotate -d` sem erros.
9. Trocar `visitas-reciboja.sh` por `visitas.sh` onde o responsável guarda o script;
   conferir `visitas.sh reciboja 7` igual à saída anterior.
10. Primeira publicação pelo `workflow_dispatch` (`orcapro`) depois do merge; smoke ok.
11. Rollback de verificação: `reverter orcapro` e `publicar orcapro`, conferindo que as
    outras unidades não mudam (SC-016).
12. Levantamento depois, comparado com o de antes.

## Site institucional (FR-069)

Só depois do passo 10 e da verificação do responsável: entrada `orcapro` em
`apps/site/web/src/content/produtos.ts` (research §26), ícone `"orcamento"`, testes do
site atualizados; a publicação do `site` segue a regra normal (o card só aparece quando o
`site` publica).
