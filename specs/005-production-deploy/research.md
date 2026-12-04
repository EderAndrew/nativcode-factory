# Research: Publicação em produção e deploy contínuo

Decisões técnicas da spec 005. Formato: decisão, motivo, alternativas. Fatos medidos no
repositório em 2026-12-04 estão marcados com **(medido)**. Fatos do servidor que ainda não
foram vistos ficam para o levantamento da preparação (quickstart §1) e estão marcados com
**(conferir no servidor)**.

## 1. Onde compilar e como os arquivos chegam ao servidor

- **Decisão**: a integração contínua (GitHub Actions, `ubuntu-24.04`) compila e testa;
  cada unidade publicável vira um `tar.gz` com o SHA-256 calculado no runner. A publicação
  envia o arquivo pela entrada padrão de **um único comando SSH** (`publicar receber …`),
  e o servidor confere o SHA-256 antes de extrair.
- **Motivo**: o servidor não compila nem instala nada (FR-007, NFR-004). Com um só canal
  (SSH com comando forçado, §4), a credencial de publicação não precisa de `rsync`, `scp`
  nem shell. Os pacotes são pequenos **(medido)**: `out/` do site 1,1 MB em 54 arquivos,
  do Precifica 0,75 MB em 24, serviço de envio ~11 MB com dependências.
- **Alternativas**: (a) `rsync` com `rrsync`: mais uma peça no servidor e um segundo
  comando permitido para a chave; (b) compilar no servidor com `git pull`: descartado
  pelo responsável (disputa CPU e memória com o outro sistema); (c) GitHub Releases
  baixados pelo servidor: daria ao servidor credencial do GitHub e acesso de saída.

## 2. Quais apps publicar

- **Decisão**: unidades publicáveis `site` (`apps/site/web`), `site-api` (`apps/site/api`)
  e `precifica` (`apps/precifica/web`). A verificação (`verificar`) roda **sempre
  completa**: lint, typecheck, testes, build e E2E dos dois apps web, e empacota as três
  unidades. A decisão de publicar é tomada **em cada job de publicação**, comparando o
  commit da `main` com o **commit que está no ar** naquela unidade (`publicar estado`),
  por `infra/ci/precisa-publicar.mjs <unidade> <commit-no-ar> <commit>`:
  1. sem commit no ar (primeira publicação) ou commit no ar ausente do histórico → publica;
  2. `git diff --name-only <no-ar>..<commit>` com algum arquivo em: pasta da unidade; pasta
     de cada dependência `workspace:` do `package.json` da unidade (de produção ou de
     desenvolvimento, porque configs e `csp-estatica` mudam o build); `package.json`,
     `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.nvmrc` e `turbo.json` da raiz; `infra/**`;
     `.github/workflows/**` → publica;
  3. dependência `workspace:` **entre aplicações** do mesmo produto (o `site-web` declara o
     `site-api` só para os E2E, README "Fronteiras") **não** conta: mudar só o serviço não
     republica o site;
  4. `workflow_dispatch` com `acao=publicar` → publica a unidade pedida (ou todas), mesmo
     sem mudança.
- **Motivo**: FR-004 e a Constitution ("CI identifica os produtos afetados"). Comparar
  com o que está no ar, e não com o push anterior, não perde mudanças de um push cuja
  verificação falhou ou cuja publicação foi cancelada na fila (análise U1, F2), e dispensa
  o caso especial de PR (PRs nunca publicam). Rodar a verificação completa custa alguns
  minutos a mais de CI e cabe nos 20 min (NFR-001). **(medido)**: `turbo ls --affected`
  seguiria o `devDependency` do `site-web` no `site-api` e republicaria o site quando só o
  serviço muda (análise F1), por isso não é usado para decidir a publicação.
- **Alternativas**: `turbo ls --affected` com base no push anterior (perde mudanças,
  segue dependências de teste); `dorny/paths-filter` (ação de terceiro); publicar sempre
  tudo (contra FR-004 e a independência da Constitution).

## 3. Versões no servidor e troca atômica

- **Decisão**: layout em `/srv/nativcode/<unidade>/`:
  `releases/<commit>/` (arquivos), `current` → `releases/<commit>` (link simbólico),
  `historico.log` (uma linha por evento). A troca cria `current.novo` apontando para a
  versão e faz `rename(current.novo, current)`, atômico no POSIX. O Nginx usa
  `root /srv/nativcode/site/current;` e o pm2 roda o serviço a partir de
  `/srv/nativcode/site-api/current/`.
- **Motivo**: FR-008 e NFR-002: nenhuma versão incompleta é servida (a pasta só vira
  `releases/<commit>` depois de extraída e conferida) e a troca é uma operação só.
  O Nginx resolve o link a cada requisição (sem `open_file_cache`, padrão; **conferir no
  servidor** se o `nginx.conf` global o ativa — se sim, as configurações dos apps
  desligam com `open_file_cache off;`).
- **Alternativas**: copiar por cima da pasta no ar (estado intermediário visível);
  recarregar o Nginx com um `root` novo a cada versão (a publicação precisaria de
  privilégio no Nginx, contra FR-019 e FR-022).

## 4. Conta restrita e interface de publicação

- **Decisão**: conta Linux `nativcode` (sem senha, sem `sudo`, fora de grupos
  administrativos), dona de `/srv/nativcode`. A chave da CI entra em
  `~nativcode/.ssh/authorized_keys` com
  `restrict,command="/opt/nativcode/node/bin/node /usr/local/lib/nativcode/publicar.mjs"`.
  O programa `publicar.mjs` (Node, sem dependências, dono `root`, não gravável pela
  conta) lê `SSH_ORIGINAL_COMMAND`, aceita só `receber`, `ativar`, `reverter` e
  `estado` com argumentos validados por expressão regular, e recusa todo o resto
  (contrato em [contracts/publicar.md](contracts/publicar.md)).
- **Motivo**: FR-022: a chave não abre shell, não encaminha portas (`restrict`), só
  escreve em `/srv/nativcode` e só reinicia o processo do próprio pm2 da conta (§5). Como
  o programa é do `root`, a chave não consegue alterá-lo para ganhar mais poder. Node
  (em vez de bash) porque o servidor já terá o Node 24 do serviço, e os testes rodam
  iguais no macOS e no Linux (`rename` atômico, `crypto` para SHA-256).
- **Alternativas**: usuário com `sudo` limitado (mais superfície; erro de configuração
  vira root); usar a conta do outro sistema (contra FR-026); bash (`mv -T` só existe no
  GNU, testes locais no macOS quebrariam).

## 5. Runtime e pm2 isolados do outro sistema

- **Decisão**: Node **24 LTS** do tarball oficial (`linux-x64`), conferido pelo
  `SHASUMS256.txt` assinado, em `/opt/nativcode/node-v24.x.y/` com link
  `/opt/nativcode/node`. **pm2 7.1.3** instalado com esse Node em
  `/opt/nativcode/pm2/`, rodando como `nativcode` com `PM2_HOME=/home/nativcode/.pm2`
  (daemon próprio). Partida automática com `pm2 startup systemd -u nativcode`
  (unidade `pm2-nativcode`) e `pm2 save`.
- **Motivo**: FR-026 e premissa 3 da spec: o Node e o pm2 do outro sistema não mudam de
  versão nem de configuração; o pm2 da conta `nativcode` só enxerga o daemon da
  conta `nativcode`, então a publicação não tem como reiniciar o outro sistema. pm2
  **7.1.3** (publicada em 2026-12-02): a 7.1.4 saiu em 2026-12-04, dentro das 24 h do ADR
  0003 **(medido, registro npm)**. Licença AGPL-3.0: usada só como ferramenta no
  servidor, sem redistribuição nem modificação.
- **Alternativas**: `nvm` na conta (instala por script baixado, sem conferência de
  assinatura); Node do sistema (pode ser a versão do outro sistema, **conferir no
  servidor**); reutilizar o pm2 do outro sistema (um `pm2 restart all` acidental
  pegaria os dois); systemd puro sem pm2 (o responsável pediu pm2).

## 6. Pacote autocontido do serviço de envio

- **Decisão**: na CI, `pnpm --filter @nativcode/site-api deploy --prod --legacy
<pasta>`, depois empacotar. `apps/site/api/package.json` ganha `"files": ["src",
"scripts", "!**/*.test.ts"]`, e a CI **recusa** o pacote se encontrar `.env`,
  `.turbo` ou link para fora dele, e `*.test.ts` fora de `node_modules`.
  **(medido, T006)**: o resultado tem só `README.md`, `package.json`, `scripts/`, `src/` e
  `node_modules/` (1107 entradas, 1,6 MB compactado). Dois achados: o zod publica 196
  `*.test.ts` dentro de `node_modules` (por isso a recusa vale só fora dele); e o
  `pnpm deploy --legacy` cria `node_modules/.pnpm/node_modules/@nativcode/site-api`, link
  para a pasta do monorepo (quebrado no servidor e com o caminho da máquina), que o
  `empacotar.mjs` deixa fora do pacote — é a única exceção; o serviço não o usa.
- **Motivo**: FR-009. **(medido)**: sem `--legacy`, o pnpm 11.25.0 recusa
  (`ERR_PNPM_DEPLOY_NONINJECTED_WORKSPACE`); com ele, o resultado tem só `nodemailer` e
  `zod` (11 MB). **Achado de segurança (medido)**: sem `files`, o `pnpm deploy` copiou o
  `.env` local (ignorado pelo git) para o pacote. Na CI não há `.env`, mas a lista
  explícita e a recusa evitam que um segredo vá parar numa versão.
- **Alternativas**: `inject-workspace-packages=true` no workspace (muda a instalação de
  todo o monorepo); copiar `src/` e rodar `npm install --omit=dev` no servidor (instala
  no servidor, contra FR-007); bundler (o serviço não tem build, ADR 0007).

## 7. Reinício do serviço e verificação de saúde

- **Decisão**: `ativar site-api <commit>` troca o link e roda
  `pm2 startOrRestart ~/ecosystem.config.cjs --only nativcode-site-api` e `pm2 save` (modo fork; o `startOrRestart` inicia o processo na
  primeira publicação, quando `restart` falharia por não haver processo — achado da
  US1); espera até 10 s por `200` em
  `http://127.0.0.1:4310/api/contato/saude`. Se não vier, volta o link à versão anterior,
  reinicia de novo e termina com erro (US3, cenário 3). O `ecosystem.config.cjs` usa
  `cwd` `/srv/nativcode/site-api/current` e roda o Node da conta como programa
  (`interpreter: "none"`, `script` `/opt/nativcode/node/bin/node`, `args`
  `--env-file=/etc/nativcode/site-api.env src/servidor.ts`). Com `interpreter: node` o pm2
  carrega o arquivo por dentro do processo dele, `import.meta.main` fica falso e o serviço
  nunca escuta (achado da primeira publicação, T017).
- **Motivo**: NFR-003 (≤ 10 s). O reinício em fork leva ~1 s; o Node lê o link na nova
  partida. O arquivo de ambiente fica fora das versões (FR-010) e é recarregado a cada
  reinício.
- **Alternativas**: modo cluster com `pm2 reload` (zero downtime, mas dois processos do
  serviço duplicariam os limites em memória por IP, ADR 0007); `--update-env` (não
  serve: as variáveis vêm do arquivo, não do ambiente da sessão SSH).

## 8. CSP de produção (achado do ADR 0006)

- **Decisão**: depois do `next build`, uma ferramenta sem dependências
  (`@nativcode/shared-csp-estatica`, `packages/shared/csp-estatica`, binário
  `csp-estatica`) percorre `out/**/*.html`, calcula o SHA-256 de cada `<script>` inline
  executável (sem `src`, tipo ausente, `text/javascript` ou `module`; JSON-LD fica de
  fora) e insere logo depois de `<meta charSet="utf-8"/>` um
  `<meta http-equiv="Content-Security-Policy">` **com os hashes daquela página**. A
  política por app fica no `package.json` do app (contrato em
  [contracts/cabecalhos.md](contracts/cabecalhos.md)). Os itens que a `<meta>` não aceita
  (`frame-ancestors`) vão num cabeçalho do Nginx que **não** restringe scripts nem tem
  `default-src`, para não anular os hashes (políticas múltiplas se somam por
  interseção).
- **Motivo**: FR-021 e o achado do ADR 0006: o build gera scripts inline cujo conteúdo
  muda por página e por build. **(medido)**: site com 4 scripts inline executáveis por
  página (9 hashes distintos em 8 páginas); Precifica com 3 por página (4 distintos em 3
  páginas); nenhum atributo `on*=`; só um link externo (o canônico
  `https://nativcode.com.br`). Com a política dentro do HTML, cada versão carrega os
  próprios hashes, a publicação não mexe no Nginx (FR-019) e o rollback volta a política
  junto com a página. Os E2E rodam sobre o mesmo `out/` com a CSP ativa, então uma
  violação quebra a verificação antes de publicar (SC-006).
- **Estilos**: `style-src 'self' 'unsafe-inline'`. **(medido)**: o site tem 2 atributos
  `style=` e o Precifica 8, além de 2 `<style>` nas páginas de erro do Next; o polyfill
  do Popover (ADR 0006) injeta estilos em tempo de execução. Hashes não cobrem atributos
  sem `'unsafe-hashes'`, com suporte desigual nos navegadores. Risco aceito: injeção de
  CSS sem script, sem conteúdo de terceiros nas páginas. Scripts continuam só por hash.
- **Alternativas**: (a) cabeçalho por página com hashes gerados num `map` do Nginx:
  exigiria recarregar o Nginx a cada publicação (contra FR-019); (b) nonce: precisa de
  servidor renderizando cada resposta (fim da exportação estática); (c) tirar os scripts
  inline do Next: depende de detalhes internos do framework, quebra a cada versão;
  (d) `'unsafe-inline'` em scripts: proibido pela spec. Se uma versão futura do Next
  impedir os hashes, parar e voltar ao responsável (spec, risco 2).

## 9. Nginx: cabeçalhos, cache, 404 e redirecionamentos

- **Decisão**: um arquivo por domínio em `infra/nginx/` e um trecho
  `nativcode-cabecalhos.conf` incluído **em cada `location`** (o `add_header` de um
  `location` substitui os do `server`, armadilha conhecida do Nginx). Cache:
  `/_next/static/` com `Cache-Control: public, max-age=31536000, immutable`; HTML e demais
  com `Cache-Control: no-cache` (revalida; troca de versão aparece na hora, FR-020).
  404: site com `trailingSlash` → `try_files $uri $uri/ =404` e `error_page 404
/404.html`; Precifica → `try_files $uri $uri.html $uri/ =404`. `http://` e
  `www.nativcode.com.br` → `301` para `https://nativcode.com.br$request_uri`. Proxy do
  contato copiado do README do `site-api` (ADR 0007). `server_tokens off` só nos
  `server` dos apps.
- **Motivo**: FR-016, FR-018, FR-020, FR-021, US1-5.
- **Alternativas**: cabeçalhos no `http {}` global (afetaria o outro sistema).

## 10. HTTPS

- **Decisão**: Let's Encrypt com `certbot certonly --webroot -w /var/www/letsencrypt`
  para `nativcode.com.br`, `www.nativcode.com.br` e `precifica.nativcode.com.br` (dois
  certificados). Renovação pelo timer do certbot, com `deploy-hook` que roda
  `nginx -t && systemctl reload nginx`. HSTS `max-age=31536000` **sem**
  `includeSubDomains` nem `preload` na primeira publicação.
- **Motivo**: FR-017 e FR-026: `certonly --webroot` não edita arquivos do Nginx (o modo
  `--nginx` reescreve configurações, inclusive as do outro sistema). HSTS sem
  subdomínios para não obrigar HTTPS em subdomínios que o responsável ainda não usa;
  ampliar depois é uma linha.
- **Alternativas**: certificado da Hostinger (renovação manual); `certbot --nginx`.
  **Conferir no servidor** se o certbot já existe e como o outro sistema renova.

## 11. Workflow do GitHub Actions

- **Decisão**: um arquivo, `.github/workflows/principal.yml`, com gatilhos `push` em
  `main`, `pull_request` para `main` e `workflow_dispatch` (entradas `acao`:
  `publicar`|`reverter`, `unidade`: `site`|`site-api`|`precifica`|`todas`, `versao`:
  commit opcional para reverter). Jobs: `verificar` (`pnpm audit --prod --audit-level
high`, lint, typecheck, testes, build e E2E de tudo; empacotamento; artefatos) →
  `publicar-precifica`, `publicar-site-api`, `publicar-site` (só em `push`/dispatch na
  `main`, no ambiente `production`; cada um decide se publica, §2). Detalhes em
  [contracts/workflow.md](contracts/workflow.md).
- **Vulnerabilidades**: `pnpm audit --prod --audit-level high` falha a verificação, e
  portanto a publicação (Constitution: "NÃO publicar com vulnerabilidades críticas ou
  altas exploráveis não tratadas"). Uma exceção exige registro (ADR ou nota na spec) e
  `pnpm.auditConfig.ignoreGhsas` com o identificador, nunca desligar a verificação.
- **Serialização**: um grupo de concorrência **por unidade**
  (`concurrency: { group: producao-<unidade>, cancel-in-progress: false }`). Na mesma
  unidade, nunca dois ao mesmo tempo, e um job pendente mais novo substitui o mais antigo
  sem perder nada, porque o mais novo compara com o que está no ar e inclui as mudanças
  do antigo (US2-5). Unidades diferentes podem publicar juntas; o servidor serializa as
  operações pela trava, esperando em vez de falhar (contracts/publicar.md).
- **Segurança**: `permissions: contents: read` no topo; ações fixadas por **SHA do
  commit** (versões atuais: `actions/checkout` v7.0.1, `actions/setup-node` v7.2.0,
  `pnpm/action-setup` v6.1.1, `actions/upload-artifact` v7.0.2,
  `actions/download-artifact` v8.0.2 — SHAs resolvidos na implementação, com a regra das
  24 h); SSH pelo cliente do próprio runner, sem ação de terceiros; ambiente
  `production` com regra "só a branch `main`"; segredos nunca impressos (`set +x`,
  arquivo de chave `600` apagado no fim).
- **Ordem do site**: `site-api` antes de `site` quando os dois mudam (o formulário novo
  depende do serviço novo; o serviço novo aceita o formulário antigo, mesmo contrato).
- **Alternativas**: workflows separados para verificar e publicar (`workflow_run`
  complica a passagem de artefatos e o histórico); runner próprio no VPS (rodaria
  código da CI no servidor compartilhado).

## 12. Smoke test

- **Decisão**: `infra/ci/smoke.mjs <unidade>` (Node 24, `fetch`, sem dependências),
  rodado no runner contra os endereços públicos, até 3 tentativas com 5 s de intervalo.
  Confere: status, `Content-Type`, um texto esperado de cada página, presença da `<meta>`
  de CSP, os cabeçalhos do contrato, `404` em endereço inexistente, redirecionamentos e
  `GET /api/contato/saude` = `200` e a validade do certificado (≥ 14 dias, por
  `node:tls`; edge case da spec). Não envia mensagem (spec FR-013). Falhou →
  `publicar reverter <unidade>` e o job termina com erro.
- **Motivo**: FR-013/014; de fora do servidor confere DNS, certificado e proxy juntos
  (premissa da spec).
- **Alternativas**: Playwright contra produção (pesado; os E2E já rodam antes);
  verificação só no servidor (não pega DNS nem certificado).

## 13. Rollback

- **Decisão**: três caminhos, mesma operação (`publicar reverter <unidade>
[<commit>]`): automático pelo smoke test; manual pelo `workflow_dispatch`
  (`acao=reverter`); manual no servidor, como `nativcode`, em emergência sem GitHub.
  Sem `<commit>`, volta à versão anterior registrada no `historico.log`.
- **Motivo**: FR-014/015, NFR-002, Constitution ("Deploys DEVEM permitir rollback").
- **Alternativas**: reverter com novo commit na `main` (exige verificação completa,
  minutos em vez de segundos; continua valendo para corrigir de vez).

## 14. Liberação do site (substitui a confirmação manual do `verify:release`)

- **Decisão**: variável `SITE_ENVIO_CONFIRMADO=true` no ambiente `production` do GitHub,
  criada pelo responsável depois de `verificar` e `enviar-teste` no servidor
  (quickstart §1.8). Só o job `publicar-site` depende dela: roda
  `verify:release -- --envio-confirmado` quando a variável existe; sem ela, termina com
  erro e uma mensagem que explica a liberação. O `site-api` e o Precifica não dependem
  dela: o serviço precisa estar no servidor para `verificar` e `enviar-teste` rodarem, e
  sem o site publicado ninguém chega ao formulário.
- **Motivo**: FR-025. Variáveis de ambiente do GitHub ficam no histórico de auditoria da
  organização/repositório e só quem administra o repositório as cria.
- **Alternativas**: arquivo no repositório (qualquer PR poderia liberar); aprovação manual
  a cada publicação no ambiente (contra o pedido de publicação automática).

## 15. Retenção e registro

- **Decisão**: depois de uma ativação bem-sucedida, apagar versões além das **5** mais
  recentes por data de ativação, nunca `current` nem a anterior. `historico.log`:
  `AAAA-MM-DDTHH:MM:SSZ <evento> <unidade> <commit> anterior=<commit|-> <ok|falha>`.
  `publicar estado` devolve JSON com a versão no ar e as guardadas; o job da CI escreve o
  mesmo no resumo do workflow (FR-012).
- **Motivo**: FR-011/012; 5 × ~12 MB no pior caso (serviço) ≈ 60 MB.

## 16. Levantamento antes e depois (servidor compartilhado)

- **Decisão**: `infra/servidor/levantamento.sh` (só leitura, rodado como root na
  preparação): versões de SO, Node, Nginx, certbot; `ss -ltnp`; `pm2 jlist` de cada
  usuário com pm2 (nomes, estado, reinícios — sem variáveis de ambiente);
  `nginx -T | sha256sum` e lista de `server_name`; `certbot certificates`; `df -h`;
  `free -m`; `systemctl --failed`. Saída num arquivo com data, comparado com `diff`.
- **Motivo**: SC-005, FR-024, FR-026. Sem imprimir segredos (`pm2 jlist` filtrado com
  Node para só nome/estado/reinícios/memória).

## 17. Testes

- **Decisão**: `node:test` para `infra/servidor/publicar.test.mjs` (raiz temporária via
  `NATIVCODE_RAIZ`, `pm2` falso em `NATIVCODE_PM2` e verificação de saúde em porta
  local), `infra/ci/precisa-publicar.test.mjs` e `infra/ci/smoke.test.mjs` (servidor HTTP local);
  Vitest no `@nativcode/shared-csp-estatica`; nos E2E dos dois apps, um teste que
  registra `securitypolicyviolation` e falha se houver alguma, navegando pelas páginas e
  ações principais. A raiz passa a rodar `node --test infra/**/*.test.mjs` no
  `pnpm test`, como o verificador de fronteiras. `shellcheck` (já presente nos runners
  Ubuntu) no `levantamento.sh`.
- **Motivo**: Constitution VII; o comportamento de publicação e rollback é testável sem
  servidor real.

## 18. Ameaças (resumo)

| Ameaça                                         | Controle                                                                                                    |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Chave de publicação vazada                     | Comando forçado + `restrict`; só `/srv/nativcode`; revogação = apagar uma linha do `authorized_keys`        |
| Commit malicioso na `main` publica código      | Proteção da branch `main` (PR obrigatório), ambiente `production` só para `main`                            |
| Ação de terceiro comprometida na CI            | Ações oficiais, fixadas por SHA; `permissions: contents: read`; segredos só nos jobs de publicação          |
| Servidor falso (DNS/MITM) recebe os arquivos   | `known_hosts` fixo no segredo; `StrictHostKeyChecking=yes`                                                  |
| Arquivo adulterado ou incompleto               | SHA-256 conferido antes de extrair; extração em pasta nova; `tar` sem donos nem caminhos absolutos          |
| Segredo do contato numa versão                 | `files` no `package.json`; CI recusa `.env`; arquivo de ambiente fora de `/srv/nativcode/*/releases`        |
| Publicação derruba o outro sistema             | pm2 e Node próprios; Nginx nunca recarregado pela publicação; preparação com `nginx -t` antes de recarregar |
| XSS em página publicada                        | CSP só com hashes do build; nenhum `unsafe-inline` em scripts                                               |
| Enquadramento (clickjacking) e farejo de tipos | `frame-ancestors 'none'` + `X-Frame-Options: DENY`; `X-Content-Type-Options: nosniff`                       |
