---
name: "nova-unidade-estatica"
description: "Acrescenta um app web estático (Next.js com exportação estática) como nova unidade de publicação: scripts de infra/ci e infra/servidor com testes, Nginx e logrotate com registro de visitas sem IP, visitas.sh, workflow principal.yml, seção do infra/README.md e roteiro do servidor para o responsável. Use quando a fase de publicação de um produto novo for implementada (ex.: Phase 'Publicação' do tasks.md) ou quando pedirem para 'colocar o app X no ar' no mesmo VPS."
argument-hint: "<unidade> (ex.: agendaja), nome de exibição e texto da página inicial"
---

# Nova unidade estática de publicação

Roteiro para levar um app de `apps/<produto>/web` (Next.js com `output: "export"`) ao
mesmo VPS das outras unidades, seguindo o padrão das unidades `reciboja` (spec 006) e
`orcapro` (spec 007). Nenhuma abstração nova: cada unidade entra nas listas que já
existem (FR-071 da spec 007).

## Antes de começar

Confira, e pare se faltar algo (Constitution: nada sem spec aprovada):

1. A spec do produto tem `contracts/publicacao.md` com: nome da unidade, domínio
   (`https://<unidade>.nativcode.com.br`, sem `www`), arquivos obrigatórios do `out/`,
   textos do smoke test e os passos do servidor. Se não tiver, a mudança é de escopo:
   proponha atualizar a spec, não improvise.
2. O ADR do produto cobre a publicação (ou emenda o ADR 0008, como o 0009 e o 0010).
3. O build do app gera `out/` com `index.html`, `404.html` e as páginas legais
   (`privacidade/index.html`, `termos/index.html` com `trailingSlash`; `privacidade.html`
   sem ele). Rode o build e confira os arquivos e os textos que o smoke vai procurar.
4. Leia `infra/README.md` (seções "ReciboJá", "OrçaPro", "Métrica de visitas",
   "Rollback") e os testes de `infra/` antes de editar.

Valores usados abaixo: `<unidade>` (minúsculas, sem hífen, ex.: `orcapro`), `<Nome>`
(exibição, ex.: `OrçaPro`), `<pacote>` (`@nativcode/<unidade>-web`), `<texto>` (frase
única da página inicial, ex.: o `<h1>`).

## Ordem (testes primeiro)

Escreva todos os testes, rode e **veja falhar** (registre as contagens no
`validation.md`); só depois implemente.

### 1. Testes (`infra/`)

Em cada arquivo, copie os casos da última unidade estática e troque o nome:

| Arquivo                              | O que acrescentar                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `infra/ci/precisa-publicar.test.mjs` | `<unidade>` em `UNIDADES`, `todas`, `nenhuma` e em **todo** objeto de decisão; `apps/<produto>/web/package.json` na `ESTRUTURA` com as mesmas dependências `workspace:` do `package.json` real; testes "só `apps/<produto>/web` → só `<unidade>`" e "`<unidade>` sem mudança → não publica"; ajuste os testes de `packages/shared/*` conforme quem declara cada pacote |
| `infra/ci/empacotar.test.mjs`        | exige cada arquivo obrigatório (falta um → falha com "conteúdo mínimo ausente")                                                                                                                                                                                                                                                                                     |
| `infra/ci/smoke.test.mjs`            | `SMOKE_BASE_<UNIDADE>` e `SMOKE_BASE_HTTP_<UNIDADE>` no `smoke()`; rotas que passam; falhas sem `<texto>`, sem cada página legal, sem a fonte do PDF (se houver), com a 404 genérica do Nginx, com a 404 de **outro** app e com 301 errado; a unidade no teste de `User-Agent`; `SMOKE_FALHAR=<unidade>`                                                             |
| `infra/servidor/publicar.test.mjs`   | pacote sem cada arquivo obrigatório → código 6; `receber`/`ativar`/`reverter`/`estado` sem pm2 nem saúde, sem tocar as outras unidades; `<unidade>` no `estado` inicial                                                                                                                                                                                             |
| `infra/ci/workflow.test.mjs`         | `publicar-<unidade>` na lista de jobs; job igual aos estáticos (production, grupo `producao-<unidade>`, `UNIDADE`, `*passos-de-publicacao`, condição do dispatch); `options` e `case` do `reverter`; E2E, pacote e artefato no `verificar`                                                                                                                          |
| `infra/servidor/visitas.test.mjs`    | `{ unidade, nome }` em `UNIDADES` (os testes de contagem, Nginx e logrotate rodam para cada uma)                                                                                                                                                                                                                                                                    |

### 2. Scripts

- `infra/ci/precisa-publicar.mjs`: `<unidade>: "apps/<produto>/web"` e a mensagem de uso.
- `infra/ci/empacotar.mjs` e `infra/servidor/publicar.mjs`: `UNIDADES` (só no
  `publicar.mjs`) e `CONTEUDO_MINIMO` com os arquivos obrigatórios.
- `infra/ci/smoke.mjs`: bases (`base.<unidade>`, `base.http<Unidade>`), o bloco da
  unidade (páginas, 404 com `<Nome>`, fonte, certificado, redirecionamento), o
  comentário do topo e a mensagem de uso.
- `infra/servidor/visitas.sh`: nova linha no `case` (`<unidade>) nome="<Nome>" ;;`) e
  no texto de uso/comentários. A lista é fechada de propósito: nunca aceite a unidade
  sem passar pelo `case` (ela vira caminho de pasta).

### 3. Nginx e logrotate

Copie os modelos e troque só o nome (arquivo autocontido: desligar um domínio não afeta
os outros):

```sh
sed -e 's/orcapro/<unidade>/g' -e 's/OrçaPro/<Nome>/g' \
  infra/nginx/orcapro.nativcode.com.br.conf > infra/nginx/<unidade>.nativcode.com.br.conf
sed -e 's/orcapro/<unidade>/g' -e 's/OrçaPro/<Nome>/g' -e 's/spec 007/spec <NNN>/' \
  infra/servidor/logrotate-orcapro > infra/servidor/logrotate-<unidade>
```

Depois, revise à mão os comentários (spec, `try_files` com ou sem `trailingSlash`) e
confira com `diff` contra o modelo: só nomes e comentários podem mudar. Regras que não
podem se perder:

- `log_format` só com `$time_iso8601 $request_method $uri $status $<unidade>_robo`;
  nunca `$remote_addr`, `$http_referer`, `$args`, `$request_uri` ou `$http_user_agent`
  (este só dentro do `map`). O `map` inclui `nativcode-smoke`.
- Cada `server` com o próprio `access_log` (o 80 com `off`), para não herdar o
  `combined` (que grava IP); `log_not_found off;`.
- Registro em `/var/log/nginx/<unidade>/visitas.log` (subpasta). Direto em
  `/var/log/nginx/` ele cai no `*.log` do logrotate do pacote do Nginx, o logrotate
  acusa "duplicate log entry" e **pula a regra do Nginx inteira** (aconteceu no
  ReciboJá, T067 da spec 006).
- `error_page 404 /404.html`, cabeçalhos (`include snippets/nativcode-cabecalhos.conf;`)
  em cada `location`, cache igual aos outros estáticos (inclusive `ttf` se o PDF usar
  fonte).

### 4. Workflow (`.github/workflows/principal.yml`)

- `verificar`: `--filter=<pacote>` no passo E2E; `node infra/ci/empacotar.mjs <unidade>
apps/<produto>/web/out "$P/<unidade>/<unidade>.tar.gz"`; um `upload-artifact`
  `pacote-<unidade>` copiando o bloco vizinho (mesmo SHA da action).
- Job `publicar-<unidade>` copiado do último estático, com o grupo e a `UNIDADE`
  trocados.
- `options` do `workflow_dispatch` e o `case` + mensagem do job `reverter`.
- Nenhuma action nova; se precisar, fixe pelo SHA (ADR 0003) e respeite a regra das 24 h.

### 5. Documentação

- `infra/README.md`: árvore de arquivos; uma seção `## <Nome>` com os passos de
  `contracts/publicacao.md`, cada um com **Fazer**, **Conferir** e **Desfazer**, e a
  ordem obrigatória (abaixo); a unidade em "Métrica de visitas" e na lista de
  "Rollback" → "Pelo GitHub (manual)". Copie a seção "OrçaPro" e troque os nomes. Se o
  texto colado tiver um heredoc com `EOF`, não o escreva por heredoc do shell (use um
  arquivo e um script), senão o shell corta o texto.
- `CLAUDE.md` e `README.md` da raiz: lista de unidades, `visitas.sh`, estrutura.
- `specs/<feature>/validation.md`: testes vistos falhando (contagens), resultados
  verdes, `shellcheck`, `actionlint`, pacote gerado e textos do smoke no `out/`.

## Verificação (antes de marcar as tarefas)

```sh
node --test "infra/**/*.test.mjs"
node --test scripts/check-boundaries.test.mjs
shellcheck infra/servidor/levantamento.sh infra/servidor/visitas.sh
actionlint .github/workflows/principal.yml
pnpm --filter <pacote> build
node infra/ci/empacotar.mjs <unidade> apps/<produto>/web/out "$TMPDIR/<unidade>.tar.gz"
grep -c '<texto>' apps/<produto>/web/out/index.html
pnpm exec prettier --check infra/README.md README.md CLAUDE.md specs/<feature>/
```

Também: `grep -rn` pelo nome de qualquer arquivo renomeado, para não deixar referência
quebrada em READMEs.

## Servidor e GitHub (só o responsável)

O Claude **não** acessa o servidor, não faz deploy, não roda o `workflow_dispatch` e não
faz merge (CLAUDE.md, Constitution). Entregue ao responsável o roteiro da seção do
`infra/README.md`, nesta ordem:

1. Levantamento "antes" (`levantamento.sh`).
2. DNS `A <unidade>` → o mesmo IPv4 das outras unidades, sem `AAAA` (o Claude pode
   conferir com `dig +short`, que é público; não grave o IP no repositório).
3. Pasta `/srv/nativcode/<unidade>` (`nativcode:nativcode 755`).
4. **`publicar.mjs` novo instalado antes do merge**, conferindo o SHA-256; `estado`
   mostra `<unidade>: null`. Sem isso o job `publicar-<unidade>` falha (`receber`
   recusado, código 2).
5. Certificado (`server` 80 temporário para o desafio, `certbot certonly --webroot`,
   `renew --dry-run`).
6. Pasta de registros `/var/log/nginx/<unidade>` (`root:adm 755`).
7. Nginx (`nginx -t` antes do `reload`; conferir que os outros domínios respondem igual).
8. logrotate (`logrotate -d` do arquivo e do `logrotate.conf` sem `duplicate`).
9. Script de visitas atualizado onde o responsável o guarda.
10. PR, `verificar` verde, merge e primeira publicação (o merge muda `infra/` e o
    workflow: todas as unidades republicam).
11. Rollback de verificação (`reverter <unidade>` e `publicar <unidade>`), outras
    unidades sem mudança; `visitas.sh <unidade> 7`; registro sem IP.
12. Levantamento "depois", comparado com o "antes".

Cada passo só é marcado no `validation.md` com a saída real colada pelo responsável, sem
IP, chave, e-mail ou nomes do outro sistema que roda no mesmo servidor.

## Depois

O card do produto no site institucional (`apps/site/web/src/content/produtos.ts`) só
entra depois da primeira publicação e do rollback de verificação registrados.
