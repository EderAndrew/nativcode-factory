# 0008 — Publicação em produção e deploy contínuo

- **Status**: Aceito (2026-12-04, aprovado pelo responsável pela NativCode antes da
  implementação da spec 005)
- **Data**: 2026-12-04
- **Spec**: [005-production-deploy](../../specs/005-production-deploy/spec.md);
  [plan.md](../../specs/005-production-deploy/plan.md);
  [research.md](../../specs/005-production-deploy/research.md) §1–§18

## Contexto

O site institucional (ADR 0006), o serviço de envio do contato (ADR 0007) e o Precifica
(ADR 0005) estão prontos e nunca foram publicados. O responsável tem um VPS Hostinger
KVM 2 com Nginx e pm2, onde roda outro sistema em produção que não pode ser afetado, e
quer que cada merge na `main` publique sozinho o que mudou. A Constitution exige lint,
typecheck, testes e build antes de publicar, identificação dos produtos afetados na CI,
publicação e rollback independentes e ADR para deploy. O ADR 0006 deixou para esta
decisão a CSP de produção, porque o build do Next gera scripts inline que mudam a cada
build.

## Decisão

1. **CI/CD no GitHub Actions** (`.github/workflows/principal.yml`): PRs verificam; push
   na `main` verifica tudo (inclusive `pnpm audit --prod --audit-level high`) e publica
   cada unidade (`site`, `site-api`, `precifica`) que mudou desde a versão no ar, pela
   pasta da unidade, suas dependências `workspace:`, arquivos da raiz, `infra/` e o
   workflow. Um grupo de concorrência por unidade; o servidor serializa por trava com
   espera.
2. **O servidor não compila**: a CI envia `tar.gz` com SHA-256 por SSH; o servidor
   confere, extrai em `releases/<commit>/` e troca o link `current` de forma atômica.
   Guarda 5 versões por unidade.
3. **Credencial restrita**: conta `nativcode` sem senha nem `sudo`; a chave da CI só
   executa `publicar.mjs` (comando forçado, `restrict`), dono `root`, com quatro pedidos
   validados (`receber`, `ativar`, `reverter`, `estado`).
4. **Runtime isolado**: Node 24 e pm2 7.1.3 próprios em `/opt/nativcode`, daemon pm2 da
   conta `nativcode` (unidade `pm2-nativcode`). O pm2 roda só o `site-api`; os apps web
   são estáticos servidos pelo Nginx.
5. **Rollback**: automático quando o smoke test (de fora, pelos endereços públicos)
   falha; manual pelo `workflow_dispatch` ou no servidor. Sem compilar.
6. **CSP**: `<meta http-equiv="Content-Security-Policy">` gerada no build em cada HTML,
   com os hashes SHA-256 dos scripts inline da página (`@nativcode/shared-csp-estatica`);
   scripts só por hash; `style-src 'self' 'unsafe-inline'`; `connect-src` e
   `form-action 'self'` no site. O Nginx acrescenta cabeçalhos fixos (HSTS,
   `frame-ancestors`, `nosniff` etc.), sem `default-src`/`script-src`.
7. **HTTPS**: Let's Encrypt com `certbot certonly --webroot` (não edita o Nginx),
   renovação com `nginx -t` antes de recarregar. HSTS sem `includeSubDomains` por ora.
8. **Configuração do servidor como modelo versionado** (`infra/`), aplicada à mão pelo
   responsável na preparação; a publicação nunca altera Nginx nem certificados.
9. **Liberação do site**: a confirmação manual do `verify:release` (spec 004, FR-020) vira
   uma variável única `SITE_ENVIO_CONFIRMADO` no ambiente `production`, criada depois do
   envio de teste no servidor.
10. **Estrutura**: nova pasta raiz `infra/` (não é pacote) e `.github/`; novo pacote
    `packages/shared/csp-estatica`, com dois consumidores.

## Alternativas

- Compilar no servidor (`git pull` + build): disputa CPU e memória com o outro sistema.
- Containers (Docker): runtime novo no servidor compartilhado, sem necessidade atual.
- `rsync`/`rrsync`: mais um comando permitido para a chave; o pacote cabe num `tar.gz`.
- Usuário de deploy com `sudo` limitado: erro de configuração vira root.
- CSP no Nginx por mapa de hashes: exigiria recarregar o Nginx a cada publicação.
- Nonce na CSP: exige servidor renderizando cada página.
- `certbot --nginx`: reescreve arquivos do Nginx, inclusive do outro sistema.
- Runner próprio no VPS: código da CI rodando no servidor compartilhado.

## Justificativa

Mantém os apps estáticos (níveis A, com a única parte servidor do ADR 0007), coloca toda
a compilação e verificação fora do servidor compartilhado e dá à CI o mínimo de poder
necessário. Cada unidade publica e reverte sozinha. A CSP dentro do HTML viaja com a
versão, então publicar e reverter nunca deixam página e política desencontradas.

## Consequências

- Positivas: publicação sem passos manuais; rollback em segundos; o outro sistema não é
  tocado pela publicação; pendência "CI identifica produtos afetados" das specs 002–004
  resolvida.
- Negativas: a preparação do servidor é manual e longa (uma vez); mudanças no Nginx ou no
  `publicar.mjs` exigem reaplicar à mão; `style-src 'unsafe-inline'`; `frame-ancestors`
  depende do Nginx (a `<meta>` não aceita).

## Riscos

1. Chave de publicação vazada.
2. Commit malicioso ou ação comprometida publicando código.
3. Publicação ou preparação afetando o outro sistema.
4. Segredo do contato indo para uma versão (o `pnpm deploy` copia arquivos ignorados).
5. Atualização do Next mudando os scripts inline de forma incompatível com hashes.
6. Certificado sem renovar.

## Controles

1. Comando forçado + `restrict`; escrita só em `/srv/nativcode`; revogação documentada.
2. Proteção da `main`; ambiente `production` só para `main`; ações oficiais por SHA;
   `permissions: contents: read`.
3. Node e pm2 próprios; Nginx nunca recarregado pela publicação; levantamento antes e
   depois.
4. `files` no `package.json` do `site-api`; CI e `publicar.mjs` recusam `.env`.
5. E2E com detecção de violação de CSP antes de publicar; parar e voltar ao responsável.
6. Timer do certbot; smoke test confere HTTPS a cada publicação.

## Forma de verificação

- `node --test "infra/**/*.test.mjs"` e Vitest do `csp-estatica` (no `pnpm test`).
- E2E dos dois apps sem violação de CSP.
- Cenários do [quickstart](../../specs/005-production-deploy/quickstart.md) §2 em produção,
  registrados no `validation.md` da spec: rollback automático e manual, cabeçalhos,
  credencial restrita, busca por segredos, levantamento antes e depois.

## Implicações de segurança

- **Secrets**: chave e endereço do VPS só no ambiente `production` do GitHub; arquivo de
  ambiente do contato só no servidor (`640`, fora das versões).
- **Isolamento**: conta, Node, pm2 e pastas próprios; nenhum privilégio de administrador
  para a CI.
- **Supply chain**: ações fixadas por SHA; pm2 com versão fixa e regra das 24 h; Node
  conferido pelo `SHASUMS256`.
- **Superfície web**: CSP sem `unsafe-inline` em scripts, HSTS, proibição de
  enquadramento.
- **Privacidade**: nenhum dado de visitante em logs da publicação.

## Referências

- [Constitution](../../.specify/memory/constitution.md): I, II, V, VII; "ADRs e política de
  segurança".
- [ADR 0003](0003-dependency-and-runtime-management.md),
  [ADR 0005](0005-precifica-architecture.md), [ADR 0006](0006-institutional-site.md),
  [ADR 0007](0007-site-contact-service.md).
- Análise da spec 005 (`/speckit-analyze`, 2026-12-04): F1, F2, F3, U1, C2.
