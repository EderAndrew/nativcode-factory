# Data Model: Publicação em produção

Sem banco. As "entidades" são pastas, links e arquivos no servidor, e configurações no
GitHub.

## Unidade publicável

| Unidade     | Origem               | Pacote                                      | Servida por                          |
| ----------- | -------------------- | ------------------------------------------- | ------------------------------------ |
| `site`      | `apps/site/web`      | `out/` com CSP inserida                     | Nginx, `nativcode.com.br`            |
| `site-api`  | `apps/site/api`      | `pnpm deploy --prod --legacy` (autocontido) | pm2 da conta `nativcode`, porta 4310 |
| `precifica` | `apps/precifica/web` | `out/` com CSP inserida                     | Nginx, `precifica.nativcode.com.br`  |

## Versão (release)

`/srv/nativcode/<unidade>/releases/<commit>/`

| Atributo | Regra                                                             |
| -------- | ----------------------------------------------------------------- |
| commit   | 40 caracteres hexadecimais, o commit da `main` que gerou o pacote |
| conteúdo | Exatamente o pacote verificado na CI (SHA-256 conferido)          |
| dono     | `nativcode`; pastas `755`, arquivos `644` (Nginx lê)              |

Estados e transições:

```text
(pacote na CI) --receber--> recebida --ativar--> no ar --ativar outra--> anterior
                                                   ^                        |
                                                   +-------reverter---------+
anterior --nova ativação--> guardada --retenção (além das 5)--> apagada
no ar --ativar site-api sem saúde--> volta a anterior (falha registrada)
```

Invariantes: exatamente uma versão no ar por unidade (depois da primeira ativação); a
versão no ar e a anterior nunca são apagadas; no máximo 5 versões guardadas por unidade.

## Versão no ar

`/srv/nativcode/<unidade>/current` → `releases/<commit>` (link simbólico relativo),
trocado só por `rename` atômico.

## Histórico

`/srv/nativcode/<unidade>/historico.log`, uma linha por evento (contracts/publicar.md).
É a fonte de "anterior" para `reverter` sem commit e de `estado`. Nunca contém
segredos, IPs nem dados de visitantes.

## Arquivo de ambiente do serviço de envio

`/etc/nativcode/site-api.env`, dono `root`, grupo `nativcode`, modo `640`. Variáveis do
ADR 0007 (`CONTATO_DESTINO`, `SMTP_*`, `ORIGEM_PERMITIDA=https://nativcode.com.br`,
`PORTA=4310`). Fora de qualquer versão; a publicação nunca o lê nem o escreve.

## Conta e credencial de publicação

| Item              | Valor                                                                     |
| ----------------- | ------------------------------------------------------------------------- |
| Conta             | `nativcode`, sem senha (`passwd -l`), sem `sudo`, shell `/bin/bash`²      |
| Chave             | ed25519, exclusiva, comentário `nativcode-ci`                             |
| `authorized_keys` | `restrict,command="…/node /usr/local/lib/nativcode/publicar.mjs" <chave>` |
| Escrita           | só `/srv/nativcode` (e `~nativcode/.pm2`)                                 |

² Shell real para o administrador poder entrar com `sudo -iu nativcode` em emergência; a
chave da CI nunca recebe shell (comando forçado).

## Liberação do site

Variável `SITE_ENVIO_CONFIRMADO=true` no ambiente `production` do GitHub (FR-025). Sem
ela, `publicar-site` falha antes de enviar qualquer arquivo.

## Layout completo no servidor

```text
/opt/nativcode/
├── node-v24.x.y-linux-x64/      # root, conferido pelo SHASUMS256
├── node -> node-v24.x.y-linux-x64
└── pm2/                         # pm2 7.1.3 instalado com esse Node
/usr/local/lib/nativcode/publicar.mjs      # root, 644
/etc/nativcode/site-api.env                # root:nativcode, 640
/etc/nginx/sites-available/nativcode.com.br.conf
/etc/nginx/sites-available/precifica.nativcode.com.br.conf
/etc/nginx/snippets/nativcode-cabecalhos.conf
/var/www/letsencrypt/                      # desafio ACME (webroot)
/srv/nativcode/                            # nativcode
├── .trava
├── entrada/
├── site/{releases/,current,historico.log}
├── site-api/{releases/,current,historico.log}
└── precifica/{releases/,current,historico.log}
/home/nativcode/.pm2/                      # daemon pm2 próprio
/home/nativcode/ecosystem.config.cjs       # copiado de infra/servidor/
```

Caminhos do Nginx (`sites-available` + link em `sites-enabled`, ou `conf.d/`) seguem o
que o servidor já usa (**conferir no levantamento**).
