# Implementation Plan: Landing page institucional da NativCode

**Branch**: `003-nativcode-landing` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/003-nativcode-landing/spec.md`

## Summary

Página institucional de rota única (mais a Política de privacidade) que apresenta a
NativCode, seus valores, os produtos disponíveis e um canal de contato. Abordagem:
aplicação **Next.js com exportação estática** em `apps/site/web` (nível A, sem servidor
nem banco), conteúdo e registro de produtos em módulos tipados com funções puras testadas
no **Vitest**, estilo com **Tailwind CSS** e tokens `light-dark()`, tema claro/escuro pelo
padrão `<meta name="color-scheme">` do Google **modern-web-guidance**, navegação
recolhida com **Popover** nativo, fonte Inter auto-hospedada, e E2E com **Playwright +
axe**. Visual a partir das referências exportadas do Figma (`references/`), com os textos
da spec. Detalhes e alternativas em [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 7.0.2 (raiz), Node.js 24 LTS (`.nvmrc`).

**Primary Dependencies** (mesmas versões do Precifica; reconferir a regra das 24 h na
instalação, ADR 0003):

| Pacote                                                     | Versão                  | Tipo | Justificativa                                                      |
| ---------------------------------------------------------- | ----------------------- | ---- | ------------------------------------------------------------------ |
| `next`                                                     | 16.4.6                  | prod | Framework web do catálogo; exportação estática; metadados          |
| `react`, `react-dom`                                       | 19.3.1                  | prod | Exigidos pelo Next.js                                              |
| `@oddbird/popover-polyfill`                                | 0.7.3                   | prod | Fallback do Popover, carregado só sem suporte nativo (research §6) |
| `class-variance-authority`, `clsx`, `tailwind-merge`       | 0.7.1, 2.1.1, 3.7.3     | prod | Botão no padrão shadcn/ui (Constitution VI), como no Precifica     |
| `tailwindcss`, `@tailwindcss/postcss`                      | 4.3.5                   | dev  | Estilo do catálogo                                                 |
| `@types/react`, `@types/react-dom`, `@types/node`          | 19.3.3, 19.3.0, 24.19.4 | dev  | Tipos exigidos pelo Next.js                                        |
| `vitest`, `vite`                                           | 5.1.2, 8.4.1            | dev  | Testes das funções de conteúdo                                     |
| `@playwright/test`, `@axe-core/playwright`                 | 1.65.2, 4.14.1          | dev  | E2E e acessibilidade automatizada                                  |
| `eslint`, `eslint-plugin-react-hooks`                      | 10.16.0, 7.1.1          | dev  | Lint                                                               |
| `@nativcode/eslint-config`, `@nativcode/typescript-config` | `workspace:*`           | dev  | Configs da fundação                                                |

Não adotados (research.md): Zod (sem entrada do usuário), CLI do shadcn/ui, bibliotecas de ícones e de animação, `next/font/google`, analytics. Fonte Inter
Variable entra como arquivo (`@fontsource-variable/inter` 5.3.0, OFL-1.1), não como
dependência.

**Storage**: nenhum no servidor. No navegador, só a preferência de tema
(`localStorage["color-scheme"]`), sem identificar a pessoa (NFR-020).

**Testing**: Vitest (conteúdo, ambiente Node) e Playwright + axe-core (Chromium, 320 px e
1280 px, sobre o build estático). Lighthouse 12 (celular e computador). Manuais: leitor de
tela, Safari/WebKit, zoom, teste de compreensão de 5 s.

**Target Platform**: navegadores modernos; recursos Baseline "newly available" (Popover,
`light-dark()`, Anchor Positioning, `font-size-adjust`) com os fallbacks dos guias.
Arquivos estáticos servidos por HTTPS.

**Project Type**: site estático de duas rotas, nível A.

**Performance Goals**: Lighthouse ≥ 95 em Performance, Accessibility, Best Practices e SEO,
celular e computador (NFR-001); LCP ≤ 2,5 s, CLS ≤ 0,1 (NFR-002); JavaScript de
`out/index.html` ≤ 190 KB gzip; CSS ≤ 20 KB gzip; um arquivo de fonte.

**Constraints**: 0 recursos de outros domínios; 0 requisições após o carregamento; um
único script inline executável (tema), com hash para a CSP; sem rolagem horizontal a partir
de 320 px e com texto a 200%; WCAG 2.2 AA; nenhum texto ou dado fictício.

**Scale/Scope**: 2 rotas, 6 seções, ~12 componentes, 2 módulos de conteúdo, 1 produto no
registro (ainda não publicado).

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio / regra                        | Situação        | Evidência no plano                                                                                                                                                      |
| ---------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Simplicidade                          | ✅              | Página única + privacidade; sem catálogo, busca, lista de espera, CMS ou formulário (Clarifications)                                                                    |
| II. Independência (INEGOCIÁVEL)          | ✅              | `apps/site/web` isolado; nenhum import do Precifica (verificador de fronteiras); só links; vitrine com valores fixos                                                    |
| III. Engenharia pragmática               | ✅              | Módulos de conteúdo + funções puras; sem estado global, camadas ou abstrações; JS só para tema e menu                                                                   |
| IV. Spec-driven                          | ✅              | Spec com 5 clarificações; plano; tarefas e análise a seguir                                                                                                             |
| V. Segurança e privacidade (INEGOCIÁVEL) | ✅ com registro | OWASP Top 10:2025 (abaixo); sem dados pessoais; só a chave de tema no navegador; sem terceiros; CSP com hash                                                            |
| VI. Design centrado no usuário           | ✅              | modern-web-guidance consultado; shadcn/ui como base (botão escrito à mão no padrão, research §16); mobile-first; WCAG 2.2 AA; paleta com contraste medido (research §9) |
| VII. Qualidade verificável               | ✅              | Vitest, Playwright + axe, Lighthouse; lint, typecheck, testes e build por pacote; Precifica reverificado                                                                |
| VII. CI identifica produtos afetados     | ⏳ dependência  | Spec de CI antes do merge na `main` (ADR 0002), como a 002                                                                                                              |
| VIII. Experimentação comercial           | ⚠️ registrado   | Hipótese na spec; métricas em spec posterior; publicação bloqueada até lá e até o e-mail de contato                                                                     |
| Stack: catálogo e necessidade atual      | ✅              | Só itens do catálogo; polyfill como fallback exigido pelo guia, carregado sob demanda                                                                                   |
| Monorepo: estrutura `apps/<produto>/web` | ⚠️ exceção      | `apps/site/web` não é produto; mantém o glob e as fronteiras. **ADR 0006** registra a exceção de nomenclatura                                                           |
| ADRs                                     | ✅              | ADR 0006 aceito pelo responsável em 2026-12-03 (análise), escrito na Phase 1 antes do pacote (localização, tema no navegador, script inline e CSP, fonte, polyfill)     |
| DoD                                      | ⏳              | Publicação, rollback, métricas e smoke test: N/A nesta spec, com justificativa (como a 002)                                                                             |

**Riscos OWASP Top 10:2025 aplicáveis**: A02 Security Misconfiguration (cabeçalhos e CSP
definidos na spec de publicação; a página não depende de nada que impeça CSP restritiva);
A03 Software Supply Chain Failures (dependências mínimas, versões fixas, `pnpm audit`,
ADR 0003; fonte copiada com licença e versão registradas); A05 Injection (nenhuma entrada
do usuário; JSON-LD gerado de constantes e serializado com escape de `<`); A08 Software or
Data Integrity Failures (nenhum script de terceiros). Os demais não se aplicam: sem
autenticação, autorização, dados, servidor ou logs.

**Resultado do gate (antes da Fase 0)**: aprovado, com a exceção de nomenclatura
justificada e registrada (Complexity Tracking).

**Reavaliação após a Fase 1**: aprovado. O design não adicionou servidor, persistência
remota, terceiros nem dependência fora do catálogo; a única persistência é a preferência
de tema no navegador, prevista na spec.

## Project Structure

### Documentation (this feature)

```text
specs/003-nativcode-landing/
├── spec.md
├── plan.md              # este arquivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   ├── ui.md            # estrutura, textos, nomes acessíveis e estados
│   └── seo.md           # metadados, JSON-LD, sitemap e robots
├── references/          # imagens exportadas do Figma (01–08)
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (não criado aqui)
```

### Source Code (repository root)

```text
apps/site/web/                       # @nativcode/site-web
├── package.json                     # dev, build, lint, typecheck, test, test:e2e, verify:release, clean
├── turbo.json                       # extends ["//"]; outputs .next/** e out/**; test:e2e
├── next.config.ts                   # output: 'export', images.unoptimized, trailingSlash
├── tsconfig.json                    # base da fundação + DOM, Bundler, jsx
├── eslint.config.mjs                # base da fundação + react-hooks
├── postcss.config.mjs
├── vitest.config.ts
├── playwright.config.ts             # Chromium, 320 px e 1280 px, servidor estático de out/
├── README.md
├── scripts/verify-release.mjs       # falha sem e-mail de contato (research §11)
├── e2e/                             # *.spec.ts por user story + helpers e servidor estático
└── src/
    ├── app/
    │   ├── layout.tsx               # <html lang>, meta color-scheme + script de tema, fonte, cabeçalho, rodapé
    │   ├── page.tsx                 # seções da página inicial
    │   ├── privacidade/page.tsx
    │   ├── sitemap.ts, robots.ts    # force-static
    │   ├── icon.svg, apple-icon.png, opengraph-image.png
    │   ├── fonts/                   # InterVariable.woff2 + OFL.txt
    │   └── globals.css              # tokens light-dark(), base, utilitários
    ├── content/
    │   ├── site.ts, produtos.ts     # textos e registro (data-model.md)
    │   ├── derive.ts                # funções puras
    │   └── derive.test.ts
    ├── lib/utils.ts                 # cn() do shadcn/ui
    └── components/
        ├── site-header.tsx          # marca, nav, menu (client: medida e fechamento)
        ├── theme-toggle.tsx         # client
        ├── theme-script.ts          # texto do script inline + hash
        ├── hero.tsx, showcase.tsx, products.tsx, product-card.tsx
        ├── about.tsx, contact.tsx, site-footer.tsx
        ├── ui/button.tsx            # padrão shadcn/ui: buttonVariants (cva)
        ├── render.test.tsx          # renderização com registros de teste (renderToStaticMarkup)
        ├── wordmark.tsx             # "nativcode factory."
        └── icons.tsx                # SVGs inline aria-hidden
```

Também mudam: `pnpm-lock.yaml`, `docs/adr/0006-institutional-site.md` (novo) e o índice de
ADRs, `README.md` e `CLAUDE.md` da raiz (estrutura e comandos). Nada em `apps/precifica/`
nem em `packages/`.

**Structure Decision**: uma aplicação web em `apps/site/web`, mesma organização do
Precifica (ADR 0005), sem pacotes compartilhados novos: as configs de lint e TypeScript são
as únicas peças reaproveitáveis hoje, e o servidor estático e helpers de E2E são copiados
(duplicação pequena preferida a uma abstração com dois consumidores, Constitution I/III).

## Complexity Tracking

| Violation                                           | Why Needed                                                                 | Simpler Alternative Rejected Because                                                                                        |
| --------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `apps/site/web` fora do padrão `apps/<produto>/web` | O site institucional não é produto, mas precisa ser aplicação independente | `apps/nativcode/web` o confundiria com um produto; fora de `apps/` exigiria mudar o workspace e o verificador de fronteiras |
| Script inline no `<head>`                           | Evitar piscar o tema oposto (FR-013)                                       | Aplicar o tema depois do carregamento causa o flash; cookie/servidor exige backend                                          |
