# infra — publicação em produção

Modelos de configuração do servidor e programas da publicação (spec
[005](../specs/005-production-deploy/spec.md), [ADR 0008](../docs/adr/0008-production-deploy.md)).
Não é pacote do workspace. A CI **nunca** aplica nada desta pasta ao servidor: Nginx,
certificados, conta e pm2 são preparados à mão, uma vez, pelo responsável, seguindo este
arquivo.

```text
infra/
├── ci/empacotar.mjs           # tar.gz + .sha256 de uma unidade (roda na CI ou à mão)
├── ci/precisa-publicar.mjs    # a unidade mudou desde a versão no ar? (research §2)
├── ci/smoke.mjs               # verificação depois de publicar, de fora (research §12)
├── servidor/publicar.mjs      # comando forçado da chave da CI (contracts/publicar.md)
├── servidor/ecosystem.config.cjs   # pm2 da conta nativcode
├── servidor/levantamento.sh   # retrato do servidor, só leitura (research §16)
├── servidor/visitas.sh        # visitas por dia do ReciboJá, do OrçaPro, do PrintCost ou do LucroMarket, só leitura
├── servidor/logrotate-reciboja    # rotação do registro de visitas do ReciboJá (spec 006)
├── servidor/logrotate-orcapro     # rotação do registro de visitas do OrçaPro (spec 007)
├── servidor/logrotate-printcost   # rotação do registro de visitas do PrintCost (spec 008)
├── servidor/logrotate-lucromarket # rotação do registro de visitas do LucroMarket (spec 009)
└── nginx/                     # um arquivo por domínio + cabeçalhos comuns
```

O servidor já roda outro sistema em produção. Nenhum passo abaixo altera o `nginx.conf`
global, o Node, o pm2 ou os certificados desse sistema. Em caso de dúvida, pare e
compare com o levantamento "antes" (seção seguinte).

Convenções: `$` roda no computador do responsável; `#` roda no servidor com a conta de
administrador (com `sudo`). `<…>` é um valor a preencher; nenhum deles (IP, chave,
e-mail, senha) vai para o repositório, para o `validation.md` ou para o chat.

## Antes de começar

**Fazer**: copie a pasta `infra/` do commit da `main` que será publicado para o servidor,
com o seu acesso de administrador, e tire o levantamento "antes":

```sh
$ scp -r infra <admin>@<servidor>:/tmp/nativcode-infra
# sudo bash /tmp/nativcode-infra/servidor/levantamento.sh > ~/levantamento-antes.txt
```

O `levantamento.sh` só lê: versões de SO, Node do sistema, Nginx e certbot; portas em
escuta; processos do pm2 de cada conta (nome, estado, reinícios e memória, sem variáveis
de ambiente); `sshd -T` (`permituserenvironment` e `acceptenv`); o hash do `nginx -T` e os
`server_name`; certificados (nomes e validade); disco; memória; unidades com falha. Não
inicia nem reinicia nada (com o daemon do pm2 parado, a conta aparece como "daemon
parado").

A saída fica **fora do repositório**: no diretório da sua conta de administrador no
servidor (`~/levantamento-antes.txt`). Ela mostra portas, nomes de processos e domínios
do outro sistema: não vai para commits nem para o chat; no `validation.md` entra só o
resumo do `diff`, sem esses detalhes.

**Conferir**:

```sh
# head -n 1 ~/levantamento-antes.txt          # "# levantamento — <data UTC>"
# grep -c '^## ' ~/levantamento-antes.txt     # 9 seções
```

Leia a seção do pm2 e a das portas: o outro sistema precisa aparecer ali como está hoje
(processos `online`). Se aparecer "pm2 não encontrado", rode de novo com o caminho do pm2
dele: `# sudo PM2_BIN=<caminho do pm2> bash /tmp/nativcode-infra/servidor/levantamento.sh > ~/levantamento-antes.txt`.

**Desfazer**: nada a desfazer (só leitura); o arquivo pode ser apagado depois da
comparação em "Depois da preparação".

## Preparação do servidor

Uma vez, na ordem. Cada passo tem **fazer**, **conferir** e **desfazer**.

### 1. DNS

**Fazer**: no painel do domínio, registros `A` de `nativcode.com.br`,
`www.nativcode.com.br` e `precifica.nativcode.com.br` para o IPv4 do VPS. Registro
`AAAA` só se o IPv6 do VPS estiver configurado e respondendo (o Let's Encrypt usa o IPv6
quando existe).

**Conferir**:

```sh
$ dig +short nativcode.com.br A
$ dig +short www.nativcode.com.br A
$ dig +short precifica.nativcode.com.br A
# hostname -I            # o mesmo endereço aparece aqui
# ufw status             # 80 e 443 liberados (se o ufw estiver ativo)
```

**Desfazer**: apagar os registros criados.

### 2. Conta `nativcode` e pastas

**Fazer**:

```sh
# useradd --create-home --shell /bin/bash nativcode
# passwd -l nativcode
# install -d -o nativcode -g nativcode -m 755 /srv/nativcode
# install -d -o root -g nativcode -m 750 /etc/nativcode
# install -d -o root -g root -m 755 /var/www/letsencrypt
```

Sem senha e fora de qualquer grupo administrativo; escreve só em `/srv/nativcode` e no
próprio `~/.pm2` (spec 005, `data-model.md` Conta e credencial de publicação e Layout
completo no servidor).

**Conferir**:

```sh
# id nativcode                     # só o grupo nativcode (sem sudo, adm, docker…)
# passwd -S nativcode              # "L" (bloqueada)
# sudo -l -U nativcode             # "not allowed to run sudo"
# stat -c '%U:%G %a %n' /srv/nativcode /etc/nativcode /var/www/letsencrypt
```

**Desfazer**: `# userdel -r nativcode && rm -rf /srv/nativcode /etc/nativcode`.

### 3. Node 24 e pm2 7.1.3 próprios

Separados do Node e do pm2 do outro sistema (research §5).

**Fazer** (`<v24.x.y>` = a versão 24 mais recente em
`https://nodejs.org/dist/latest-v24.x/`):

```sh
# uname -m                                   # x86_64
# V=<v24.x.y>; cd "$(mktemp -d)"
# curl -fsSLO "https://nodejs.org/dist/$V/node-$V-linux-x64.tar.xz"
# curl -fsSLO "https://nodejs.org/dist/$V/SHASUMS256.txt"
# curl -fsSLO "https://nodejs.org/dist/$V/SHASUMS256.txt.sig"
# curl -fsSLo pubring.kbx https://github.com/nodejs/release-keys/raw/HEAD/gpg-only-active-keys/pubring.kbx
# gpgv --keyring=./pubring.kbx SHASUMS256.txt.sig SHASUMS256.txt     # "Good signature"
# grep " node-$V-linux-x64.tar.xz\$" SHASUMS256.txt | sha256sum -c -   # "OK"
# install -d -m 755 /opt/nativcode
# tar -xJf "node-$V-linux-x64.tar.xz" -C /opt/nativcode --no-same-owner
# ln -sfn "node-$V-linux-x64" /opt/nativcode/node
# env PATH=/opt/nativcode/node/bin:/usr/bin:/bin \
    npm install -g --prefix /opt/nativcode/pm2 pm2@7.1.3
# echo 'export PATH=/opt/nativcode/node/bin:/opt/nativcode/pm2/bin:$PATH' >> /home/nativcode/.profile
# install -o nativcode -g nativcode -m 644 /tmp/nativcode-infra/servidor/ecosystem.config.cjs /home/nativcode/
# systemctl list-unit-files 'pm2-*'          # anote; pm2-nativcode não pode existir ainda
# env PATH=/opt/nativcode/node/bin:/usr/bin:/bin \
    /opt/nativcode/pm2/bin/pm2 startup systemd -u nativcode --hp /home/nativcode
# sudo -iu nativcode pm2 save                # lista vazia por enquanto
```

O serviço só é iniciado na primeira publicação do `site-api` (o `publicar.mjs` roda
`pm2 startOrRestart ~/ecosystem.config.cjs --only nativcode-site-api` e `pm2 save`).

**Conferir**:

```sh
# /opt/nativcode/node/bin/node -v            # v24.x.y
# sudo -iu nativcode node -v                 # o mesmo
# sudo -iu nativcode pm2 -v                  # 7.1.3
# systemctl is-enabled pm2-nativcode         # enabled
# systemctl list-unit-files 'pm2-*'          # as do outro sistema continuam iguais
# node -v; pm2 -v                            # na conta do outro sistema: versões de antes
```

**Desfazer**:

```sh
# env PATH=/opt/nativcode/node/bin:/usr/bin:/bin \
    /opt/nativcode/pm2/bin/pm2 unstartup systemd -u nativcode
# rm -rf /opt/nativcode /home/nativcode/.pm2 /home/nativcode/ecosystem.config.cjs
# sed -i '\#/opt/nativcode/node/bin#d' /home/nativcode/.profile
```

### 4. Programa de publicação e chave da CI

**Fazer**, no servidor:

```sh
# install -d -o root -g root -m 755 /usr/local/lib/nativcode
# install -o root -g root -m 644 /tmp/nativcode-infra/servidor/publicar.mjs /usr/local/lib/nativcode/publicar.mjs
# sshd -T | grep -Ei '^(permituserenvironment|acceptenv|allowusers|allowgroups)'
```

O `sshd -T` precisa mostrar `permituserenvironment no` e um `acceptenv` sem variáveis
`NATIVCODE_*` (padrão do Ubuntu: `LANG LC_*`); se houver `allowusers` ou `allowgroups`,
inclua `nativcode` nele (contracts/publicar.md).

No seu computador, uma chave exclusiva da publicação, sem senha (vai para o segredo
`DEPLOY_SSH_KEY` do GitHub na US2, e depois a cópia local é apagada):

```sh
$ ssh-keygen -t ed25519 -C nativcode-ci -N "" -f ./nativcode-ci
$ cat ./nativcode-ci.pub
```

No servidor, o `authorized_keys` fica com o `root` (a conta `nativcode` não consegue
alterá-lo) e a chave só executa o `publicar.mjs`:

```sh
# install -d -o root -g root -m 755 /home/nativcode/.ssh
# printf '%s %s\n' 'restrict,command="/opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs"' '<conteúdo de nativcode-ci.pub>' > /home/nativcode/.ssh/authorized_keys
# chown root:root /home/nativcode/.ssh/authorized_keys && chmod 644 /home/nativcode/.ssh/authorized_keys
```

**Conferir**:

```sh
# sudo -u nativcode -H /opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs estado   # JSON com no_ar null
# sudo -u nativcode touch /usr/local/lib/nativcode/publicar.mjs                                   # Permission denied
$ ssh -i ./nativcode-ci nativcode@<servidor> estado       # o mesmo JSON
$ ssh -i ./nativcode-ci nativcode@<servidor> ls           # "pedido recusado (código 2)"
$ ssh -i ./nativcode-ci nativcode@<servidor>              # "pedido recusado"; nenhum shell
$ ssh -i ./nativcode-ci -N -L 10022:localhost:22 nativcode@<servidor>
$ ssh -p 10022 localhost                                  # em outro terminal: recusado
```

**Desfazer** (também é a revogação da chave, se ela vazar):
`# rm /home/nativcode/.ssh/authorized_keys` e apagar o segredo `DEPLOY_SSH_KEY` do
GitHub. O programa: `# rm -r /usr/local/lib/nativcode`.

### 5. Certificados (Let's Encrypt, `certonly --webroot`)

Os `server` 443 dos arquivos de `infra/nginx/` apontam para os certificados, então eles
vêm antes. `certonly --webroot` não edita nenhum arquivo do Nginx (o modo `--nginx`
reescreveria configurações, inclusive as do outro sistema).

**Fazer**:

```sh
# certbot --version || apt install certbot     # sem python3-certbot-nginx
# certbot certificates                         # anote os certificados do outro sistema
# tee /etc/nginx/conf.d/nativcode-acme.conf >/dev/null <<'EOF'
server {
    listen 80;
    listen [::]:80;
    server_name nativcode.com.br www.nativcode.com.br precifica.nativcode.com.br;
    location ^~ /.well-known/acme-challenge/ { root /var/www/letsencrypt; default_type text/plain; }
    location / { return 404; }
}
EOF
# nginx -t && systemctl reload nginx
# certbot certonly --webroot -w /var/www/letsencrypt --cert-name nativcode.com.br \
    -d nativcode.com.br -d www.nativcode.com.br \
    --deploy-hook 'nginx -t && systemctl reload nginx'
# certbot certonly --webroot -w /var/www/letsencrypt --cert-name precifica.nativcode.com.br \
    -d precifica.nativcode.com.br \
    --deploy-hook 'nginx -t && systemctl reload nginx'
```

Se o certbot pedir um e-mail de aviso, use o do responsável (fica só na conta do
certbot no servidor). O arquivo `nativcode-acme.conf` é removido no passo 6.

**Conferir**:

```sh
# certbot certificates                 # os dois novos, com nomes e validade; os outros iguais
# certbot renew --dry-run              # "Congratulations, all simulated renewals succeeded"
# systemctl list-timers | grep -i certbot   # renovação automática agendada
```

**Desfazer**: `# certbot delete --cert-name nativcode.com.br` (e
`precifica.nativcode.com.br`); `# rm /etc/nginx/conf.d/nativcode-acme.conf && nginx -t &&
systemctl reload nginx`.

### 6. Nginx

**Fazer**: primeiro, veja como o servidor organiza as configurações e se o cache de
arquivos está ligado:

```sh
# ls /etc/nginx/sites-enabled /etc/nginx/conf.d
# grep -Rn open_file_cache /etc/nginx/nginx.conf /etc/nginx/conf.d /etc/nginx/sites-enabled
# nginx -v
```

Se `open_file_cache` aparecer ativo no `http {}`, descomente `open_file_cache off;` nos
dois arquivos (a troca de versão precisa ser vista na hora, research §3). Ajuste HTTP/2
conforme a versão (comentário no topo de `nativcode.com.br.conf`). Depois:

```sh
# install -o root -g root -m 644 /tmp/nativcode-infra/nginx/nativcode-cabecalhos.conf /etc/nginx/snippets/
# install -o root -g root -m 644 /tmp/nativcode-infra/nginx/nativcode.com.br.conf /etc/nginx/sites-available/
# install -o root -g root -m 644 /tmp/nativcode-infra/nginx/precifica.nativcode.com.br.conf /etc/nginx/sites-available/
# ln -s ../sites-available/nativcode.com.br.conf /etc/nginx/sites-enabled/
# ln -s ../sites-available/precifica.nativcode.com.br.conf /etc/nginx/sites-enabled/
# rm /etc/nginx/conf.d/nativcode-acme.conf
# nginx -t && systemctl reload nginx
```

(Se o servidor usa só `conf.d/`, copie os dois arquivos de domínio para lá em vez de
`sites-available` + link.) Recarregue **só** se o `nginx -t` passar.

**Conferir** (antes da primeira publicação as páginas dão `404`; o que importa são os
redirecionamentos, o certificado e os cabeçalhos):

```sh
$ curl -sI http://nativcode.com.br/x | grep -Ei '^(HTTP|location)'          # 301 → https://nativcode.com.br/x
$ curl -sI https://www.nativcode.com.br/x | grep -Ei '^(HTTP|location)'     # 301 → https://nativcode.com.br/x
$ curl -sI http://precifica.nativcode.com.br/ | grep -Ei '^(HTTP|location)' # 301 → https://precifica…
$ curl -sI https://nativcode.com.br/ | grep -Ei '^(strict|x-frame|content-security)'
$ curl -sI http://<domínio do outro sistema>/                                # responde como antes
```

**Desfazer**: remover os dois links de `sites-enabled` e os três arquivos instalados;
`# nginx -t && systemctl reload nginx`.

### 7. Arquivo de ambiente do serviço de envio

Fora de qualquer versão; a publicação nunca o lê nem o escreve (spec 005,
`data-model.md` Arquivo de ambiente do serviço de envio).

**Fazer**:

```sh
# install -o root -g nativcode -m 640 /dev/null /etc/nativcode/site-api.env
# sudoedit /etc/nativcode/site-api.env
```

Conteúdo: as variáveis de `apps/site/api/.env.example` (`CONTATO_DESTINO`, `SMTP_HOST`,
`SMTP_PORTA`, `SMTP_USUARIO`, `SMTP_SENHA`), mais `ORIGEM_PERMITIDA=https://nativcode.com.br`
e `PORTA=4310`. Os valores reais ficam só neste arquivo; nunca os cole no chat, em
commits ou no `validation.md`.

**Conferir** (sem imprimir o conteúdo):

```sh
# stat -c '%U:%G %a' /etc/nativcode/site-api.env      # root:nativcode 640
# sudo -u nativcode test -r /etc/nativcode/site-api.env && echo legível
# grep -c '=' /etc/nativcode/site-api.env              # 7 variáveis
```

**Desfazer**: `# rm /etc/nativcode/site-api.env`.

## Publicação manual

Primeira subida (antes da automação da US2) e caminho de emergência sem GitHub. Usa o
seu acesso de administrador, **nunca** a chave da CI. A ordem é `site-api`, `precifica`
e, só depois de "Verificar o envio", `site`.

**Conferir**: `pub estado` no servidor e, no seu computador, `node infra/ci/smoke.mjs
<unidade>` para cada unidade publicada. **Desfazer**: "Rollback" (no servidor, manual).

### 1. Verificação obrigatória (Constitution), no seu computador

A partir de um checkout limpo do commit a publicar. Se qualquer comando falhar, **não
publique**.

```sh
$ git fetch origin && git switch --detach <commit>
$ git status --short                       # vazio
$ nvm use && pnpm install --frozen-lockfile
$ pnpm audit --prod --audit-level high
$ pnpm lint && pnpm typecheck && pnpm test && pnpm build
$ pnpm --filter @nativcode/precifica-web exec playwright install chromium   # uma vez por máquina
$ pnpm exec turbo run test:e2e --filter=@nativcode/site-web --filter=@nativcode/precifica-web
```

### 2. Pacotes

```sh
$ C=$(git rev-parse HEAD); P=$(mktemp -d)
$ pnpm --filter @nativcode/site-api deploy --prod --legacy "$P/site-api"
$ node infra/ci/empacotar.mjs site-api "$P/site-api" "$P/site-api.tar.gz"
$ node infra/ci/empacotar.mjs precifica apps/precifica/web/out "$P/precifica.tar.gz"
$ node infra/ci/empacotar.mjs site apps/site/web/out "$P/site.tar.gz"
$ pnpm install --frozen-lockfile           # o pnpm deploy --prod altera o estado do workspace
$ echo "$C"; ls "$P"
$ scp "$P"/*.tar.gz "$P"/*.tar.gz.sha256 <admin>@<servidor>:/tmp/
```

### 3. No servidor

```sh
# pub() { sudo -u nativcode -H /opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs "$@"; }
# C=<commit de 40 caracteres>
# for u in site-api precifica; do
    pub receber "$u" "$C" "$(cut -d' ' -f1 "/tmp/$u.tar.gz.sha256")" < "/tmp/$u.tar.gz" &&
    pub ativar "$u" "$C" || break
  done
# pub estado
```

Cada `receber` confere o SHA-256 e o conteúdo antes de gravar; cada `ativar` troca a
versão no ar de uma vez (códigos de saída em
[contracts/publicar.md](../specs/005-production-deploy/contracts/publicar.md)). A
primeira ativação do `site-api` inicia o serviço no pm2 da conta `nativcode`.

### 4. Verificar o envio

Antes de publicar o site (spec 004, FR-020), no servidor, como `nativcode`:

```sh
# sudo -iu nativcode bash -c 'cd /srv/nativcode/site-api/current && node --env-file=/etc/nativcode/site-api.env scripts/verificar.ts'      # ok
# sudo -iu nativcode bash -c 'cd /srv/nativcode/site-api/current && node --env-file=/etc/nativcode/site-api.env scripts/enviar-teste.ts'  # enviado
# sudo -iu nativcode pm2 ls                                  # nativcode-site-api online
# curl -s http://127.0.0.1:4310/api/contato/saude            # 200
```

Confira que a mensagem "[Site NativCode] Mensagem de teste" chegou à caixa de entrada.

### 5. Site

No seu computador, com o mesmo commit:

```sh
$ pnpm --filter @nativcode/site-web verify:release -- --envio-confirmado
```

No servidor:

```sh
# pub receber site "$C" "$(cut -d' ' -f1 /tmp/site.tar.gz.sha256)" < /tmp/site.tar.gz && pub ativar site "$C"
# pub estado
```

### 6. Limpeza

```sh
# rm /tmp/site-api.tar.gz* /tmp/precifica.tar.gz* /tmp/site.tar.gz*
$ rm -rf "$P"
```

## GitHub

A publicação automática (`.github/workflows/principal.yml`, contrato em
[contracts/workflow.md](../specs/005-production-deploy/contracts/workflow.md)) roda a
verificação em todo PR e push para a `main` e, só no push e no `workflow_dispatch` da
`main`, publica cada unidade que mudou desde a versão no ar. Os passos abaixo são feitos
uma vez, pelo responsável, em **Settings** do repositório. Nenhum valor vai para o
repositório nem para o chat.

### 1. Ambiente `production`

**Fazer**: Settings → Environments → New environment → `production`. Em "Deployment
branches and tags", escolher "Selected branches and tags" e adicionar só `main`. Sem
"Required reviewers" (a publicação é automática depois do merge; a revisão acontece no PR).

**Conferir**: a página do ambiente mostra a regra `main` e nenhuma outra branch.

**Desfazer**: apagar o ambiente (apaga junto os segredos e variáveis dele; os jobs de
publicação passam a falhar sem acesso ao servidor).

### 2. Segredos e variáveis do ambiente

Todos **no ambiente `production`**, nunca nos segredos do repositório (o job `verificar`
e os PRs não os recebem):

| Nome                 | Tipo     | Valor                                                                                   |
| -------------------- | -------- | --------------------------------------------------------------------------------------- |
| `DEPLOY_SSH_KEY`     | segredo  | Conteúdo de `./nativcode-ci` (chave privada gerada em "Programa de publicação e chave") |
| `DEPLOY_HOST`        | segredo  | Endereço do servidor, o **mesmo** usado no `ssh-keyscan` abaixo                         |
| `DEPLOY_KNOWN_HOSTS` | segredo  | Saída do `ssh-keyscan` conferida                                                        |
| `DEPLOY_PORT`        | variável | Porta SSH, se não for 22                                                                |

A variável `SITE_ENVIO_CONFIRMADO` também fica neste ambiente, mas só é criada no fim, em
"Liberação do site".

A chave é a exclusiva da publicação (ed25519, sem senha, comentário `nativcode-ci`),
instalada no servidor com `restrict,command=…`. Se ainda não existir, gere-a como em
"Programa de publicação e chave da CI" e instale a parte pública lá antes de seguir.

`DEPLOY_KNOWN_HOSTS`, no seu computador:

```sh
$ ssh-keyscan -t ed25519 -p <porta> <servidor> > ./known_hosts_nativcode
$ ssh-keygen -lf ./known_hosts_nativcode            # impressão digital SHA256:…
```

e, **pelo console do painel do VPS** (não por SSH, que é o que se quer conferir):

```sh
# ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub   # a mesma SHA256:…
```

Só com as duas impressões iguais, cole o conteúdo de `./known_hosts_nativcode` no segredo.
Depois de criar os três segredos:

```sh
$ rm ./nativcode-ci ./nativcode-ci.pub ./known_hosts_nativcode
```

**Conferir**: Settings → Environments → `production` lista `DEPLOY_SSH_KEY`,
`DEPLOY_HOST` e `DEPLOY_KNOWN_HOSTS` em "Environment secrets" e nenhum deles em
Settings → Secrets and variables → Actions → "Repository secrets". Um
`workflow_dispatch` com `acao=publicar` e uma unidade já no ar mostra, no job dela,
"Versão no ar" com o commit atual (a conexão e o `known_hosts` funcionam), e a decisão
"pedido manual".

**Desfazer**: apagar os segredos. Se a chave vazar, revogá-la no servidor (apagar a linha
do `authorized_keys`, "Programa de publicação e chave da CI") e só depois gerar outra.

### 3. Proteção da branch `main`

**Fazer**: Settings → Rules → Rulesets → New branch ruleset, alvo `main`, com "Restrict
deletions", "Block force pushes", "Require a pull request before merging" e "Require
status checks to pass" com a verificação `verificar` (aparece na lista depois de rodar
uma vez num PR). Sem lista de bypass.

**Conferir**: um `git push origin main` direto é recusado; um PR com a verificação
falhando não mostra o botão de merge habilitado.

**Desfazer**: desativar o ruleset (Enforcement status: Disabled).

### 4. Liberação do site

O site tem o formulário de contato, então só é publicado depois de o envio ser conferido
no servidor (spec 005 FR-025, research §14; quickstart §1, itens 10 e 11). O `site-api`
e o Precifica não dependem disso. Sem a liberação, o job `publicar-site` falha no passo
"Liberação do site", **antes** de acessar o servidor ou enviar qualquer arquivo, e o
site continua na versão que estiver no ar. Isso acontece em todo push na `main`, mesmo
sem mudança no site: crie a variável logo depois de conferir o envio.

**Fazer**:

1. Com o `site-api` já publicado, siga "Verificar o envio" (em "Publicação manual"):
   `verificar` → `ok`, `enviar-teste` → `enviado`, e a mensagem "[Site NativCode]
   Mensagem de teste" na caixa de entrada.
2. Settings → Environments → `production` → "Environment variables" → Add variable:
   `SITE_ENVIO_CONFIRMADO` = `true`.
3. Actions → principal → Run workflow, `acao=publicar` e `unidade=site`.

**Conferir**: no job `publicar-site`, o passo "Liberação do site" termina com "Nenhum
bloqueio automático" (o `verify:release` com `--envio-confirmado`), o resumo mostra
"Publicado" e o smoke test passa. A variável aparece no ambiente `production` e não em
Settings → Secrets and variables → Actions → "Repository variables".

**Desfazer**: apagar a variável. O site fica na versão no ar e as publicações dele voltam a
falhar no passo "Liberação do site" até a variável ser criada de novo. Para voltar o site
a uma versão anterior, use "Rollback".

### Como a publicação decide

Em cada job de publicação: `estado <unidade>` no servidor → `infra/ci/precisa-publicar.mjs
<unidade> <no-ar> <commit>` → se sim, `receber` e `ativar` → `infra/ci/smoke.mjs
<unidade>` → (smoke com falha) `reverter` (seção "Rollback"). Sem mudança na unidade, o job termina com sucesso e o resumo do workflow
mostra "Sem mudança desde `<commit>`". O `site-api` publica antes do `site`; o
`precifica` publica em paralelo. Para republicar sem mudança: Actions → principal → Run
workflow, `acao=publicar` e a unidade.

Para conferir à mão a decisão de uma unidade (na raiz do repositório, com histórico):

```sh
$ node infra/ci/precisa-publicar.mjs precifica <commit-no-ar> "$(git rev-parse HEAD)"
$ node infra/ci/smoke.mjs precifica           # contra os endereços públicos
```

## Depois da preparação

Confere que só mudou o que esta spec prevê (SC-005). Rode depois da primeira publicação
das três unidades e, de novo, depois de uma publicação automática qualquer.

**Fazer**, no servidor:

```sh
# sudo bash /tmp/nativcode-infra/servidor/levantamento.sh > ~/levantamento-depois.txt
# diff ~/levantamento-antes.txt ~/levantamento-depois.txt
```

**Conferir**: no `diff`, só podem aparecer:

| Seção         | Diferença esperada                                                                |
| ------------- | --------------------------------------------------------------------------------- |
| cabeçalho     | data                                                                              |
| Portas        | `127.0.0.1:4310` do `node` (serviço de envio)                                     |
| pm2           | conta `nativcode` com `nativcode-site-api online`                                 |
| Nginx         | hash do `nginx -T`; `server_name` `nativcode.com.br`, `www.…` e `precifica.…`     |
| Certificados  | os dos três domínios (se o certbot já existia; senão, a versão dele em "Versões") |
| Disco/Memória | números de uso                                                                    |

Qualquer outra diferença (processos, estado ou reinícios do pm2 do outro sistema, portas
dele, `sshd`, Node do sistema, unidades com falha) é motivo para parar: confira o passo
que a causou e use o **desfazer** dele. O outro sistema também precisa responder como
antes, pelos endereços dele.

No `validation.md` vai só o resumo do `diff` (quais seções mudaram e por quê), sem
endereços, portas ou nomes do outro sistema.

**Desfazer**: nada a desfazer (só leitura). Os arquivos `~/levantamento-*.txt` podem ser
apagados depois do registro.

## ReciboJá

Unidade `reciboja` (spec [006](../specs/006-reciboja-mvp/spec.md),
`contracts/publicacao.md`): estático como o Precifica, sem pm2, em
`https://reciboja.nativcode.com.br` (sem `www`), pasta `/srv/nativcode/reciboja`. Os
passos abaixo valem só para ela; nada muda nas outras unidades nem no outro sistema.

**Ordem obrigatória**: o `publicar.mjs` novo (que aceita `reciboja`) precisa estar
instalado no servidor **antes** do merge que traz o job `publicar-reciboja`. Sem ele, o
`receber reciboja` é recusado (código 2) e o job falha, sem afetar as outras unidades.
Os passos 1 a 6 vêm antes do merge; o 7, depois.

Antes de tudo: o levantamento "antes" (seção "Antes de começar"), guardado como
`~/levantamento-antes-reciboja.txt`, e os arquivos de `infra/` do commit a publicar
copiados para `/tmp/nativcode-infra` no servidor, como na preparação.

### 1. DNS

**Fazer**: no painel do domínio, registro `A` `reciboja` → IPv4 do VPS (o mesmo dos
outros; sem `AAAA`, como eles).

**Conferir**:

```sh
$ dig +short reciboja.nativcode.com.br A      # o mesmo IPv4 de precifica.nativcode.com.br
$ dig +short reciboja.nativcode.com.br AAAA   # vazio
```

**Desfazer**: apagar o registro `A` `reciboja`.

### 2. Pasta

**Fazer**:

```sh
# install -d -o nativcode -g nativcode -m 755 /srv/nativcode/reciboja
```

**Conferir**: `# stat -c '%U:%G %a %n' /srv/nativcode/reciboja` → `nativcode:nativcode 755`.

**Desfazer**: `# rmdir /srv/nativcode/reciboja` (vazia antes da primeira publicação).

### 3. Programa de publicação com `reciboja`

**Fazer**: reinstalar o `infra/servidor/publicar.mjs` do commit a publicar, como em
"Atualizar o programa no servidor" (seção "Rollback"), conferindo o SHA-256:

```sh
$ shasum -a 256 infra/servidor/publicar.mjs           # no seu computador
$ scp infra/servidor/publicar.mjs <admin>@<servidor>:/tmp/publicar.mjs
# install -o root -g root -m 644 /tmp/publicar.mjs /usr/local/lib/nativcode/publicar.mjs && rm /tmp/publicar.mjs
# sha256sum /usr/local/lib/nativcode/publicar.mjs     # o mesmo hash
```

**Conferir**:

```sh
# sudo -u nativcode -H /opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs estado
```

O JSON mostra `"reciboja": { "no_ar": null, … }` e as outras três unidades com as mesmas
versões de antes.

**Desfazer**: reinstalar o `publicar.mjs` do commit anterior do mesmo jeito (só depois
de reverter o merge; senão o job `publicar-reciboja` falha).

### 4. Certificado

O `server` 443 do arquivo do ReciboJá aponta para o certificado, então ele vem antes do
Nginx. Enquanto o arquivo do domínio não está ativo, um `server` temporário só para o
desafio responde na porta 80 (como no passo 5 da preparação).

**Fazer**:

```sh
# tee /etc/nginx/conf.d/nativcode-acme-reciboja.conf >/dev/null <<'EOF'
server {
    listen 80;
    listen [::]:80;
    server_name reciboja.nativcode.com.br;
    access_log off;
    location ^~ /.well-known/acme-challenge/ { root /var/www/letsencrypt; default_type text/plain; }
    location / { return 404; }
}
EOF
# nginx -t && systemctl reload nginx
# certbot certonly --webroot -w /var/www/letsencrypt --cert-name reciboja.nativcode.com.br \
    -d reciboja.nativcode.com.br \
    --deploy-hook 'nginx -t && systemctl reload nginx'
```

**Conferir**:

```sh
# certbot certificates                                           # o novo; os outros iguais
# certbot renew --dry-run --cert-name reciboja.nativcode.com.br  # simulação com sucesso
```

**Desfazer**: `# certbot delete --cert-name reciboja.nativcode.com.br`;
`# rm /etc/nginx/conf.d/nativcode-acme-reciboja.conf && nginx -t && systemctl reload nginx`.

### 5. Nginx

O arquivo traz, no topo (contexto `http`), o `map` que marca robôs e o `log_format
reciboja_visitas`, que grava só data, método, caminho sem consulta, status e "é robô?"
(nunca IP, user agent, referer ou query string). Se `open_file_cache` estiver ativo no
`http {}` (passo 6 da preparação), descomente `open_file_cache off;` nele também.

**Fazer**:

```sh
# nginx -T 2>/dev/null | sha256sum                                   # hash "antes"
# nginx -T 2>/dev/null | grep '^# configuration file' > ~/nginx-arquivos-antes.txt
# install -d -o root -g adm -m 755 /var/log/nginx/reciboja          # pasta do registro de visitas
# install -o root -g root -m 644 /tmp/nativcode-infra/nginx/reciboja.nativcode.com.br.conf /etc/nginx/sites-available/
# ln -s ../sites-available/reciboja.nativcode.com.br.conf /etc/nginx/sites-enabled/
# rm /etc/nginx/conf.d/nativcode-acme-reciboja.conf
# nginx -t && systemctl reload nginx
```

(Se o servidor usa só `conf.d/`, copie o arquivo para lá.) Recarregue **só** se o
`nginx -t` passar.

**Conferir** (antes da primeira publicação as páginas dão `404`):

```sh
# nginx -T 2>/dev/null | sha256sum                                   # mudou
# nginx -T 2>/dev/null | grep '^# configuration file' | diff ~/nginx-arquivos-antes.txt -
#   → só entra reciboja.nativcode.com.br.conf (e sai o nativcode-acme-reciboja.conf)
$ curl -sI 'http://reciboja.nativcode.com.br/x?y=1' | grep -Ei '^(HTTP|location)'   # 301 → https://reciboja.nativcode.com.br/x?y=1
$ curl -sI https://reciboja.nativcode.com.br/ | grep -Ei '^(HTTP|strict|x-frame)'  # 404 com os cabeçalhos
$ curl -sI https://nativcode.com.br/ | grep -Ei '^HTTP'                             # como antes
$ curl -sI https://precifica.nativcode.com.br/ | grep -Ei '^HTTP'                   # como antes
$ curl -sI http://<domínio do outro sistema>/                                       # como antes
# tail -n 3 /var/log/nginx/reciboja/visitas.log     # "data método caminho status robô", sem IP
```

**Desfazer**: `# rm /etc/nginx/sites-enabled/reciboja.nativcode.com.br.conf
/etc/nginx/sites-available/reciboja.nativcode.com.br.conf && nginx -t && systemctl reload
nginx`; depois, `# rm -r /var/log/nginx/reciboja`.

### 6. Rotação do registro de visitas

Semanal, 53 rotações (cerca de um ano), comprimido. O registro fica numa subpasta,
`/var/log/nginx/reciboja/visitas.log`, de propósito: o logrotate do pacote do Nginx
rotaciona `/var/log/nginx/*.log`, e um mesmo arquivo em duas regras faz o logrotate
acusar "duplicate log entry" e **pular a regra do Nginx inteira** (o `access.log` e o
`error.log` do servidor, inclusive os do outro sistema, deixariam de ser rotacionados).
Foi o que aconteceu na primeira tentativa, com o arquivo direto em `/var/log/nginx/`
(T067). O segundo `logrotate -d` abaixo confere que não há duplicidade.

**Fazer**:

```sh
# install -o root -g root -m 644 /tmp/nativcode-infra/servidor/logrotate-reciboja /etc/logrotate.d/nativcode-reciboja
```

**Conferir**:

```sh
# logrotate -d /etc/logrotate.d/nativcode-reciboja 2>&1 | grep -Ei 'error:|reciboja'  # sem "error:"
# logrotate -d /etc/logrotate.conf 2>&1 | grep -Ei 'error:|duplicate'                # vazio
```

Se o segundo comando mostrar `duplicate` ou `error:`, desfaça na hora (abaixo): a regra
do Nginx está sendo pulada.

**Desfazer**: `# rm /etc/logrotate.d/nativcode-reciboja` (o registro de visitas fica sem
rotação; nada mais muda).

### 7. Primeira publicação

Depois do merge, o push na `main` publica a unidade (sem versão no ar, o
`precisa-publicar` responde "nenhuma versão no ar"). Se o job não rodou ou falhou antes
do envio: Actions → principal → Run workflow, `acao=publicar`, `unidade=reciboja`.

**Conferir**: no resumo do job, `reciboja` publicado com smoke test `success`; as outras
unidades "Sem mudança"; e, de fora, `$ node infra/ci/smoke.mjs reciboja`.

**Desfazer**: `reverter reciboja` (seção "Rollback"). Na primeira publicação não há
versão anterior: tirar o domínio do ar é desfazer o passo 5.

### 8. Levantamento "depois"

Como em "Depois da preparação", comparado com `~/levantamento-antes-reciboja.txt`. Só
podem mudar: a data; no Nginx, o hash do `nginx -T` e o `server_name`
`reciboja.nativcode.com.br`; em Certificados, o novo; disco e memória. Qualquer outra
diferença: pare e use o **desfazer** do passo que a causou.

Visitas: seção "Métrica de visitas".

## OrçaPro

Unidade `orcapro` (spec [007](../specs/007-orcapro-mvp/spec.md),
`contracts/publicacao.md`): estática como o ReciboJá, sem pm2, em
`https://orcapro.nativcode.com.br` (sem `www`), pasta `/srv/nativcode/orcapro`. Os passos
abaixo valem só para ela; nada muda nas outras unidades nem no outro sistema. A única
mudança compartilhada é o script de visitas: `visitas.sh <reciboja|orcapro> [dias]`
substitui o `visitas-reciboja.sh` (passo 9).

**Ordem obrigatória**: o `publicar.mjs` novo (que aceita `orcapro`) precisa estar
instalado no servidor **antes** do merge que traz o job `publicar-orcapro`. Sem ele, o
`receber orcapro` é recusado (código 2) e o job falha, sem afetar as outras unidades. Os
passos 1 a 9 vêm antes do merge; do 10 em diante, depois. Cada passo só é marcado em
`specs/007-orcapro-mvp/validation.md` com a saída real colada (sem IP, chave, e-mail nem
nomes do outro sistema).

Os arquivos de `infra/` do commit a publicar (o da branch do PR) vão para
`/tmp/nativcode-infra` no servidor, como na preparação:

```sh
$ scp -r infra <admin>@<servidor>:/tmp/nativcode-infra
```

### 1. Levantamento "antes"

**Fazer**:

```sh
# sudo bash /tmp/nativcode-infra/servidor/levantamento.sh > ~/levantamento-antes-orcapro.txt
```

**Conferir**: `# head -n 1 ~/levantamento-antes-orcapro.txt` mostra `# levantamento —
<data UTC>`; `# grep -c '^## ' ~/levantamento-antes-orcapro.txt` → `9`.

**Desfazer**: nada a desfazer (só leitura).

### 2. DNS

**Fazer**: no painel do domínio, registro `A` `orcapro` → IPv4 do VPS (o mesmo dos
outros; sem `AAAA`, como eles).

**Conferir**:

```sh
$ dig +short orcapro.nativcode.com.br A      # o mesmo IPv4 de reciboja.nativcode.com.br
$ dig +short orcapro.nativcode.com.br AAAA   # vazio
```

**Desfazer**: apagar o registro `A` `orcapro`.

### 3. Pasta

**Fazer**:

```sh
# install -d -o nativcode -g nativcode -m 755 /srv/nativcode/orcapro
```

**Conferir**: `# stat -c '%U:%G %a %n' /srv/nativcode/orcapro` → `nativcode:nativcode 755`.

**Desfazer**: `# rmdir /srv/nativcode/orcapro` (vazia antes da primeira publicação).

### 4. Programa de publicação com `orcapro`

**Fazer**: reinstalar o `infra/servidor/publicar.mjs` da branch do PR, como em
"Atualizar o programa no servidor" (seção "Rollback"), conferindo o SHA-256:

```sh
$ shasum -a 256 infra/servidor/publicar.mjs           # no seu computador
$ scp infra/servidor/publicar.mjs <admin>@<servidor>:/tmp/publicar.mjs
# install -o root -g root -m 644 /tmp/publicar.mjs /usr/local/lib/nativcode/publicar.mjs && rm /tmp/publicar.mjs
# sha256sum /usr/local/lib/nativcode/publicar.mjs     # o mesmo hash
```

**Conferir**:

```sh
# sudo -u nativcode -H /opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs estado
```

O JSON mostra `"orcapro": { "no_ar": null, … }` e as outras quatro unidades com as mesmas
versões de antes.

**Desfazer**: reinstalar o `publicar.mjs` da `main` do mesmo jeito (só depois de
reverter o merge, se ele já aconteceu; senão o job `publicar-orcapro` falha).

### 5. Certificado

O `server` 443 do arquivo do OrçaPro aponta para o certificado, então ele vem antes do
Nginx. Enquanto o arquivo do domínio não está ativo, um `server` temporário só para o
desafio responde na porta 80 (como no ReciboJá).

**Fazer**:

```sh
# tee /etc/nginx/conf.d/nativcode-acme-orcapro.conf >/dev/null <<'EOF'
server {
    listen 80;
    listen [::]:80;
    server_name orcapro.nativcode.com.br;
    access_log off;
    location ^~ /.well-known/acme-challenge/ { root /var/www/letsencrypt; default_type text/plain; }
    location / { return 404; }
}
EOF
# nginx -t && systemctl reload nginx
# certbot certonly --webroot -w /var/www/letsencrypt --cert-name orcapro.nativcode.com.br \
    -d orcapro.nativcode.com.br \
    --deploy-hook 'nginx -t && systemctl reload nginx'
```

**Conferir**:

```sh
# certbot certificates                                          # o novo; os outros iguais
# certbot renew --dry-run --cert-name orcapro.nativcode.com.br  # simulação com sucesso
```

**Desfazer**: `# certbot delete --cert-name orcapro.nativcode.com.br`;
`# rm /etc/nginx/conf.d/nativcode-acme-orcapro.conf && nginx -t && systemctl reload nginx`.

### 6. Pasta de registros

Subpasta própria pelo mesmo motivo do ReciboJá (passo 6 dele): fica fora do
`/var/log/nginx/*.log` do logrotate do pacote do Nginx.

**Fazer**: `# install -d -o root -g adm -m 755 /var/log/nginx/orcapro`

**Conferir**: `# stat -c '%U:%G %a %n' /var/log/nginx/orcapro` → `root:adm 755`.

**Desfazer**: `# rm -r /var/log/nginx/orcapro` (depois de desfazer o passo 7).

### 7. Nginx

`infra/nginx/orcapro.nativcode.com.br.conf` é uma cópia autocontida do arquivo do
ReciboJá com o nome trocado. Ele traz:

- o `map` próprio (`$orcapro_robo`);
- o `log_format orcapro_visitas`, que grava só data, método, caminho sem consulta,
  status e "é robô?" (nunca IP, user agent, referer ou query string);
- `try_files $uri $uri.html $uri/ =404` (o OrçaPro exporta com barra no fim: `/termos/`
  é `termos/index.html`);
- a 404 do próprio app.

Se `open_file_cache` estiver ativo no `http {}`, descomente `open_file_cache off;` nele
também.

**Fazer**:

```sh
# nginx -T 2>/dev/null | sha256sum                                   # hash "antes"
# nginx -T 2>/dev/null | grep '^# configuration file' > ~/nginx-arquivos-antes-orcapro.txt
# install -o root -g root -m 644 /tmp/nativcode-infra/nginx/orcapro.nativcode.com.br.conf /etc/nginx/sites-available/
# ln -s ../sites-available/orcapro.nativcode.com.br.conf /etc/nginx/sites-enabled/
# rm /etc/nginx/conf.d/nativcode-acme-orcapro.conf
# nginx -t && systemctl reload nginx
```

(Se o servidor usa só `conf.d/`, copie o arquivo para lá.) Recarregue **só** se o
`nginx -t` passar.

**Conferir** (antes da primeira publicação as páginas dão `404`):

```sh
# nginx -T 2>/dev/null | sha256sum                                   # mudou
# nginx -T 2>/dev/null | grep '^# configuration file' | diff ~/nginx-arquivos-antes-orcapro.txt -
#   → só entra orcapro.nativcode.com.br.conf (e sai o nativcode-acme-orcapro.conf)
$ curl -sI 'http://orcapro.nativcode.com.br/x?y=1' | grep -Ei '^(HTTP|location)'   # 301 → https://orcapro.nativcode.com.br/x?y=1
$ curl -sI https://orcapro.nativcode.com.br/ | grep -Ei '^(HTTP|strict|x-frame)'  # 404 com os cabeçalhos
$ curl -sI https://nativcode.com.br/ | grep -Ei '^HTTP'                            # como antes
$ curl -sI https://precifica.nativcode.com.br/ | grep -Ei '^HTTP'                  # como antes
$ curl -sI https://reciboja.nativcode.com.br/ | grep -Ei '^HTTP'                   # como antes
$ curl -sI http://<domínio do outro sistema>/                                      # como antes
# tail -n 3 /var/log/nginx/orcapro/visitas.log     # "data método caminho status robô", sem IP
```

**Desfazer**: `# rm /etc/nginx/sites-enabled/orcapro.nativcode.com.br.conf
/etc/nginx/sites-available/orcapro.nativcode.com.br.conf && nginx -t && systemctl reload
nginx`.

### 8. Rotação do registro de visitas

Semanal, 53 rotações (cerca de um ano), comprimido; as mesmas opções do ReciboJá.

**Fazer**:

```sh
# install -o root -g root -m 644 /tmp/nativcode-infra/servidor/logrotate-orcapro /etc/logrotate.d/nativcode-orcapro
```

**Conferir**:

```sh
# logrotate -d /etc/logrotate.d/nativcode-orcapro 2>&1 | grep -Ei 'error:|orcapro'  # sem "error:"
# logrotate -d /etc/logrotate.conf 2>&1 | grep -Ei 'error:|duplicate'              # vazio
```

Se o segundo comando mostrar `duplicate` ou `error:`, desfaça na hora (abaixo): a regra
do Nginx está sendo pulada.

**Desfazer**: `# rm /etc/logrotate.d/nativcode-orcapro` (o registro de visitas fica sem
rotação; nada mais muda).

### 9. Script de visitas

`infra/servidor/visitas.sh <reciboja|orcapro> [dias]` substitui o `visitas-reciboja.sh`.
A lista de unidades é fechada e a saída é a mesma. Troque o script onde você o guarda (por
exemplo, a cópia em `/tmp` ou na sua pasta do servidor).

**Fazer**:

```sh
$ git show origin/main:infra/servidor/visitas-reciboja.sh > /tmp/visitas-reciboja.sh   # o antigo, para comparar
$ scp infra/servidor/visitas.sh /tmp/visitas-reciboja.sh <admin>@<servidor>:/tmp/
```

**Conferir** (só a linha `# visitas …` pode diferir, pelo horário):

```sh
# diff <(sudo bash /tmp/visitas-reciboja.sh 7 | tail -n +2) <(sudo bash /tmp/visitas.sh reciboja 7 | tail -n +2)   # vazio
# sudo bash /tmp/visitas.sh orcapro 7       # só o cabeçalho (ainda sem visitas)
# sudo bash /tmp/visitas.sh precifica       # uso e código 2
# rm /tmp/visitas-reciboja.sh               # e qualquer outra cópia do script antigo
```

**Desfazer**: voltar a usar o `visitas-reciboja.sh` da `main` anterior ao merge. Ele só
lê os registros, e nada no servidor depende dele.

### 10. Primeira publicação

Depois do merge, o push na `main` publica a unidade (sem versão no ar, o
`precisa-publicar` responde "nenhuma versão no ar"). As outras unidades também
republicam, porque o merge muda `infra/` e o workflow (regra de sempre). Se o job do
OrçaPro não rodou ou falhou antes do envio: Actions → principal → Run workflow,
`acao=publicar`, `unidade=orcapro`.

**Conferir**: no resumo do job, `orcapro` publicado com smoke test `success`; e, de fora,
`$ node infra/ci/smoke.mjs orcapro`.

**Desfazer**: `reverter orcapro` (seção "Rollback"). Na primeira publicação não há versão
anterior: tirar o domínio do ar é desfazer o passo 7.

### 11. Rollback de verificação (SC-016)

Precisa de duas versões guardadas: a primeira publicação e uma seguinte (um commit novo
que mude o OrçaPro, ou `acao=publicar` depois de um commit novo na `main`).

**Fazer**: Actions → principal → Run workflow, `acao=reverter`, `unidade=orcapro`, sem
versão; depois `acao=publicar`, `unidade=orcapro`.

**Conferir**:

- no resumo do `reverter`, "Antes" e "Depois" são diferentes e o smoke dá `success`;
- depois do `publicar`, a versão mais nova volta ao ar;
- as outras unidades estão nas mesmas versões de antes.

```sh
# sudo -u nativcode -H /opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs estado
# sudo bash /tmp/visitas.sh orcapro 7                                                       # visitas por dia
# zcat -f /var/log/nginx/orcapro/visitas.log* | grep -cE '([0-9]{1,3}\.){3}[0-9]{1,3}'     # 0 (sem IP)
```

**Desfazer**: `acao=publicar`, `unidade=orcapro` (volta para a versão do commit da
`main`).

### 12. Levantamento "depois"

Como em "Depois da preparação", comparado com `~/levantamento-antes-orcapro.txt`. Só
podem mudar: a data; no Nginx, o hash do `nginx -T` e o `server_name`
`orcapro.nativcode.com.br`; em Certificados, o novo; disco e memória. Qualquer outra
diferença: pare e use o **desfazer** do passo que a causou.

## PrintCost

Unidade `printcost` (spec [008](../specs/008-printcost-mvp/spec.md),
`contracts/publicacao.md`): estática como o OrçaPro, sem pm2, em
`https://printcost.nativcode.com.br` (sem `www`), pasta `/srv/nativcode/printcost`. Os
passos abaixo valem só para ela; nada muda nas outras unidades nem no outro sistema. A
única mudança compartilhada é o script de visitas, que passa a aceitar `printcost` (com
uma terceira coluna, a dos cálculos, só para ela); a saída de `reciboja` e `orcapro` não
muda (passo 9).

Diferenças em relação ao OrçaPro: o conteúdo mínimo do pacote é só `index.html` e
`404.html` (sem páginas legais próprias); o Nginx não tem a regra das fontes do PDF e
ganha o sinal de cálculo, `location = /uso/calculo` (`GET`/`HEAD` → `204` sem corpo e
`no-store`; outro método → `405`), que o app pede uma vez por sessão, no primeiro
resultado.

**Ordem obrigatória**: o `publicar.mjs` novo (que aceita `printcost`) precisa estar
instalado no servidor **antes** do merge que traz o job `publicar-printcost`. Sem ele, o
`receber printcost` é recusado (código 2) e o job falha, sem afetar as outras unidades.
Os passos 1 a 9 vêm antes do merge; do 10 em diante, depois. Cada passo só é marcado em
`specs/008-printcost-mvp/validation.md` com a saída real colada (sem IP, chave, e-mail nem
nomes do outro sistema).

Os arquivos de `infra/` do commit a publicar (o da branch do PR) vão para
`/tmp/nativcode-infra` no servidor, como na preparação:

```sh
$ scp -r infra <admin>@<servidor>:/tmp/nativcode-infra
```

### 1. Levantamento "antes"

**Fazer**:

```sh
# sudo bash /tmp/nativcode-infra/servidor/levantamento.sh > ~/levantamento-antes-printcost.txt
```

**Conferir**: `# head -n 1 ~/levantamento-antes-printcost.txt` mostra `# levantamento —
<data UTC>`; `# grep -c '^## ' ~/levantamento-antes-printcost.txt` → `9`.

**Desfazer**: nada a desfazer (só leitura).

### 2. DNS

**Fazer**: no painel do domínio, registro `A` `printcost` → IPv4 do VPS (o mesmo dos
outros; sem `AAAA`, como eles).

**Conferir**:

```sh
$ dig +short printcost.nativcode.com.br A      # o mesmo IPv4 de orcapro.nativcode.com.br
$ dig +short printcost.nativcode.com.br AAAA   # vazio
```

**Desfazer**: apagar o registro `A` `printcost`.

### 3. Pasta

**Fazer**:

```sh
# install -d -o nativcode -g nativcode -m 755 /srv/nativcode/printcost
```

**Conferir**: `# stat -c '%U:%G %a %n' /srv/nativcode/printcost` →
`nativcode:nativcode 755`.

**Desfazer**: `# rmdir /srv/nativcode/printcost` (vazia antes da primeira publicação).

### 4. Programa de publicação com `printcost`

**Fazer**: reinstalar o `infra/servidor/publicar.mjs` da branch do PR, como em
"Atualizar o programa no servidor" (seção "Rollback"), conferindo o SHA-256:

```sh
$ shasum -a 256 infra/servidor/publicar.mjs           # no seu computador
$ scp infra/servidor/publicar.mjs <admin>@<servidor>:/tmp/publicar.mjs
# install -o root -g root -m 644 /tmp/publicar.mjs /usr/local/lib/nativcode/publicar.mjs && rm /tmp/publicar.mjs
# sha256sum /usr/local/lib/nativcode/publicar.mjs     # o mesmo hash
```

**Conferir**:

```sh
# sudo -u nativcode -H /opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs estado
```

O JSON mostra `"printcost": { "no_ar": null, … }` e as outras cinco unidades com as
mesmas versões de antes.

**Desfazer**: reinstalar o `publicar.mjs` da `main` do mesmo jeito (só depois de
reverter o merge, se ele já aconteceu; senão o job `publicar-printcost` falha).

### 5. Certificado

O `server` 443 do arquivo do PrintCost aponta para o certificado, então ele vem antes do
Nginx. Enquanto o arquivo do domínio não está ativo, um `server` temporário só para o
desafio responde na porta 80 (como no OrçaPro).

**Fazer**:

```sh
# tee /etc/nginx/conf.d/nativcode-acme-printcost.conf >/dev/null <<'EOF'
server {
    listen 80;
    listen [::]:80;
    server_name printcost.nativcode.com.br;
    access_log off;
    location ^~ /.well-known/acme-challenge/ { root /var/www/letsencrypt; default_type text/plain; }
    location / { return 404; }
}
EOF
# nginx -t && systemctl reload nginx
# certbot certonly --webroot -w /var/www/letsencrypt --cert-name printcost.nativcode.com.br \
    -d printcost.nativcode.com.br \
    --deploy-hook 'nginx -t && systemctl reload nginx'
```

**Conferir**:

```sh
# certbot certificates                                            # o novo; os outros iguais
# certbot renew --dry-run --cert-name printcost.nativcode.com.br  # simulação com sucesso
```

**Desfazer**: `# certbot delete --cert-name printcost.nativcode.com.br`;
`# rm /etc/nginx/conf.d/nativcode-acme-printcost.conf && nginx -t && systemctl reload nginx`.

### 6. Pasta de registros

Subpasta própria pelo mesmo motivo do ReciboJá (passo 6 dele): fica fora do
`/var/log/nginx/*.log` do logrotate do pacote do Nginx.

**Fazer**: `# install -d -o root -g adm -m 755 /var/log/nginx/printcost`

**Conferir**: `# stat -c '%U:%G %a %n' /var/log/nginx/printcost` → `root:adm 755`.

**Desfazer**: `# rm -r /var/log/nginx/printcost` (depois de desfazer o passo 7).

### 7. Nginx

`infra/nginx/printcost.nativcode.com.br.conf` é uma cópia autocontida do arquivo do
OrçaPro com o nome trocado, sem a regra das fontes do PDF. Ele traz:

- o `map` próprio (`$printcost_robo`);
- o `log_format printcost_visitas`, que grava só data, método, caminho sem consulta,
  status e "é robô?" (nunca IP, user agent, referer ou query string);
- `try_files $uri $uri.html $uri/ =404` (o PrintCost exporta com barra no fim:
  `/como-funciona/` é `como-funciona/index.html`);
- a 404 do próprio app;
- o sinal de cálculo, `location = /uso/calculo`, sem `deny` nem `limit_req` (o número é
  indicativo).

Se `open_file_cache` estiver ativo no `http {}`, descomente `open_file_cache off;` nele
também.

**Fazer**:

```sh
# nginx -T 2>/dev/null | sha256sum                                   # hash "antes"
# nginx -T 2>/dev/null | grep '^# configuration file' > ~/nginx-arquivos-antes-printcost.txt
# install -o root -g root -m 644 /tmp/nativcode-infra/nginx/printcost.nativcode.com.br.conf /etc/nginx/sites-available/
# ln -s ../sites-available/printcost.nativcode.com.br.conf /etc/nginx/sites-enabled/
# rm /etc/nginx/conf.d/nativcode-acme-printcost.conf
# nginx -t && systemctl reload nginx
```

(Se o servidor usa só `conf.d/`, copie o arquivo para lá.) Recarregue **só** se o
`nginx -t` passar.

**Conferir** (antes da primeira publicação as páginas dão `404`; o sinal já responde):

```sh
# nginx -T 2>/dev/null | sha256sum                                   # mudou
# nginx -T 2>/dev/null | grep '^# configuration file' | diff ~/nginx-arquivos-antes-printcost.txt -
#   → só entra printcost.nativcode.com.br.conf (e sai o nativcode-acme-printcost.conf)
$ curl -sI 'http://printcost.nativcode.com.br/x?y=1' | grep -Ei '^(HTTP|location)'   # 301 → https://printcost.nativcode.com.br/x?y=1
$ curl -sI https://printcost.nativcode.com.br/ | grep -Ei '^(HTTP|strict|x-frame)'  # 404 com os cabeçalhos
$ curl -s -o /dev/null -w '%{http_code}\n' https://printcost.nativcode.com.br/uso/calculo            # 204
$ curl -s -o /dev/null -w '%{http_code}\n' -X POST https://printcost.nativcode.com.br/uso/calculo    # 405
$ curl -sI https://printcost.nativcode.com.br/uso/calculo | grep -Ei '^(cache-control|x-frame)'    # no-store e os cabeçalhos
$ curl -sI https://nativcode.com.br/ | grep -Ei '^HTTP'                              # como antes
$ curl -sI https://precifica.nativcode.com.br/ | grep -Ei '^HTTP'                    # como antes
$ curl -sI https://reciboja.nativcode.com.br/ | grep -Ei '^HTTP'                     # como antes
$ curl -sI https://orcapro.nativcode.com.br/ | grep -Ei '^HTTP'                      # como antes
$ curl -sI http://<domínio do outro sistema>/                                        # como antes
# tail -n 3 /var/log/nginx/printcost/visitas.log     # "data método caminho status robô", sem IP
```

**Desfazer**: `# rm /etc/nginx/sites-enabled/printcost.nativcode.com.br.conf
/etc/nginx/sites-available/printcost.nativcode.com.br.conf && nginx -t && systemctl
reload nginx`.

### 8. Rotação do registro de visitas

Semanal, 53 rotações (cerca de um ano), comprimido; as mesmas opções do OrçaPro.

**Fazer**:

```sh
# install -o root -g root -m 644 /tmp/nativcode-infra/servidor/logrotate-printcost /etc/logrotate.d/nativcode-printcost
```

**Conferir**:

```sh
# logrotate -d /etc/logrotate.d/nativcode-printcost 2>&1 | grep -Ei 'error:|printcost'  # sem "error:"
# logrotate -d /etc/logrotate.conf 2>&1 | grep -Ei 'error:|duplicate'                  # vazio
```

Se o segundo comando mostrar `duplicate` ou `error:`, desfaça na hora (abaixo): a regra
do Nginx está sendo pulada.

**Desfazer**: `# rm /etc/logrotate.d/nativcode-printcost` (o registro de visitas fica sem
rotação; nada mais muda).

### 9. Script de visitas

`infra/servidor/visitas.sh` passa a aceitar `printcost`. Para ela, a saída tem uma linha
`# data visitas calculos` e três colunas por dia (visitas: `GET /` com `200`; cálculos:
`GET /uso/calculo` com `204`; sem robôs nas duas). Para `reciboja` e `orcapro`, a saída é
a mesma de antes. Troque o script onde você o guarda (por exemplo, a cópia em `/tmp` ou na
sua pasta do servidor).

**Fazer**:

```sh
$ git show origin/main:infra/servidor/visitas.sh > /tmp/visitas-antes.sh   # o atual, para comparar
$ scp infra/servidor/visitas.sh /tmp/visitas-antes.sh <admin>@<servidor>:/tmp/
```

**Conferir** (só a linha `# visitas …` pode diferir, pelo horário):

```sh
# diff <(sudo bash /tmp/visitas-antes.sh orcapro 7 | tail -n +2) <(sudo bash /tmp/visitas.sh orcapro 7 | tail -n +2)     # vazio
# diff <(sudo bash /tmp/visitas-antes.sh reciboja 7 | tail -n +2) <(sudo bash /tmp/visitas.sh reciboja 7 | tail -n +2)   # vazio
# sudo bash /tmp/visitas.sh printcost 7     # cabeçalho, "# data visitas calculos" e as linhas do passo 7
# sudo bash /tmp/visitas.sh precifica       # uso e código 2
# rm /tmp/visitas-antes.sh
```

**Desfazer**: voltar a usar o `visitas.sh` da `main` anterior ao merge. Ele só lê os
registros, e nada no servidor depende dele.

### 10. Primeira publicação

Depois do merge, o push na `main` publica a unidade (sem versão no ar, o
`precisa-publicar` responde "nenhuma versão no ar"). As outras unidades também
republicam, porque o merge muda `infra/` e o workflow (regra de sempre). Se o job do
PrintCost não rodou ou falhou antes do envio: Actions → principal → Run workflow,
`acao=publicar`, `unidade=printcost`.

**Conferir**: no resumo do job, `printcost` publicado com smoke test `success` (o smoke
inclui `/uso/calculo` → `204` e `POST` → `405`); e, de fora:

```sh
$ node infra/ci/smoke.mjs printcost
$ curl -s -o /dev/null -w '%{http_code}\n' https://printcost.nativcode.com.br/uso/calculo   # 204
# tail -n 1 /var/log/nginx/printcost/visitas.log   # "<data> GET /uso/calculo 204 1" (curl é robô), sem IP
```

**Desfazer**: `reverter printcost` (seção "Rollback"). Na primeira publicação não há
versão anterior: tirar o domínio do ar é desfazer o passo 7.

### 11. Rollback de verificação (SC-016)

Precisa de duas versões guardadas: a primeira publicação e uma seguinte (um commit novo
que mude o PrintCost, ou `acao=publicar` depois de um commit novo na `main`).

**Fazer**: Actions → principal → Run workflow, `acao=reverter`, `unidade=printcost`, sem
versão; depois `acao=publicar`, `unidade=printcost`.

**Conferir**:

- no resumo do `reverter`, "Antes" e "Depois" são diferentes e o smoke dá `success`;
- depois do `publicar`, a versão mais nova volta ao ar;
- as outras unidades estão nas mesmas versões de antes.

```sh
# sudo -u nativcode -H /opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs estado
# sudo bash /tmp/visitas.sh printcost 7                                                       # visitas e cálculos por dia
# zcat -f /var/log/nginx/printcost/visitas.log* | grep -cE '([0-9]{1,3}\.){3}[0-9]{1,3}'     # 0 (sem IP)
# zcat -f /var/log/nginx/printcost/visitas.log* | grep -c '?'                                # 0 (sem valores nem consulta)
```

**Desfazer**: `acao=publicar`, `unidade=printcost` (volta para a versão do commit da
`main`).

### 12. Levantamento "depois"

Como em "Depois da preparação", comparado com `~/levantamento-antes-printcost.txt`. Só
podem mudar: a data; no Nginx, o hash do `nginx -T` e o `server_name`
`printcost.nativcode.com.br`; em Certificados, o novo; disco e memória. Qualquer outra
diferença: pare e use o **desfazer** do passo que a causou.

## LucroMarket

Unidade `lucromarket` (spec [009](../specs/009-lucromarket-mvp/spec.md),
`contracts/publicacao.md`): estática como o PrintCost, sem pm2, em
`https://lucromarket.nativcode.com.br` (sem `www`), pasta `/srv/nativcode/lucromarket`.
Os passos abaixo valem só para ela; nada muda nas outras unidades nem no outro sistema. A
única mudança compartilhada é o script de visitas, que passa a aceitar `lucromarket`
(com a coluna dos cálculos, como o PrintCost); a saída de `reciboja`, `orcapro` e
`printcost` não muda (passo 9).

Diferenças em relação ao PrintCost: o conteúdo mínimo do pacote tem cinco arquivos
(`index.html`, `404.html`, `perguntas-frequentes/index.html`,
`privacidade/index.html` e `termos/index.html`), e o smoke confere também essas três
páginas. O Nginx é o mesmo, com o nome trocado, inclusive o sinal de cálculo
(`location = /uso/calculo`: `GET`/`HEAD` → `204` sem corpo e `no-store`; outro
método → `405`), que o app pede uma vez por sessão, no primeiro resultado válido.

**Ordem obrigatória**: o `publicar.mjs` novo (que aceita `lucromarket`) precisa estar
instalado no servidor **antes** do merge que traz o job `publicar-lucromarket`. Sem ele, o
`receber lucromarket` é recusado (código 2) e o job falha, sem afetar as outras unidades.
Os passos 1 a 9 vêm antes do merge; do 10 em diante, depois. Cada passo só é marcado em
`specs/009-lucromarket-mvp/validation.md` com a saída real colada (sem IP, chave, e-mail nem
nomes do outro sistema).

Os arquivos de `infra/` do commit a publicar (o da branch do PR) vão para
`/tmp/nativcode-infra` no servidor, como na preparação:

```sh
$ scp -r infra <admin>@<servidor>:/tmp/nativcode-infra
```

### 1. Levantamento "antes"

**Fazer**:

```sh
# sudo bash /tmp/nativcode-infra/servidor/levantamento.sh > ~/levantamento-antes-lucromarket.txt
```

**Conferir**: `# head -n 1 ~/levantamento-antes-lucromarket.txt` mostra `# levantamento —
<data UTC>`; `# grep -c '^## ' ~/levantamento-antes-lucromarket.txt` → `9`.

**Desfazer**: nada a desfazer (só leitura).

### 2. DNS

**Fazer**: no painel do domínio, registro `A` `lucromarket` → IPv4 do VPS (o mesmo dos
outros; sem `AAAA`, como eles).

**Conferir**:

```sh
$ dig +short lucromarket.nativcode.com.br A      # o mesmo IPv4 de printcost.nativcode.com.br
$ dig +short lucromarket.nativcode.com.br AAAA   # vazio
```

**Desfazer**: apagar o registro `A` `lucromarket`.

### 3. Pasta

**Fazer**:

```sh
# install -d -o nativcode -g nativcode -m 755 /srv/nativcode/lucromarket
```

**Conferir**: `# stat -c '%U:%G %a %n' /srv/nativcode/lucromarket` →
`nativcode:nativcode 755`.

**Desfazer**: `# rmdir /srv/nativcode/lucromarket` (vazia antes da primeira publicação).

### 4. Programa de publicação com `lucromarket`

**Fazer**: reinstalar o `infra/servidor/publicar.mjs` da branch do PR, como em
"Atualizar o programa no servidor" (seção "Rollback"), conferindo o SHA-256:

```sh
$ shasum -a 256 infra/servidor/publicar.mjs           # no seu computador
$ scp infra/servidor/publicar.mjs <admin>@<servidor>:/tmp/publicar.mjs
# install -o root -g root -m 644 /tmp/publicar.mjs /usr/local/lib/nativcode/publicar.mjs && rm /tmp/publicar.mjs
# sha256sum /usr/local/lib/nativcode/publicar.mjs     # o mesmo hash
```

**Conferir**:

```sh
# sudo -u nativcode -H /opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs estado
```

O JSON mostra `"lucromarket": { "no_ar": null, … }` e as outras seis unidades com as
mesmas versões de antes.

**Desfazer**: reinstalar o `publicar.mjs` da `main` do mesmo jeito (só depois de
reverter o merge, se ele já aconteceu; senão o job `publicar-lucromarket` falha).

### 5. Certificado

O `server` 443 do arquivo do LucroMarket aponta para o certificado, então ele vem antes do
Nginx. Enquanto o arquivo do domínio não está ativo, um `server` temporário só para o
desafio responde na porta 80 (como no PrintCost).

**Fazer**:

```sh
# tee /etc/nginx/conf.d/nativcode-acme-lucromarket.conf >/dev/null <<'EOF'
server {
    listen 80;
    listen [::]:80;
    server_name lucromarket.nativcode.com.br;
    access_log off;
    location ^~ /.well-known/acme-challenge/ { root /var/www/letsencrypt; default_type text/plain; }
    location / { return 404; }
}
EOF
# nginx -t && systemctl reload nginx
# certbot certonly --webroot -w /var/www/letsencrypt --cert-name lucromarket.nativcode.com.br \
    -d lucromarket.nativcode.com.br \
    --deploy-hook 'nginx -t && systemctl reload nginx'
```

**Conferir**:

```sh
# certbot certificates                                            # o novo; os outros iguais
# certbot renew --dry-run --cert-name lucromarket.nativcode.com.br  # simulação com sucesso
```

**Desfazer**: `# certbot delete --cert-name lucromarket.nativcode.com.br`;
`# rm /etc/nginx/conf.d/nativcode-acme-lucromarket.conf && nginx -t && systemctl reload nginx`.

### 6. Pasta de registros

Subpasta própria pelo mesmo motivo do ReciboJá (passo 6 dele): fica fora do
`/var/log/nginx/*.log` do logrotate do pacote do Nginx.

**Fazer**: `# install -d -o root -g adm -m 755 /var/log/nginx/lucromarket`

**Conferir**: `# stat -c '%U:%G %a %n' /var/log/nginx/lucromarket` → `root:adm 755`.

**Desfazer**: `# rm -r /var/log/nginx/lucromarket` (depois de desfazer o passo 7).

### 7. Nginx

`infra/nginx/lucromarket.nativcode.com.br.conf` é uma cópia autocontida do arquivo do
PrintCost com o nome trocado. Ele traz:

- o `map` próprio (`$lucromarket_robo`);
- o `log_format lucromarket_visitas`, que grava só data, método, caminho sem consulta,
  status e "é robô?" (nunca IP, user agent, referer ou query string);
- `try_files $uri $uri.html $uri/ =404` (o LucroMarket exporta com barra no fim:
  `/perguntas-frequentes/` é `perguntas-frequentes/index.html`);
- a 404 do próprio app;
- o sinal de cálculo, `location = /uso/calculo`, sem `deny` nem `limit_req` (o número é
  indicativo).

Se `open_file_cache` estiver ativo no `http {}`, descomente `open_file_cache off;` nele
também.

Antes deste passo, um snapshot do VPS como apoio ao **desfazer** (contracts/publicacao.md),
pelo MCP `hostinger` ou pelo painel, só com a sua autorização para essa ação. O snapshot
substitui o anterior da conta.

**Fazer**:

```sh
# nginx -T 2>/dev/null | sha256sum                                   # hash "antes"
# nginx -T 2>/dev/null | grep '^# configuration file' > ~/nginx-arquivos-antes-lucromarket.txt
# install -o root -g root -m 644 /tmp/nativcode-infra/nginx/lucromarket.nativcode.com.br.conf /etc/nginx/sites-available/
# ln -s ../sites-available/lucromarket.nativcode.com.br.conf /etc/nginx/sites-enabled/
# rm /etc/nginx/conf.d/nativcode-acme-lucromarket.conf
# nginx -t && systemctl reload nginx
```

(Se o servidor usa só `conf.d/`, copie o arquivo para lá.) Recarregue **só** se o
`nginx -t` passar.

**Conferir** (antes da primeira publicação as páginas dão `404`; o sinal já responde):

```sh
# nginx -T 2>/dev/null | sha256sum                                   # mudou
# nginx -T 2>/dev/null | grep '^# configuration file' | diff ~/nginx-arquivos-antes-lucromarket.txt -
#   → só entra lucromarket.nativcode.com.br.conf (e sai o nativcode-acme-lucromarket.conf)
$ curl -sI 'http://lucromarket.nativcode.com.br/x?y=1' | grep -Ei '^(HTTP|location)'   # 301 → https://lucromarket.nativcode.com.br/x?y=1
$ curl -sI https://lucromarket.nativcode.com.br/ | grep -Ei '^(HTTP|strict|x-frame)'  # 404 com os cabeçalhos
$ curl -s -o /dev/null -w '%{http_code}\n' https://lucromarket.nativcode.com.br/uso/calculo            # 204
$ curl -s -o /dev/null -w '%{http_code}\n' -X POST https://lucromarket.nativcode.com.br/uso/calculo    # 405
$ curl -sI https://lucromarket.nativcode.com.br/uso/calculo | grep -Ei '^(cache-control|x-frame)'    # no-store e os cabeçalhos
$ curl -sI https://nativcode.com.br/ | grep -Ei '^HTTP'                              # como antes
$ curl -sI https://precifica.nativcode.com.br/ | grep -Ei '^HTTP'                    # como antes
$ curl -sI https://reciboja.nativcode.com.br/ | grep -Ei '^HTTP'                     # como antes
$ curl -sI https://orcapro.nativcode.com.br/ | grep -Ei '^HTTP'                      # como antes
$ curl -sI https://printcost.nativcode.com.br/ | grep -Ei '^HTTP'                    # como antes
$ curl -sI http://<domínio do outro sistema>/                                        # como antes
# tail -n 3 /var/log/nginx/lucromarket/visitas.log     # "data método caminho status robô", sem IP
```

**Desfazer**: `# rm /etc/nginx/sites-enabled/lucromarket.nativcode.com.br.conf
/etc/nginx/sites-available/lucromarket.nativcode.com.br.conf && nginx -t && systemctl
reload nginx`.

### 8. Rotação do registro de visitas

Semanal, 53 rotações (cerca de um ano), comprimido; as mesmas opções do PrintCost.

**Fazer**:

```sh
# install -o root -g root -m 644 /tmp/nativcode-infra/servidor/logrotate-lucromarket /etc/logrotate.d/nativcode-lucromarket
```

**Conferir**:

```sh
# logrotate -d /etc/logrotate.d/nativcode-lucromarket 2>&1 | grep -Ei 'error:|lucromarket'  # sem "error:"
# logrotate -d /etc/logrotate.conf 2>&1 | grep -Ei 'error:|duplicate'                  # vazio
```

Se o segundo comando mostrar `duplicate` ou `error:`, desfaça na hora (abaixo): a regra
do Nginx está sendo pulada.

**Desfazer**: `# rm /etc/logrotate.d/nativcode-lucromarket` (o registro de visitas fica sem
rotação; nada mais muda).

### 9. Script de visitas

`infra/servidor/visitas.sh` passa a aceitar `lucromarket`. Como no PrintCost, a saída tem
uma linha `# data visitas calculos` e três colunas por dia (visitas: `GET /` com `200`;
cálculos: `GET /uso/calculo` com `204`; sem robôs nas duas). Para `reciboja`, `orcapro` e
`printcost`, a saída é a mesma de antes. Troque o script onde você o guarda (por exemplo, a cópia em `/tmp` ou na
sua pasta do servidor).

**Fazer**:

```sh
$ git show origin/main:infra/servidor/visitas.sh > /tmp/visitas-antes.sh   # o atual, para comparar
$ scp infra/servidor/visitas.sh /tmp/visitas-antes.sh <admin>@<servidor>:/tmp/
```

**Conferir** (só a linha `# visitas …` pode diferir, pelo horário):

```sh
# diff <(sudo bash /tmp/visitas-antes.sh orcapro 7 | tail -n +2) <(sudo bash /tmp/visitas.sh orcapro 7 | tail -n +2)     # vazio
# diff <(sudo bash /tmp/visitas-antes.sh reciboja 7 | tail -n +2) <(sudo bash /tmp/visitas.sh reciboja 7 | tail -n +2)   # vazio
# diff <(sudo bash /tmp/visitas-antes.sh printcost 7 | tail -n +2) <(sudo bash /tmp/visitas.sh printcost 7 | tail -n +2) # vazio
# sudo bash /tmp/visitas.sh lucromarket 7     # cabeçalho, "# data visitas calculos" e as linhas do passo 7
# sudo bash /tmp/visitas.sh precifica       # uso e código 2
# rm /tmp/visitas-antes.sh
```

**Desfazer**: voltar a usar o `visitas.sh` da `main` anterior ao merge. Ele só lê os
registros, e nada no servidor depende dele.

### 10. Primeira publicação

Depois do merge, o push na `main` publica a unidade (sem versão no ar, o
`precisa-publicar` responde "nenhuma versão no ar"). As outras unidades também
republicam, porque o merge muda `infra/` e o workflow (regra de sempre). Se o job do
LucroMarket não rodou ou falhou antes do envio: Actions → principal → Run workflow,
`acao=publicar`, `unidade=lucromarket`.

**Conferir**: no resumo do job, `lucromarket` publicado com smoke test `success` (o smoke
inclui `/uso/calculo` → `204` e `POST` → `405`); e, de fora:

```sh
$ node infra/ci/smoke.mjs lucromarket
$ curl -s -o /dev/null -w '%{http_code}\n' https://lucromarket.nativcode.com.br/uso/calculo   # 204
# tail -n 1 /var/log/nginx/lucromarket/visitas.log   # "<data> GET /uso/calculo 204 1" (curl é robô), sem IP
```

**Desfazer**: `reverter lucromarket` (seção "Rollback"). Na primeira publicação não há
versão anterior: tirar o domínio do ar é desfazer o passo 7.

### 11. Rollback de verificação (SC-013, SC-014)

Precisa de duas versões guardadas: a primeira publicação e uma seguinte (um commit novo
que mude o LucroMarket, ou `acao=publicar` depois de um commit novo na `main`).

**Fazer**: Actions → principal → Run workflow, `acao=reverter`, `unidade=lucromarket`, sem
versão; depois `acao=publicar`, `unidade=lucromarket`.

**Conferir**:

- no resumo do `reverter`, "Antes" e "Depois" são diferentes e o smoke dá `success`;
- depois do `publicar`, a versão mais nova volta ao ar;
- as outras unidades estão nas mesmas versões de antes.

```sh
# sudo -u nativcode -H /opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs estado
# sudo bash /tmp/visitas.sh lucromarket 7                                                       # visitas e cálculos por dia
# zcat -f /var/log/nginx/lucromarket/visitas.log* | grep -cE '([0-9]{1,3}\.){3}[0-9]{1,3}'     # 0 (sem IP)
# zcat -f /var/log/nginx/lucromarket/visitas.log* | grep -c '?'                                # 0 (sem valores nem consulta)
```

**Desfazer**: `acao=publicar`, `unidade=lucromarket` (volta para a versão do commit da
`main`).

### 12. Levantamento "depois"

Como em "Depois da preparação", comparado com `~/levantamento-antes-lucromarket.txt`. Só
podem mudar: a data; no Nginx, o hash do `nginx -T` e o `server_name`
`lucromarket.nativcode.com.br`; em Certificados, o novo; disco e memória. Qualquer outra
diferença: pare e use o **desfazer** do passo que a causou.

## Métrica de visitas

O ReciboJá, o OrçaPro, o PrintCost e o LucroMarket gravam cada um o próprio registro, sem
IP, e um só script conta as visitas das quatro unidades:
`infra/servidor/visitas.sh <reciboja|orcapro|printcost|lucromarket> [dias]`. Ele conta, por dia (a data do registro), os carregamentos da página inicial (`GET /` com
status `200`) que não vêm de robôs. Não conta pessoas nem documentos gerados. Robôs que se
passam por navegador entram na conta. O smoke test se identifica
(`User-Agent: nativcode-smoke/1`) e não conta.

```sh
$ scp infra/servidor/visitas.sh <admin>@<servidor>:/tmp/
# sudo bash /tmp/visitas.sh reciboja        # todo o histórico disponível (até ~1 ano)
# sudo bash /tmp/visitas.sh orcapro 30      # os últimos 30 dias, contando hoje
# visitas OrçaPro (GET / 200, sem robôs) — gerado em 2026-12-20T10:00Z
2026-12-18 12
2026-12-19 20
```

No PrintCost e no LucroMarket há uma terceira coluna, a dos cálculos: `GET /uso/calculo` com status `204`
(o sinal que o app manda uma vez por sessão, no primeiro resultado), também sem robôs.
Conta sessões com pelo menos um resultado, não cálculos individuais nem pessoas; o sinal
não leva nenhum valor da peça nem da venda.

```sh
# sudo bash /tmp/visitas.sh printcost 7
# visitas PrintCost (GET / 200 e GET /uso/calculo 204, sem robôs) — gerado em 2027-01-10T10:00Z
# data visitas calculos
2027-01-08 40 12
2027-01-09 55 21
```

A unidade vem de uma lista fechada. Qualquer outro valor, ou um número de dias que não
seja inteiro positivo, mostra o uso e termina com código 2. O script só lê
`/var/log/nginx/<unidade>/visitas.log*`, inclusive os `.gz`. Para confirmar que o registro
não guarda IP (SC-017):

```sh
# zcat -f /var/log/nginx/<unidade>/visitas.log* | grep -cE '([0-9]{1,3}\.){3}[0-9]{1,3}'   # 0
```

## Rollback

Voltar uma unidade à versão anterior é trocar o link `current` para uma versão já
guardada no servidor (as 5 mais recentes): não baixa nem empacota nada. No `site-api`, o
serviço reinicia e precisa responder `200` na saúde em até 10 s; sem isso, o link volta
ao que estava e o pedido termina com código 9.

### Automático (smoke test com falha)

Em cada job de publicação, se o smoke test falhar depois de `ativar`, o job pede
`reverter <unidade> <versão que estava no ar>` e termina com erro. O resumo do workflow
mostra "Revertido para `<commit>`". Se não havia versão no ar antes (primeira
publicação), não há para onde voltar: o job falha e a versão nova fica no ar.

Só para testar (quickstart §2): a variável `SMOKE_FALHAR` do ambiente `production`, com o
nome de uma unidade, faz o smoke dela procurar um texto que não existe. Apague a variável
logo depois do teste.

### Pelo GitHub (manual)

Actions → principal → Run workflow, na `main`:

- `acao`: `reverter`;
- `unidade`: `site`, `site-api`, `precifica`, `reciboja`, `orcapro`, `printcost` ou
  `lucromarket` (um app por vez; `todas` é recusado);
- `versao`: vazio para a anterior, ou o commit de 40 caracteres de uma versão guardada
  (veja `guardadas` no `estado`).

O job `reverter` não verifica nem empacota: mostra o `estado` antes, reverte, mostra o
`estado` depois e roda o smoke test da unidade.

### No servidor (manual)

Com o acesso de administrador, como a conta `nativcode`:

```sh
# sudo -u nativcode -H /opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs estado precifica
# sudo -u nativcode -H /opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs reverter precifica
# sudo -u nativcode -H /opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs reverter precifica <commit>
```

Códigos: `10` sem versão anterior; `8` versão não guardada; `9` o `site-api` não
respondeu à saúde (link restaurado); `11` outra publicação em andamento por mais de 120 s.

### Correção definitiva

O rollback só ganha tempo. A correção vem por um novo commit na `main` (PR com a
verificação passando), que publica de novo pela regra de sempre. Enquanto ela não chega,
o próximo merge que mudar a unidade republica a versão nova: reverta o commit com
problema na `main` (`git revert`) se a correção demorar.

### Atualizar o programa no servidor

O `publicar.mjs` do servidor é instalado à mão pelo `root` (a CI não consegue alterá-lo).
Quando `infra/servidor/publicar.mjs` mudar (por exemplo, para ganhar `reverter`), copie o
arquivo do commit da `main` e reinstale:

```sh
$ scp infra/servidor/publicar.mjs <admin>@<servidor>:/tmp/publicar.mjs
# install -o root -g root -m 644 /tmp/publicar.mjs /usr/local/lib/nativcode/publicar.mjs && rm /tmp/publicar.mjs
# sha256sum /usr/local/lib/nativcode/publicar.mjs     # igual ao do arquivo no repositório
# sudo -u nativcode -H /opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs estado
```

**Desfazer**: reinstalar o arquivo do commit anterior do mesmo jeito.

## Segurança

### A chave da CI

A chave `nativcode-ci` (segredo `DEPLOY_SSH_KEY` do ambiente `production`) entra só na
conta `nativcode` e está presa, no `authorized_keys` (do `root`, a conta não o altera),
a `restrict,command="… publicar.mjs"`.

| Pode                                                                    | Não pode                                                                                   |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `estado`, `receber`, `ativar` e `reverter` das 4 unidades               | Abrir um shell ou rodar outro comando (`ls`, `bash` …): "pedido recusado" (2)              |
| Gravar em `/srv/nativcode/<unidade>` e reiniciar o `nativcode-site-api` | Usar unidade, commit ou caractere fora do contrato: recusado (2)                           |
|                                                                         | Encaminhar portas, agente ou X11 (`restrict`)                                              |
|                                                                         | Usar `sudo`, ler `/etc/nativcode/` ou mexer no outro sistema, no Nginx ou nos certificados |

**Testar** (spec 005, quickstart §1, item 5), no seu computador, com a chave:

```sh
$ ssh -i ./nativcode-ci nativcode@<servidor> estado            # JSON das versões
$ ssh -i ./nativcode-ci nativcode@<servidor> ls                # "pedido recusado (código 2)"
$ ssh -i ./nativcode-ci nativcode@<servidor> estado outra      # "pedido recusado (código 2)"
$ ssh -i ./nativcode-ci nativcode@<servidor>                   # "pedido recusado"; nenhum shell
$ ssh -i ./nativcode-ci -N -L 10022:localhost:22 nativcode@<servidor>
$ ssh -p 10022 localhost                                       # em outro terminal: recusado
```

Se a cópia local da chave já foi apagada (recomendado), use uma chave de teste
temporária instalada do mesmo jeito e apague-a depois, ou confira pelo GitHub: um pedido
fora do contrato aparece como código 2 no log do job.

**Revogar** (chave vazada ou suspeita), no servidor e no GitHub, nesta ordem:

```sh
# rm /home/nativcode/.ssh/authorized_keys          # a chave para de funcionar na hora
```

Depois, apague o segredo `DEPLOY_SSH_KEY` em Settings → Environments → `production`. Até
instalar uma chave nova, as publicações falham no passo "Versão no ar" (nada muda no
servidor).

**Trocar** a chave (revogação seguida de chave nova):

1. No seu computador: `$ ssh-keygen -t ed25519 -C nativcode-ci -N "" -f ./nativcode-ci`.
2. No servidor, grave a linha nova no `authorized_keys`, como em "Programa de publicação
   e chave da CI" (a linha antiga sai junto, porque o arquivo é reescrito).
3. No GitHub, troque o valor do segredo `DEPLOY_SSH_KEY` pelo conteúdo de `./nativcode-ci`.
4. Confira com Run workflow `acao=publicar` numa unidade (o job deve chegar ao "Versão no
   ar") e apague as cópias locais: `$ rm ./nativcode-ci ./nativcode-ci.pub`.

### Segredos fora do repositório e dos logs

- Endereço do servidor, chave e `known_hosts`: só nos segredos do ambiente `production`,
  usados apenas pelos jobs de publicação e pelo `reverter` (só na `main`). Os jobs da
  verificação (`checagens`, `escolher-e2e`, `e2e` e `verificar`), que também rodam nos
  PRs, não recebem segredos (conferido por
  `infra/ci/workflow.test.mjs`, que também proíbe `set -x` e `pull_request_target`).
- Destino do contato e senha SMTP: só em `/etc/nativcode/site-api.env` no servidor.
- O `verificar` falha se algum arquivo versionado tiver uma chave privada
  (`-----BEGIN … PRIVATE KEY-----`), e o `empacotar.mjs` recusa pacotes com `.env`.

### CSP e cabeçalhos

- A CSP de cada página vai numa `<meta>` gerada no build por
  `@nativcode/shared-csp-estatica` (`packages/shared/csp-estatica`), com os hashes dos
  scripts daquela página: scripts só por hash, sem `'unsafe-inline'`. Os itens que a
  `<meta>` não aceita (`frame-ancestors`) e os demais cabeçalhos vêm do Nginx
  (`infra/nginx/nativcode-cabecalhos.conf`).
- A cada publicação, o smoke test confere os cabeçalhos, o `Cache-Control`, a `<meta>` de
  CSP e os redirecionamentos `http://` e `www` (contracts/cabecalhos.md).
- Versões publicadas antes da CSP por página (até o commit `ad7f131`) não têm a `<meta>`:
  voltar a uma delas pelo `reverter` funciona, mas o smoke test do job falha. Prefira
  reverter para versões com a `<meta>`.
