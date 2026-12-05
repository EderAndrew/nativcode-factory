# 0006 — Site institucional da NativCode

- **Status**: Aceito (2026-12-03, aprovado pelo responsável pela NativCode na análise da
  spec 003)
- **Data**: 2026-12-03
- **Spec**: [003-nativcode-landing](../../specs/003-nativcode-landing/spec.md);
  [plan.md](../../specs/003-nativcode-landing/plan.md) "Complexity Tracking";
  [research.md](../../specs/003-nativcode-landing/research.md) §1, §5, §6, §8

## Contexto

A NativCode precisa de uma página institucional que apresente a empresa e leve aos
produtos. Ela não é um produto, mas é uma aplicação com ciclo de publicação próprio. A
Constitution prevê aplicações só em `apps/<produto>/web`, e o glob `apps/*/*` do
`pnpm-workspace.yaml` exige essa profundidade; o verificador de fronteiras
(`scripts/check-boundaries.mjs`) identifica a aplicação pelo segundo segmento do caminho.

A spec exige ainda tema claro/escuro sem piscar o tema oposto (FR-013 a FR-015), escolha
lembrada só no navegador e sem identificar a pessoa (NFR-019, NFR-020), CSP restritiva na
publicação (NFR-017), nenhum recurso de outro domínio (NFR-003, SC-013) e navegação
recolhida acessível em telas estreitas (US4).

## Decisão

1. **Localização**: aplicação em `apps/site/web`, pacote `@nativcode/site-web`. "site" é
   tratado como nome de aplicação, não de produto: exceção de nomenclatura a
   `apps/<produto>/web`, sem mudar o workspace, o `turbo.json` da raiz nem o verificador de
   fronteiras. Nível A (Next.js 16.4.6 com `output: "export"`), como o Precifica
   (ADR 0005).
2. **Script de tema inline**: um único `<script>` inline, não módulo e sem `defer`, logo
   depois de `<meta name="color-scheme" content="light dark">`, que lê
   `localStorage["color-scheme"]` dentro de `try…catch` e aplica o valor ao `content` do
   meta. O hash SHA-256 desse script é calculado a partir do texto e entra na CSP de
   produção (`script-src 'sha256-…'`); nenhum outro script inline executável. O JSON-LD
   (`application/ld+json`) não é executável e não entra no hash.
3. **Preferência de tema no navegador**: chave `color-scheme`, valores `light` ou `dark`,
   gravada só quando a escolha difere do sistema e removida quando coincide. Sem cookie,
   servidor ou identificador.
4. **Fonte auto-hospedada**: Inter Variable (`woff2` latino de
   `@fontsource-variable/inter` 5.3.0, OFL-1.1) copiada para `src/app/fonts/` com a
   licença, carregada com `next/font/local` (`display: "swap"`). Entra como arquivo, não
   como dependência; origem, versão, tamanho e SHA-256 ficam no `validation.md` da spec.
5. **Polyfill condicional do Popover**: `@oddbird/popover-polyfill` 0.7.3 (BSD-3-Clause),
   carregado por import dinâmico só quando `HTMLElement.prototype` não tem `popover`. Não
   entra no bundle principal.

## Alternativas

- **`apps/nativcode/web`**: confunde a empresa com um produto e com o escopo `@nativcode/`.
- **Pasta na raiz (`site/`)**: fora do glob; exigiria mudar `pnpm-workspace.yaml` e o
  verificador de fronteiras.
- **Repositório separado**: contraria a restrição da spec ("dentro do monorepo").
- **Tema aplicado depois do carregamento** (classe `.dark` por JS): pisca o tema oposto e
  falha sem JS.
- **Cookie de tema**: exige servidor e contraria NFR-019.
- **`next/font/google`**: baixa a fonte do Google no build (dependência de rede).
- **Pilha de fontes do sistema**: perde a identidade das referências; fica como plano B se
  o Lighthouse de celular ficar abaixo de 95 por causa da fonte.
- **Popover sem fallback** ou **`<details>`**: o guia `navbar` exige fallback para recurso
  "newly available" e desaconselha `<details>` para navegação.

## Justificativa

Reaproveita a base provada no Precifica (ADR 0005) e as regras de fronteira sem nenhuma
mudança na raiz. O script inline é o menor código que evita o flash de tema, e o hash
mantém a CSP restritiva. Auto-hospedar a fonte cumpre "0 recursos de outro domínio". O
polyfill sob demanda não custa nada nos navegadores com suporte nativo.

## Consequências

- Positivas: o site é independente dos produtos (só links), publicado separadamente e
  verificado pelas mesmas ferramentas da fábrica.
- Negativas: o nome `site` foge do padrão `apps/<produto>/web`; quem ler a estrutura
  precisa deste ADR. Qualquer mudança no texto do script de tema muda o hash e exige
  atualizar a CSP. A fonte copiada não recebe atualizações automáticas.

## Riscos

1. O hash da CSP ficar desatualizado depois de mudar o script de tema: o tema deixa de ser
   aplicado em produção.
2. Outra aplicação passar a importar código do site (ou o contrário).
3. A fonte aumentar o LCP no celular.
4. O polyfill entrar no bundle principal por engano.

## Controles

1. O hash é calculado a partir do texto do script (`theme-script.ts`) e registrado no
   `validation.md`; a spec de publicação o usa na CSP; E2E de tema roda sobre o build.
2. `scripts/check-boundaries.mjs` trata `site` como aplicação e proíbe imports cruzados.
3. Lighthouse 3× celular e 3× computador antes da publicação; plano B de fonte.
4. Medida do JavaScript de `out/index.html` (gzip) e import dinâmico condicional.

## Forma de verificação

- `node scripts/check-boundaries.mjs` reconhece `apps/site/web` sem mudanças no script.
- `pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/site-web`
  com código 0.
- `e2e/us5-tema.spec.ts` (tema sem flash, armazenamento bloqueado) e
  `e2e/privacidade-e-rede.spec.ts` (nenhuma requisição a outro domínio; só `color-scheme`
  no armazenamento).
- Evidências (hash da CSP, Lighthouse, fronteiras) acrescentadas abaixo ao fim da
  implementação, sem reescrever a decisão.

### Evidências da implementação (2026-12-03)

Detalhes e saídas completas em
[validation.md](../../specs/003-nativcode-landing/validation.md) (T043, T054–T058).

- **Fronteiras**: `node scripts/check-boundaries.mjs` → `4 pacote(s) verificado(s), nenhuma
violação.`, sem mudança no script.
- **Pipeline do site**: `pnpm exec turbo run lint typecheck test build test:e2e
--filter=@nativcode/site-web` → `Tasks: 5 successful, 5 total` (41 testes Vitest; 111
  E2E passando, 11 pulados por projeto).
- **Precifica sem alterações** (SC-010): `git diff --stat 1731bb9 -- apps/precifica`
  vazio; o pipeline completo dele passa (177 Vitest, 118 E2E).
- **Hash do script de tema** (`script-src`), igual em `/` e `/privacidade/`:
  `'sha256-Qwcfkb1i+N4seE6fYjqTBbZDzSJgD0MCUN1Z1F25Zuk='`.
- **Achado para a spec de publicação**: além do script de tema, o build do Next tem três
  scripts inline executáveis (bootstrap do Turbopack e payload RSC em `self.__next_f`),
  cujo conteúdo muda por página e por build. "Um único script inline" (Implicações de
  segurança) não se confirmou: a CSP por hash precisa incluir os hashes gerados no build,
  ou outra solução, decidida na spec de publicação. O JSON-LD não é executável e não entra
  na CSP.
- **Tamanho**: JavaScript de `out/index.html` 176.304 bytes gzip (meta ≤ 190 KB); CSS
  5.339 bytes gzip.
- **Lighthouse e verificações manuais**: feitos pelo responsável, resultado satisfatório
  (validation.md, T054 e T059); números não registrados.

### Evidências da spec 004 (formulário de contato, 2026-12-03)

Detalhes em [validation.md da 004](../../specs/004-site-contact-form/validation.md) (T044).
O site continua exportação estática; o envio vai ao serviço `apps/site/api`
([ADR 0007](0007-site-contact-service.md)), no mesmo domínio.

- **CSP de produção** (spec de publicação): além do que está acima, precisa de
  `form-action 'self'` (o `<form method="post" action="/api/contato">` sem JavaScript) e
  `connect-src 'self'` (o `fetch` do envio com JavaScript). Nenhum outro domínio.
- **Tamanho**: JavaScript de `out/index.html` 180.468 bytes gzip em 8 arquivos (meta ≤ 190
  KB; antes da 004, 176.304), scripts inline 4.816 bytes gzip, CSS 5.622 bytes gzip. O
  formulário acrescentou cerca de 4 KB de JavaScript, dentro do orçamento.

### Evidências da spec 005 (publicação em produção, 2026-12-04)

Nota de evidência; a decisão acima não muda. Detalhes em
[validation.md da 005](../../specs/005-production-deploy/validation.md) (US4, T046) e no
[ADR 0008](0008-production-deploy.md), decisão 6.

- **CSP de produção resolvida**: o risco de os hashes mudarem a cada build foi resolvido
  gerando a CSP no próprio build, como `<meta http-equiv="Content-Security-Policy">` em
  cada HTML exportado, com os hashes SHA-256 dos scripts inline daquela página
  (`@nativcode/shared-csp-estatica`, `csp-estatica out --form-action self`). Scripts só
  por hash, sem `'unsafe-inline'`; `connect-src` e `form-action 'self'`, como pedido
  acima. O Nginx acrescenta os cabeçalhos fixos (HSTS, `frame-ancestors`, `nosniff`).
- **Conferido em produção**: `csp-estatica: 8 páginas, 9 hashes` no build do site;
  `csp.spec.ts` 14/14 com a CSP ativa (tema, menu, formulário com e sem JavaScript);
  smoke test contra `nativcode.com.br` com a `<meta>` de CSP e os cabeçalhos; 0 violações
  no DevTools, segundo o responsável.

## Implicações de segurança

- **CSP**: um único script inline executável, liberado por hash; nenhum `unsafe-inline`.
- **Privacidade**: só a preferência de tema no navegador; nenhum dado pessoal.
- **Supply chain**: uma dependência nova de produção (`@oddbird/popover-polyfill`, versão
  exata, regra das 24 h do ADR 0003); fonte com licença, versão e SHA-256 registrados.
- **Isolamento**: nenhum import entre o site e os produtos.

## Exceção à Constitution

- **Escopo**: "Organização e limites do monorepo", "`apps/<produto>/web`", só para `apps/site/web`.
  Exceção de nomenclatura, não de princípio: independência e fronteiras continuam valendo.
- **Controle compensatório**: verificador de fronteiras sem mudança; este ADR e a
  estrutura do `CLAUDE.md`/`README.md` documentam o caso.
- **Prazo**: enquanto existir o site institucional; uma eventual regra geral para
  aplicações que não são produto substitui este item por novo ADR.
- **Aprovação**: responsável pela NativCode, 2026-12-03 (análise da spec 003).

## Referências

- [Constitution](../../.specify/memory/constitution.md): I, II, V, VI; "Organização e
  limites do monorepo"; "Governance".
- [ADR 0002](0002-product-independence-and-boundaries.md),
  [ADR 0003](0003-dependency-and-runtime-management.md),
  [ADR 0005](0005-precifica-architecture.md).
- Guias `dark-mode`, `dark-mode-toggle` e `navbar` (modern-web-guidance).
- [validation.md](../../specs/003-nativcode-landing/validation.md): evidências de cada fase.
