# Quickstart: preparar, publicar e validar

O passo a passo completo e definitivo fica em `infra/README.md` (FR-024); aqui estão os
cenários que provam que a spec funciona. Tudo no servidor só com autorização do
responsável, e feito por ele.

## 0. No repositório (sem servidor)

Pré-requisitos: Node 24 (`nvm use`), `pnpm install --frozen-lockfile`, Chromium do
Playwright.

```sh
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm exec turbo run test:e2e --filter=@nativcode/site-web --filter=@nativcode/precifica-web
node --test "infra/**/*.test.mjs"
```

Esperado:

- `out/**/*.html` dos dois apps com a `<meta>` de CSP logo depois do `charSet`, e
  `csp-estatica: <n> páginas, <m> hashes` no log do build ([contracts/cabecalhos.md](contracts/cabecalhos.md)).
- E2E sem nenhuma violação de CSP (teste `securitypolicyviolation`).
- Testes de `publicar.mjs` cobrindo cada linha de [contracts/publicar.md](contracts/publicar.md):
  pedido recusado, SHA errado, `.env` no pacote, troca atômica, retenção, saúde falhando
  → volta à anterior, reverter sem anterior.
- `precisa-publicar.mjs`: mudança só no Precifica → só `precifica`; só no `site-api` →
  só `site-api` (o site não); em `infra/` ou no lockfile → todas; em `specs/` → nenhuma;
  sem commit no ar → publica.

## 1. Preparação única do servidor (responsável)

1. **Levantamento "antes"**: `sudo bash infra/servidor/levantamento.sh > antes.txt`.
2. **DNS**: registros `A` (e `AAAA`, se houver IPv6) de `nativcode.com.br`, `www` e
   `precifica` para o VPS. Conferir com `dig +short`.
3. **Conta e pastas**: `nativcode`, `/srv/nativcode`, `/etc/nativcode`.
4. **Node 24 e pm2 7.1.3** em `/opt/nativcode` (SHASUMS256 conferido); unidade
   `pm2-nativcode` ativa.
5. **Programa de publicação** em `/usr/local/lib/nativcode/publicar.mjs` (root, 644) e
   chave da CI no `authorized_keys` com comando forçado. Teste:
   `ssh -i chave nativcode@vps estado` → JSON; `ssh -i chave nativcode@vps ls` →
   `pedido recusado`; `ssh -i chave -N -L 1:localhost:22 …` → recusado.
6. **Nginx**: copiar `infra/nginx/*`, `nginx -t`, recarregar; **certificados** com
   `certbot certonly --webroot`; `nginx -t`, recarregar.
7. **Arquivo de ambiente** `/etc/nativcode/site-api.env` (640, root:nativcode).
8. **GitHub**: ambiente `production` (só `main`), segredos e variável `DEPLOY_PORT`
   ([contracts/workflow.md](contracts/workflow.md)); proteção da branch `main`.
9. **Primeira publicação**: `workflow_dispatch` com `unidade=todas` (o `site` falha de
   propósito sem a liberação; `site-api` e `precifica` sobem). Conferir o Precifica no
   navegador.
10. **Envio do contato**, no servidor, como `nativcode`:
    `cd /srv/nativcode/site-api/current && /opt/nativcode/node/bin/node
--env-file=/etc/nativcode/site-api.env scripts/verificar.ts` → `ok`; depois
    `scripts/enviar-teste.ts` → `enviado`, e a mensagem chega à caixa de entrada.
11. **Liberação**: variável `SITE_ENVIO_CONFIRMADO=true` no ambiente `production`;
    `workflow_dispatch` com `unidade=site`.
12. **Levantamento "depois"** e `diff antes.txt depois.txt`: só os itens desta spec
    (SC-005); o outro sistema responde como antes.

## 2. Cenários de aceitação em produção

| Cenário                    | Como                                                                                      | Esperado                                                                               |
| -------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| US1: no ar com HTTPS       | Abrir os 2 domínios, `http://`, `www`, endereço inexistente; enviar o formulário          | Contrato de endereços; mensagem chega (SC-001)                                         |
| US2: publicação automática | PR que muda só um texto do Precifica → merge                                              | Só o Precifica é publicado (os outros jobs: "sem mudança"); no ar em ≤ 20 min (SC-002) |
| US2: verificação falha     | PR com teste quebrado → merge forçado não é possível; push direto bloqueado pela proteção | Nada publicado (SC-003)                                                                |
| US2: só docs               | Merge que muda só `specs/`                                                                | Todos os jobs de publicação terminam com "sem mudança"                                 |
| US3: rollback automático   | `workflow_dispatch` de teste com `SMOKE_FALHAR=precifica` (variável temporária)           | Versão anterior volta; job falha (SC-004)                                              |
| US3: rollback manual       | `workflow_dispatch acao=reverter unidade=precifica`                                       | Anterior no ar em < 1 min; site inalterado                                             |
| US4: cabeçalhos e CSP      | `curl -sI` nos dois domínios; DevTools ao navegar, trocar tema, usar o Precifica e enviar | Contrato de cabeçalhos; 0 violações de CSP (SC-006)                                    |
| US4: credencial restrita   | Item 5 da preparação + tentar `receber` fora das unidades                                 | Recusado (SC-008)                                                                      |
| US4: segredos              | Buscar no log dos workflows e no repositório pela chave, destino e senha                  | Nada encontrado (SC-007)                                                               |
| US5: outro sistema intacto | Item 12 da preparação, também depois de uma publicação                                    | Mesmos processos, portas e configuração (SC-005)                                       |

`SMOKE_FALHAR` é a única forma de provocar falha de propósito: o smoke test, quando a
variável do ambiente nomeia a unidade, verifica um texto inexistente. Removida depois do
teste.

Registrar resultados e saídas em `specs/005-production-deploy/validation.md`, sem IP do
servidor, chave, destino ou senha.
