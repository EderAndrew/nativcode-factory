# Implementation Plan: Precifica MVP

**Branch**: `002-precifica-mvp` | **Date**: 2026-12-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/002-precifica-mvp/spec.md`

## Summary

Calculadora de preço de venda em uma única página: quatro custos por unidade, margem
desejada (obrigatória) e taxas sobre a venda geram, ao vivo, o preço sugerido e sua
composição, com cópia do resultado. Abordagem: aplicação **Next.js com exportação
estática** em `apps/precifica/web` (nível A, sem servidor), regras de negócio em funções
puras com **aritmética inteira exata** (`bigint`, centavos), validação com **Zod**,
componentes no padrão **shadcn/ui** sobre **Tailwind CSS**, testes de domínio com
**Vitest** e do fluxo no navegador com **Playwright + axe**. Interface guiada pelo Google
**modern-web-guidance** (formulários, validação após interação, anúncios acessíveis, botão
de copiar, escala de texto). Detalhes e alternativas em [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 7.0.2 (raiz), Node.js 24 LTS (`.nvmrc`).

**Primary Dependencies** (candidatas em 2026-12-02; reconferir a regra das 24 h na
instalação, research.md):

| Pacote                                                     | Versão        | Tipo | Justificativa                                                |
| ---------------------------------------------------------- | ------------- | ---- | ------------------------------------------------------------ |
| `next`                                                     | 16.4.6        | prod | Framework web do catálogo; exportação estática; suporta TS 7 |
| `react`, `react-dom`                                       | 19.3.1        | prod | Exigidos pelo Next.js                                        |
| `zod`                                                      | 4.6.7         | prod | Validação exigida pela spec (`zod/mini`)                     |
| `class-variance-authority`                                 | 0.7.1         | prod | Variantes de componentes no padrão shadcn/ui                 |
| `clsx`                                                     | 2.1.1         | prod | `cn()` do shadcn/ui                                          |
| `tailwind-merge`                                           | 3.7.2         | prod | `cn()` do shadcn/ui (resolve conflitos de classes)           |
| `tailwindcss`, `@tailwindcss/postcss`                      | 4.3.5         | dev  | Estilo do catálogo                                           |
| `@types/react`                                             | 19.3.3        | dev  | Tipos exigidos pelo Next.js                                  |
| `@types/react-dom`                                         | 19.3.0        | dev  | Tipos do React DOM                                           |
| `@types/node`                                              | 24.19.4       | dev  | Tipos exigidos pelo Next.js (linha do Node 24)               |
| `vitest`                                                   | 5.1.2         | dev  | Testes do domínio                                            |
| `vite`                                                     | 8.4.0         | dev  | Peer do Vitest                                               |
| `@playwright/test`                                         | 1.65.2        | dev  | E2E do fluxo principal (Constitution VII)                    |
| `@axe-core/playwright`                                     | 4.14.1        | dev  | Verificação automatizada de acessibilidade (SC-016)          |
| `eslint-plugin-react-hooks`                                | 7.1.1         | dev  | Regras de hooks do React                                     |
| `eslint`                                                   | 10.16.0       | dev  | Mesmo da fundação, para o script `lint` do pacote            |
| `@nativcode/eslint-config`, `@nativcode/typescript-config` | `workspace:*` | dev  | Configs da fundação                                          |

Não adotados (research.md): React Hook Form, Radix UI, lucide-react, CLI do shadcn,
`@next/eslint-plugin-next`, `@babel/preset-react`, fontes web, bibliotecas decimais.

**Storage**: nenhum. Sem persistência, inclusive no navegador (NFR-022).

**Testing**: Vitest (domínio, ambiente Node) e Playwright + axe-core (Chromium, 320 px e
computador, sobre o build estático). Verificações manuais: leitor de tela, Safari/WebKit,
zoom de 200%.

**Target Platform**: navegadores modernos (recursos Baseline amplamente disponíveis),
celular e computador; arquivos estáticos servidos por HTTPS.

**Project Type**: aplicação web de página única, nível A (Micro App).

**Performance Goals**: resultado atualizado em ≤ 100 ms após cada alteração (NFR-009);
JavaScript da página ≤ **210 KB** comprimido (gzip -9, soma dos scripts referenciados por
`out/index.html`) no build de produção; LCP ≤ 2,5 s e CLS ≤ 0,1 em celular intermediário
com rede 4G (NFR-011, medidos no Lighthouse do Chrome em modo celular, com os arquivos
servidos comprimidos, como numa hospedagem real).

> **Revisão da meta de JS (2026-12-03, decisão do responsável, T062)**: a meta original
> era 150 KB. A linha de base do Next.js 16 + React 19 com Turbopack já soma ~174 KB
> gzip sem nenhum código do produto; o build mede 204.146 bytes (~199 KB), e o Zod, exigido
> pela spec, responde por ~29 KB. A meta passou a 210 KB, com o LCP como critério de
> experiência: medido em 2,0–2,1 s (meta ≤ 2,5 s). Evidências em `validation.md`, T062.

**Constraints**: 0 requisições de rede após o carregamento; 0 recursos de terceiros;
nada armazenado; sem rolagem horizontal a partir de 320 px; WCAG 2.2 AA.

**Scale/Scope**: 1 rota, 6 campos, ~10 componentes, um módulo de domínio. Sem limite de
usuários simultâneos (arquivos estáticos).

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio / regra                        | Situação        | Evidência no plano                                                                                                      |
| ---------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------- |
| I. Simplicidade (3 etapas, sem extras)   | ✅              | Uma página: custos → margem e taxas → resultado; sem cadastro, menu ou dashboard                                        |
| II. Independência (INEGOCIÁVEL)          | ✅              | `apps/precifica/web` isolado; identidade própria; build e publicação próprios; sem import de outros produtos            |
| III. Engenharia pragmática               | ✅              | Funções puras para cálculo; `useReducer`; sem RHF, Radix, camadas ou abstrações                                         |
| IV. Spec-driven                          | ✅              | Spec com 4 clarificações; plano; tarefas e análise a seguir                                                             |
| V. Segurança e privacidade (INEGOCIÁVEL) | ✅ com registro | OWASP Top 10:2025; sem dados pessoais nem transmissão; validação só no dispositivo justificada (research §13, ADR 0005) |
| VI. Design centrado no usuário           | ✅              | modern-web-guidance consultado; shadcn/ui como base; mobile-first; WCAG 2.2 AA; paleta verificada                       |
| VII. Qualidade verificável               | ✅              | Vitest (regras e bordas), Playwright + axe (fluxo); lint, typecheck, testes e build por pacote                          |
| VII. CI identifica produtos afetados     | ⏳ dependência  | Spec 003 antes do merge (clarificação; ADR 0002)                                                                        |
| VIII. Experimentação comercial           | ⚠️ registrado   | Hipótese definida; métricas em spec posterior; **publicação bloqueada até lá** (spec, conflito 2)                       |
| Stack: catálogo e necessidade atual      | ✅              | Só itens do catálogo; cada dependência com justificativa (tabela acima)                                                 |
| Monorepo: fronteiras e diretórios        | ✅              | Profundidade `apps/*/*`; sem `packages/products/precifica` (sem segundo consumidor)                                     |
| ADRs                                     | ✅              | ADR 0005 (arquitetura do Precifica) planejado; ADR 0006 descartado (nenhum build script a negar)                        |
| DoD                                      | ⏳              | Publicação, rollback, métricas e smoke test: N/A nesta spec, com justificativa (fase final)                             |

**Resultado do gate (antes da Fase 0)**: aprovado. Nenhuma violação sem justificativa.

**Reavaliação após a Fase 1**: aprovado. O design não adicionou servidor, persistência nem
dependência fora do catálogo. A alteração em `pnpm-workspace.yaml` prevista para build
scripts foi descartada na implementação (2026-12-03): nenhuma dependência pede build script
(research.md §12), então a raiz só muda em `pnpm-lock.yaml` e `.gitignore`.

## Project Structure

### Documentation (this feature)

```text
specs/002-precifica-mvp/
├── spec.md
├── plan.md              # este arquivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   ├── domain.md        # funções puras e garantias
│   ├── ui.md            # nomes acessíveis, textos e estados da página
│   └── copy-text.md     # formato do texto copiado
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (não criado aqui)
```

### Source Code (repository root)

```text
apps/precifica/web/                 # @nativcode/precifica-web
├── package.json                    # scripts: dev, build, lint, typecheck, test, test:e2e, clean
├── turbo.json                      # extends ["//"]; outputs .next/** e out/**; tarefa test:e2e
├── next.config.ts                  # output: 'export', images.unoptimized, reactStrictMode
├── tsconfig.json                   # extends @nativcode/typescript-config/base.json + DOM, Bundler, jsx
├── eslint.config.mjs               # base da fundação + react-hooks
├── postcss.config.mjs              # @tailwindcss/postcss
├── vitest.config.ts                # ambiente node, src/**/*.test.ts
├── playwright.config.ts            # Chromium, 320 px e computador, servidor estático de out/
├── README.md                       # como rodar, testar, publicar; telemetria; limitações
├── src/
│   ├── app/
│   │   ├── layout.tsx              # <html lang="pt-BR">, metadata, meta text-scale
│   │   ├── page.tsx                # cabeçalho, calculadora, rodapé
│   │   ├── globals.css             # Tailwind + tokens da identidade (@theme)
│   │   └── icon.svg                # favicon
│   ├── components/
│   │   ├── ui/                     # button.tsx, input.tsx, label.tsx (padrão shadcn/ui)
│   │   └── calculator/             # formulário, campo, resultado, ações, anúncios
│   ├── domain/                     # parse, schema (Zod), pricing, format, copy-text (+ *.test.ts)
│   └── lib/utils.ts                # cn()
└── e2e/                            # specs do Playwright
```

Fora do app: `docs/adr/0005-*.md`, índice de ADRs, `pnpm-lock.yaml`, `.gitignore`,
`README.md` da raiz (produto existente) e `CLAUDE.md` ("Estrutura" e comando de um teste
com Vitest).

**Structure Decision**: uma aplicação em `apps/precifica/web`, com o domínio em
`src/domain/` dentro dela. Não se cria `packages/products/precifica/*`: só há um consumidor
das regras (Constitution III, "módulos usados por mais de uma aplicação"). Nenhum pacote
compartilhado novo.

## Identidade visual

- **Nome e slogan**: Precifica — "Venda pelo preço certo."
- **Tokens** (em `globals.css`, `@theme`; revisados em 2026-12-03 com a referência visual
  aprovada pelo responsável): `--color-brand-900` `#1E3B30` (verde-floresta: títulos, card do
  resultado, botão principal), `--color-brand-700` `#2F5D4A` (legendas, hover),
  `--color-brand-500` `#059669` (só contorno de foco), `--color-surface` `#E2EFE4` (faixa do
  custo total, número das etapas), `--color-canvas` `#F3F5F0` (fundo da página),
  `--color-accent` `#D9F99D` (selo de estado), `--color-on-dark-muted` `#C7D6CC` (texto
  secundário no card escuro), `--color-line` `#DFE4DC` (bordas decorativas),
  `--color-ink` `#111827`, `--color-muted` `#4B5563`, `--color-border` `#6B7280` (borda e
  placeholder dos campos), `--color-danger` `#B91C1C`. Contrastes em validation.md
  ("Ajuste de layout").
- **Layout**: barra de topo com a marca do Precifica; formulário em card branco com as
  etapas "01" e "02" e campos em grade de duas colunas; resultado em card verde-floresta ao
  lado (proporção 2:1, `flex-wrap`, sem breakpoints em px).
- **Tipografia**: `system-ui, sans-serif`; título com `clamp(2.25rem, 1.5rem + 4vw, 3.5rem)`;
  preço em destaque com `clamp(1.75rem, 1rem + 6cqi, 3.5rem)`, tabular
  (`font-variant-numeric: tabular-nums`).
- **Favicon**: SVG próprio (etiqueta de preço, cores da marca), repetido na barra de topo.
- Rodapé: "Uma ferramenta NativCode" em texto simples, sem logotipo ou cores da NativCode.

## Estratégia de testes

| Camada         | Ferramenta                   | Cobre                                                                                                         |
| -------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Domínio        | Vitest                       | Cenários 1–12, E1–E10, limites, invariantes, prioridade de estados, texto copiado                             |
| Fluxo          | Playwright (Chromium)        | Cenários 2, 5, 9 e entradas inválidas; copiar (sucesso e falha); limpar; teclado; 320 px; rede; armazenamento |
| Acessibilidade | axe-core no Playwright       | Estados inicial, erro e `ok`                                                                                  |
| Manual         | leitor de tela, Safari, zoom | Anúncios, teclado decimal no iOS, 200% de texto                                                               |

A tarefa `test` do pacote roda só o Vitest (rápida, sem navegador). `test:e2e` exige o
build e o Chromium instalado.

## Segurança

Resumo de research.md §13: OWASP Top 10:2025 como referência; sem dados pessoais,
servidor, persistência ou recursos de terceiros; React escapa todo texto; texto copiado
montado de valores formatados; dependências sob ADR 0003; `pnpm audit` sem
crítica/alta antes de declarar pronto. Cabeçalhos de segurança (CSP, HSTS,
`X-Content-Type-Options`, `Referrer-Policy`) dependem da hospedagem e ficam para a spec de
publicação, registrados como pendência.

## Hipótese comercial

Ferramenta gratuita para validar interesse, compreensão, facilidade de uso e utilidade
percebida (spec, "Contexto"). Sem cobrança e sem coleta de métricas nesta spec. A spec de
métricas define o mínimo necessário, respeitando a privacidade, **antes da publicação**.

## ADRs planejados

1. **0005 — Arquitetura do Precifica**: nível A, exportação estática, sem servidor nem
   persistência; validação só no dispositivo (Constitution V) e quando revê-la; aritmética
   inteira; shadcn/ui manual sem Radix; Zod sem React Hook Form; Playwright + axe; TS 7 com
   o checker por CLI do Next.js (experimental).
2. ~~**0006 — Build scripts de dependências**~~: **descartado** (2026-12-03, decisão do
   responsável). O `sharp` resolvido (0.35.6) não tem script de instalação e nenhuma
   dependência pediu build script sob `strictDepBuilds: true` (research.md §12). O número
   0006 fica livre: nenhum ADR foi escrito.

## Estratégia de implementação (etapas → tarefas)

1. **Preparação**: esqueleto do app
   (`package.json`, configs, `turbo.json`), `pnpm install` e build vazio passando; leitura da
   documentação empacotada do Next.js (`node_modules/next/dist/docs`) e do Turborepo antes
   de configurar.
2. **Domínio (testes primeiro)**: testes dos cenários e invariantes; depois parse, schemas,
   cálculo, formatação e texto copiado.
3. **Interface**: identidade (tokens, favicon, metadata), componentes ui, formulário,
   resultado, mensagens e anúncios, copiar e limpar — consultando o modern-web-guidance
   antes de cada tela/componente (CLAUDE.md).
4. **E2E e acessibilidade**: specs do Playwright + axe; verificações manuais.
5. **Documentação e encerramento**: ADR 0005, README do app, README da raiz, `CLAUDE.md`,
   `validation.md` com as saídas reais, DoD com itens N/A justificados.

## Riscos

| Risco                                                           | Controle                                                                                   |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Checker por CLI do Next.js (experimental) falhar com TS 7       | `typecheck` independente com `tsc`; registrar a saída e decidir em ADR, sem esconder erros |
| Versão nova bloqueada por `minimumReleaseAge` ou `trustPolicy`  | Usar a versão anterior com mais de 24 h; exceção só com ADR                                |
| Dependência nova com build script                               | `strictDepBuilds` falha a instalação; decidir em ADR antes de usar `allowBuilds`           |
| Diferença de comportamento no Safari/iOS (teclado, clipboard)   | Verificação manual registrada; fallback de cópia manual                                    |
| Anúncios em excesso no leitor de tela                           | Debounce de 1 s e um único live region por tipo; verificação manual                        |
| Margem efetiva centésimos abaixo da desejada por arredondamento | Exibida com transparência (RN-008); preço nunca abaixo do necessário                       |
| Merge sem CI                                                    | Dependência explícita da spec 003                                                          |

## Complexity Tracking

Nenhuma violação da Constitution exige justificativa.
