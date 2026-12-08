# Contrato — publicação da unidade `printcost`

Extensão da spec 005 e do padrão das unidades `reciboja` e `orcapro` (contracts
publicacao.md das specs 006 e 007, que continuam valendo). Nada aqui muda o
comportamento de `site`, `site-api`, `precifica`, `reciboja` e `orcapro`; a única mudança
compartilhada é a unidade nova no `visitas.sh` (saída das outras inalterada).

## Unidade

| Item                  | Valor                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------ |
| Nome                  | `printcost`                                                                                |
| Pasta                 | `apps/printcost/web` (`out/` do build)                                                     |
| Tipo                  | estático; sem pm2                                                                          |
| Arquivos obrigatórios | `index.html`, `404.html`                                                                   |
| Servidor              | `/srv/nativcode/printcost/{releases,current}`                                              |
| Domínio               | `https://printcost.nativcode.com.br` (sem `www`)                                           |
| Concorrência (CI)     | `producao-printcost`                                                                       |
| Publica quando muda   | `apps/printcost/web`, suas dependências `workspace:`, arquivos da raiz, `infra/`, workflow |

Mudanças: acrescentar `printcost` às listas de `infra/ci/precisa-publicar.mjs`,
`infra/ci/empacotar.mjs`, `infra/ci/smoke.mjs` e `infra/servidor/publicar.mjs`, com os
casos nos testes existentes (FR-029).

## Smoke test (`node infra/ci/smoke.mjs printcost`)

| Endereço                                  | Esperado                                                                                                    |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `/`                                       | 200, HTML, texto "Quanto custa sua impressão 3D?", `<meta>` de CSP, cabeçalhos comuns, `no-cache`, canônica |
| `/nao-existe-<aleatório>`                 | 404, HTML com "PrintCost"                                                                                   |
| `/_next/static/…` citado em `/`           | `public, max-age=31536000, immutable`                                                                       |
| `/uso/calculo`                            | 204, sem corpo, `Cache-Control: no-store`                                                                   |
| `POST /uso/calculo`                       | 405                                                                                                         |
| `http://printcost.nativcode.com.br/x?y=1` | 301 para `https://printcost.nativcode.com.br/x?y=1`                                                         |
| certificado                               | válido, cobre o domínio                                                                                     |

O smoke usa `User-Agent: nativcode-smoke/1`, marcado como robô: não entra nas contagens.
Variáveis de teste: `SMOKE_BASE_PRINTCOST`, `SMOKE_BASE_HTTP_PRINTCOST`.

## Nginx (`infra/nginx/printcost.nativcode.com.br.conf`)

Cópia do arquivo do OrçaPro com o nome trocado (autocontido), mais o sinal:

- `map $http_user_agent $printcost_robo` (mesma lista) e `log_format printcost_visitas
'$time_iso8601 $request_method $uri $status $printcost_robo';`.
- `server` 80: ACME, `301` para HTTPS, `access_log off;`.
- `server` 443: `root /srv/nativcode/printcost/current`, `try_files $uri $uri.html $uri/
=404`, `error_page 404 /404.html`, cabeçalhos comuns em cada `location`, cache igual ao
  OrçaPro (sem a regra das fontes do PDF), `access_log
/var/log/nginx/printcost/visitas.log printcost_visitas;`, `log_not_found off;`.
- Sinal:

  ```nginx
  location = /uso/calculo {
      include snippets/nativcode-cabecalhos.conf;
      add_header Cache-Control "no-store" always;
      if ($request_method !~ ^(GET|HEAD)$) { return 405; }
      return 204;
  }
  ```

- Teste estático (`node:test`): nenhuma `$remote_addr`, `$http_user_agent` (fora do
  `map`), `$http_referer` ou `$args` em formato de log; o `location = /uso/calculo` existe
  e não usa `deny` nem `limit_req`.

## Registros e métrica

- `infra/servidor/logrotate-printcost` → `/etc/logrotate.d/nativcode-printcost`, mesmas
  opções do OrçaPro.
- `infra/servidor/visitas.sh` aceita `printcost`:

  ```text
  $ sudo bash visitas.sh printcost 7
  # visitas PrintCost (GET / 200 e GET /uso/calculo 204, sem robôs) — gerado em 2027-01-10T10:00Z
  # data visitas calculos
  2027-01-08 40 12
  2027-01-09 55 21
  ```

  `reciboja` e `orcapro` continuam com a saída de hoje. `visitas.test.mjs` cobre as três
  unidades; `shellcheck` no `verificar` continua igual.

## Workflow (`.github/workflows/principal.yml`)

- `verificar`: E2E inclui `--filter=@nativcode/printcost-web`; "Pacotes" empacota
  `printcost`; artefato `pacote-printcost`.
- `publicar-printcost`: igual ao `publicar-orcapro` (decisão, `receber`, `ativar`, smoke,
  reversão automática), `environment: production`, grupo `producao-printcost`.
- `workflow_dispatch`: `unidade` ganha `printcost`; `reverter` aceita `printcost`.
- `workflow.test.mjs`: casos da nova unidade.

## Servidor (responsável, `infra/README.md`, seção do PrintCost)

Cada passo com fazer, conferir e desfazer; a tarefa só é marcada com a saída real no
`validation.md` (FR-027):

1. Levantamento antes (`levantamento.sh`).
2. DNS `A printcost` → IPv4 do VPS (sem `AAAA`).
3. `install -d -o nativcode -g nativcode -m 755 /srv/nativcode/printcost`.
4. Reinstalar `publicar.mjs` (com `printcost`), conferindo o SHA-256; `estado` mostra
   `printcost: null`. **Antes** do merge com o job `publicar-printcost`.
5. Certificado: `certbot certonly --webroot -w /var/www/letsencrypt -d
printcost.nativcode.com.br`; `certbot renew --dry-run --cert-name
printcost.nativcode.com.br`.
6. Pasta de registros `/var/log/nginx/printcost` (`root:adm 755`).
7. Nginx: copiar o arquivo, `ln -s` em `sites-enabled`, `nginx -t`, `systemctl reload
nginx`; os outros domínios respondem igual.
8. logrotate: copiar o arquivo, `logrotate -d` sem erros.
9. Atualizar a cópia do `visitas.sh`; conferir `visitas.sh orcapro 7` igual à saída
   anterior.
10. Primeira publicação pelo `workflow_dispatch` (`printcost`) depois do merge; smoke ok;
    `curl -s -o /dev/null -w '%{http_code}' https://printcost.nativcode.com.br/uso/calculo`
    → 204 e a linha correspondente no registro, sem IP.
11. Rollback de verificação: `reverter printcost` e `publicar printcost`, conferindo que
    as outras unidades não mudam (SC-016).
12. Levantamento depois, comparado com o de antes.

## Site institucional (FR-028)

Só depois do passo 10 e da verificação do responsável: entrada `printcost` em
`apps/site/web/src/content/produtos.ts` (research §23), ícone `"impressora-3d"`, testes do
site atualizados; o card aparece quando o `site` publica.
