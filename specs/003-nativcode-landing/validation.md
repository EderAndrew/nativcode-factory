# Validação — 003 Landing page institucional da NativCode

Registro da saída real de cada verificação de `tasks.md`. Caminhos absolutos da máquina
local foram substituídos por caminhos relativos à raiz do repositório. Nenhum secret ou
dado pessoal é registrado.

- **Data de início**: 2026-12-03
- **Branch**: `003-nativcode-landing`
- **Commit base**: `1731bb9` (spec 002); `8c9c064` (spec, plano e tarefas da 003) é o HEAD
  no início da implementação
- **Executor**: agente (Claude Code)

```text
$ nvm use
Now using node v24.23.0

$ node -v
v24.23.0

$ pnpm -v
11.25.0
```

## Phase 1 — Setup

### T001 — Este arquivo

Criado em 2026-12-03 com o cabeçalho acima.

### T002 — Documentação empacotada lida

Lida antes de criar o pacote. O Next.js ainda não está instalado em `apps/site/web`; a
versão é a mesma do Precifica (16.4.6), então a leitura foi feita na cópia instalada dele
(`apps/precifica/web/node_modules/next/dist/docs/01-app`).

**Turborepo 2.11.13** (`node_modules/turbo/docs`): `README.md` e
`reference/package-configurations.mdx` ("How it works", "Inheritance behavior", "Extending
arrays with `$TURBO_EXTENDS$`", "Limitations"). Confirmado: `extends: ["//"]`; arrays
substituem por padrão; `$TURBO_EXTENDS$` como primeiro item de `outputs`; tarefa própria do
pacote (`test:e2e`) permitida; só a chave `tasks` pode ser sobrescrita.

**Next.js 16.4.6**:

| Página                                                                | Conclusão                                                                                                                                                                          |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `02-guides/static-exports.md`                                         | `output: 'export'` gera `out/`; `trailingSlash: true` emite `/x/index.html`; Route Handlers exigem `export const dynamic = 'force-static'`; imagem com loader padrão não suportada |
| `03-api-reference/05-config/01-next-config-js/trailingSlash.md`       | Com `output: "export"`, `/privacidade` vira `out/privacidade/index.html`; arquivos com extensão (`/sitemap.xml`, `/robots.txt`) ficam sem barra                                    |
| `03-api-reference/03-file-conventions/01-metadata/sitemap.md`         | `app/sitemap.ts` devolve `MetadataRoute.Sitemap`; é um Route Handler especial                                                                                                      |
| `03-api-reference/03-file-conventions/01-metadata/robots.md`          | `app/robots.ts` devolve `MetadataRoute.Robots`; "cached by default"                                                                                                                |
| `03-api-reference/03-file-conventions/01-metadata/opengraph-image.md` | Arquivo `opengraph-image.(jpg                                                                                                                                                      | jpeg | png | gif)`no segmento gera as meta`og:image`(com largura/altura);`.alt.txt` opcional; limite de 8 MB |
| `03-api-reference/03-file-conventions/01-metadata/app-icons.md`       | `icon` aceita `.svg` (gera `sizes="any"`); `apple-icon` aceita `.jpg`/`.png`                                                                                                       |
| `03-api-reference/02-components/font.md`                              | `next/font/local`: `src` obrigatório, `display`, `preload` (padrão `true`), `adjustFontFallback` (padrão `'Arial'`), `variable`; o arquivo pode ficar dentro de `app/`             |

Divergências com research.md:

- **§2**: nenhuma.
- **§8**: nenhuma; a métrica de fallback (`adjustFontFallback: 'Arial'`) já é o padrão do
  `next/font/local`, sem configuração extra.
- **§10**: as páginas de `sitemap` e `robots` **não** mencionam `force-static`; a exigência
  vem de `static-exports.md` (Route Handlers). Mantido `dynamic = "force-static"` como no
  research; o build da T051 confirma.

### T003 — ADR 0006

`docs/adr/0006-institutional-site.md` criado como **Aceito** (2026-12-03, aprovado pelo
responsável na análise), com localização `apps/site/web` (exceção de nomenclatura), script
de tema inline com hash na CSP, preferência de tema no navegador, fonte auto-hospedada e
polyfill condicional; índice em `docs/adr/README.md` atualizado. Escrito antes de qualquer
arquivo em `apps/site/`.

- **Divergência com tasks.md**: a tarefa nomeia o arquivo `0006-site-institucional.md`;
  `docs/adr/README.md` ("Numeração") manda o nome do arquivo em inglês, como os
  existentes. Usado `0006-institutional-site.md`; T056 se refere a este arquivo.

### T004 — `package.json` do app

`apps/site/web/package.json`: `@nativcode/site-web`, `private`, `type: module`,
`engines.node` `">=24 <25"` (igual ao Precifica), scripts `dev`, `build`, `lint`
(`eslint .`), `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `test:e2e`
(`playwright test`), `verify:release` (`node scripts/verify-release.mjs`, criado na T047) e
`clean`.

### T005 — Instalação das dependências

Reconferência da regra das 24 h em 2026-12-03T15:17Z (`npm view <pacote> time`, maior
versão estável publicada há mais de 24 h): todas as versões do plan.md continuam as mais
novas elegíveis. Única versão mais nova existente: `next` 16.5.0 (2026-12-02T16:09Z, ainda
< 24 h). `@types/node` fica na linha 24 (Node 24), como no Precifica. Nenhuma versão mudou.

```text
$ pnpm --filter @nativcode/site-web add next@16.4.6 react@19.3.1 react-dom@19.3.1 @oddbird/popover-polyfill@0.7.3 class-variance-authority@0.7.1 clsx@2.1.1 tailwind-merge@3.7.3
✓ Lockfile passes supply-chain policies (verified 3h ago)
Progress: resolved 330, reused 0, downloaded 0, added 0, done
.                                        |   +1 +
Done in 2.8s using pnpm v11.25.0
EXIT=0

$ pnpm --filter @nativcode/site-web add -D tailwindcss@4.3.5 @tailwindcss/postcss@4.3.5 @types/react@19.3.3 @types/react-dom@19.3.0 @types/node@24.19.4 vitest@5.1.2 vite@8.4.1 @playwright/test@1.65.2 @axe-core/playwright@4.14.1 eslint@10.16.0 eslint-plugin-react-hooks@7.1.1 '@nativcode/eslint-config@workspace:*' '@nativcode/typescript-config@workspace:*'
✓ Lockfile passes supply-chain policies (verified 11s ago)
Progress: resolved 330, reused 0, downloaded 0, added 0, done
Done in 1.5s using pnpm v11.25.0
EXIT=0

$ pnpm --filter @nativcode/site-web ls --depth 0
dependencies:
├── @oddbird/popover-polyfill@0.7.3
├── class-variance-authority@0.7.1
├── clsx@2.1.1
├── next@16.4.6
├── react@19.3.1
├── react-dom@19.3.1
├── tailwind-merge@3.7.3
devDependencies:
├── @axe-core/playwright@4.14.1
├── @nativcode/eslint-config@link:../../../packages/shared/eslint-config
├── @nativcode/typescript-config@link:../../../packages/shared/typescript-config
├── @playwright/test@1.65.2
├── @tailwindcss/postcss@4.3.5
├── @types/node@24.19.4
├── @types/react@19.3.3
├── @types/react-dom@19.3.0
├── eslint@10.16.0
├── eslint-plugin-react-hooks@7.1.1
├── tailwindcss@4.3.5
├── vite@8.4.1
└── vitest@5.1.2
20 packages
```

- Uma primeira tentativa do comando `-D` falhou no shell (`zsh: no matches found:
@nativcode/eslint-config@workspace:*`) antes de chamar o pnpm, por causa do `*` sem
  aspas; repetida com aspas, acima.
- **Build scripts**: nenhum pedido (sem `ERR_PNPM_IGNORED_BUILDS` sob
  `strictDepBuilds: true`); `pnpm-workspace.yaml` sem diferença. Arquivos da raiz alterados:
  só `pnpm-lock.yaml`.

### T006–T011 — Configurações

| Tarefa | Arquivo(s)                                     | Origem / diferença em relação ao Precifica                                                                                                   |
| ------ | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| T006   | `tsconfig.json`                                | Igual, mais `scripts` no `include`                                                                                                           |
| T007   | `next.config.ts`                               | Igual, mais `trailingSlash: true`                                                                                                            |
| T008   | `eslint.config.mjs`                            | Igual (base + `react-hooks`; mesmos `ignores`)                                                                                               |
| T009   | `postcss.config.mjs`, `vitest.config.ts`       | PostCSS igual; Vitest com `include: ['src/**/*.test.{ts,tsx}']`                                                                              |
| T010   | `turbo.json`                                   | Igual (`$TURBO_EXTENDS$`, `.next/**`, `!.next/cache/**`, `!.next/dev/**`, `out/**`; `test:e2e` com `dependsOn: ["build"]`, sem cache)        |
| T011   | `e2e/serve-static.mjs`, `playwright.config.ts` | Porta 4174 (Precifica usa 4173); tipos `.xml` e `.png` acrescentados ao servidor (sitemap e imagens); mesmos projetos 320 × 640 e 1280 × 800 |

O `next build` não reescreveu o `tsconfig.json` (só a diferença de `scripts` em relação ao
do Precifica).

### T012 — Esqueleto e verificação

`src/app/layout.tsx` (`<html lang="pt-BR">`, título), `src/app/page.tsx` (`<main>` com um
`<h1>`) e `src/app/globals.css` (`@import "tailwindcss"`). Consultado o modern-web-guidance
(guia `html`, §1): doctype, `lang`, `meta viewport` (o Next.js já emite `charset` e
`viewport`), um único `<h1>`, landmarks.

Primeira execução com `test` incluído:

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/site-web
@nativcode/site-web:test: No test files found, exiting with code 1
@nativcode/site-web:test: include: src/**/*.test.{ts,tsx}
@nativcode/site-web#test:  ERROR  command (apps/site/web) pnpm run test exited (1)
 Tasks:    1 successful, 4 total
 ERROR  run failed: command  exited (1)
```

Esperado: ainda não há testes (o primeiro é a T013, Phase 2). O script `test` não foi
alterado (sem `--passWithNoTests`): a partir da T013 ele roda os testes de conteúdo. As
demais tarefas, sem o `test`:

```text
$ pnpm exec turbo run lint typecheck build --filter=@nativcode/site-web
@nativcode/site-web:typecheck: $ tsc --noEmit
@nativcode/site-web:lint: $ eslint .
@nativcode/site-web:build: ▲ Next.js 16.4.6 (Turbopack)
@nativcode/site-web:build: ✓ Compiled successfully in 3.7s
@nativcode/site-web:build:   Running TypeScript ...
@nativcode/site-web:build:   Finished TypeScript in 1922ms ...
@nativcode/site-web:build: ✓ Generating static pages using 4 workers (3/3) in 145ms
@nativcode/site-web:build: Route (app)
@nativcode/site-web:build: ┌ ○ /
@nativcode/site-web:build: └ ○ /_not-found
@nativcode/site-web:build: ○  (Static)  prerendered as static content
 Tasks:    3 successful, 3 total
EXIT=0

$ ls apps/site/web/out
404/  _next/  _not-found/  404.html  __next.__PAGE__.txt  __next._full.txt  __next._tree.txt  index.html  index.txt

$ node scripts/check-boundaries.mjs
check-boundaries: 4 pacote(s) verificado(s), nenhuma violação.
EXIT=0
```

O verificador de fronteiras reconheceu o novo pacote (4 pacotes: Precifica, site e as duas
configs) sem nenhuma mudança no script.

**Checkpoint da Phase 1**: pacote compila, lint e typecheck passam, `out/index.html`
existe.

## Phase 2 — Foundational

Comandos rodados com Node 24 (`nvm use`); o shell padrão da máquina tem Node 22, e o pnpm
recusa o pacote (`ERR_PNPM_UNSUPPORTED_ENGINE`, `engines.node` `>=24 <25`).

Guias do modern-web-guidance consultados antes das tarefas de tela (versão de skill
`2026_11_26-0b45137d`): `dark-mode`, `dark-mode-toggle`, `typography`,
`visually-stable-font-fallbacks`, `motion`, `accessibility` (skip link, `visually-hidden`,
`:focus-visible`).

### T013 — Testes de conteúdo (falha esperada)

`src/content/derive.test.ts`: filtragem só de `disponivel` com ordem preservada, lista
vazia, `secaoProdutos` nos estados `lista` e `vazia`, e o registro real (Precifica
`nao-publicado`) resultando em `vazia`.

```text
$ pnpm --filter @nativcode/site-web test
 FAIL  src/content/derive.test.ts [ src/content/derive.test.ts ]
Error: Cannot find module './derive' imported from apps/site/web/src/content/derive.test.ts
 Test Files  1 failed (1)
      Tests  no tests
EXIT=1
```

### T014–T016 — Conteúdo e funções derivadas

`src/content/produtos.ts` (tipo `Produto`, `situacao` como união fechada, `url` como
`` `https://${string}` ``, registro inicial do data-model.md), `src/content/site.ts` e
`src/content/derive.ts` (`produtosDisponiveis`, `secaoProdutos`).

```text
$ pnpm --filter @nativcode/site-web test
 Test Files  1 passed (1)
      Tests  5 passed (5)
EXIT=0
```

- **Divergência com data-model.md** (`Site.descricao`): o campo é um texto só, mas os
  contratos pedem dois textos diferentes — a `description` de contracts/seo.md ("A
  NativCode cria produtos digitais simples…") e a descrição do rodapé de contracts/ui.md
  ("Produtos digitais simples para problemas reais."). O campo virou
  `descricao: { busca, rodape }`, com os dois textos exatos (ambos **proposta**).
- `Site.finalidades` guarda os cinco itens do texto de contato de contracts/ui.md
  ("sugestões", "feedback", "dúvidas institucionais", "propostas de parceria",
  "oportunidades").

### T017 — Fonte

Obtida por `npm pack @fontsource-variable/inter@5.3.0` numa pasta temporária, fora do
lockfile e do repositório.

| Item                   | Valor                                                                                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Pacote                 | `@fontsource-variable/inter` 5.3.0, publicado em 2026-07-19T03:50Z, licença `OFL-1.1`                                                         |
| Integridade do tarball | `sha512-OupL48va4JNofb97w6NYeF9S7W/kHNKM0Er8Dem5nqi4jeOLrVJDoE8tZEpnMJmtkvNbB1EIPPwHcdkF6b1oUA==` (igual ao `dist.integrity` do registro npm) |
| Arquivo de origem      | `files/inter-latin-wght-normal.woff2` → `src/app/fonts/InterVariable.woff2`                                                                   |
| Tamanho / SHA-256      | 48 256 bytes / `3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62`                                                             |
| Licença                | `LICENSE` → `src/app/fonts/OFL.txt`, 4 477 bytes / `3b0a5fca3d17942cde889069889dedbbbd075e9b599968c82a95f4d944e9b345`                         |

### T018–T025 — Tokens, documento, marca, botão, cabeçalho, rodapé, ícones e helpers

| Tarefa | Arquivo(s)                                                   | Observação                                                                                                                                                                                                                                                                                                                                        |
| ------ | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T018   | `src/app/globals.css`                                        | Valores brutos `--*-light`/`--*-dark`; tokens com `light-dark()` dentro de `@supports`; sem suporte, fallback por `prefers-color-scheme` e pelo `content` do meta; `color-scheme: light dark` na raiz com os seletores `:has(> head > meta…)`; `@theme inline`; base tipográfica; foco 2 px `accent` + 2 px; rolagem suave só com `no-preference` |
| T019   | `src/app/layout.tsx`, `src/app/page.tsx`                     | `next/font/local` (`display: "swap"`, `weight: "100 900"`, `--font-inter`); `<meta name="color-scheme" content="light dark">` no `<head>`; "Pular para o conteúdo" (classe `visually-hidden`, aparece com foco); `<main id="conteudo">` no layout; `page.tsx` ainda vazio                                                                         |
| T020   | `src/components/icons.tsx`, `src/components/wordmark.tsx`    | Seis SVGs `aria-hidden`, `focusable="false"`                                                                                                                                                                                                                                                                                                      |
| T021   | `src/lib/utils.ts`, `src/components/ui/button.tsx`           | `buttonVariants` (`primary`: `btn`/`btn-ink`; `secondary`: `surface`, borda `line`, `ink`), `min-h-11` (44 px)                                                                                                                                                                                                                                    |
| T022   | `src/components/site-header.tsx`, `src/components/secoes.ts` | Componente client só por `usePathname` (marca → `#conteudo` na `/`, `/` nas demais). Links `<a>` comuns, sem `next/link`, para não haver pré-carregamento depois do carregamento (SC-013)                                                                                                                                                         |
| T023   | `src/components/site-footer.tsx`                             | Registro e `site` por props (padrão: os reais) para os testes de renderização de T030/T048; lista de produtos oculta sem disponíveis; e-mail só quando não `null`; "© {ano do build} NativCode."                                                                                                                                                  |
| T024   | `src/app/icon.svg`, `src/app/apple-icon.png`                 | "n." branco sobre `#4f46e5` (6,29:1); PNG 180 × 180 gerado a partir do SVG com o Chromium do Playwright (script temporário, fora do repositório)                                                                                                                                                                                                  |
| T025   | `e2e/helpers.ts`                                             | `abrir`, `emularTema`, `rolagemHorizontal`, `textoA200`, `verificarAcessibilidade` (WCAG 2.0/2.1/2.2 A/AA)                                                                                                                                                                                                                                        |

Ajustes feitos durante a verificação:

- **Nome da marca** (contracts/ui.md atualizado): o axe acusou `label-content-name-mismatch`
  com o nome "NativCode, início", porque o nome acessível não contém o texto visível
  "nativcode factory." (WCAG 2.5.3, Label in Name). O nome passou a "NativCode factory,
  início".
- **`SECOES` em módulo próprio** (`secoes.ts`): importado de um arquivo `"use client"`, o
  array chegaria ao rodapé (renderizado no servidor) como referência de cliente.
- **Marca sem `cn()`**: com `cn()`, o `tailwind-merge` entrava no JavaScript da página por
  causa do cabeçalho client; depois da troca, nenhum chunk de `out/` contém o código dele.
- **Marca sem `whitespace-nowrap`**: com texto a 200% em 320 px, a página rolava 10 px na
  horizontal; agora "factory." quebra para a linha de baixo.

Verificação do pacote:

```text
$ pnpm exec prettier --check 'apps/site/web/**/*.{ts,tsx,md}' specs/003-nativcode-landing/contracts/ui.md
All files formatted correctly

$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/site-web --force
@nativcode/site-web:test:  Test Files  1 passed (1)
@nativcode/site-web:test:       Tests  5 passed (5)
@nativcode/site-web:build: ✓ Compiled successfully in 3.6s
@nativcode/site-web:build: Route (app)
@nativcode/site-web:build: ┌ ○ /
@nativcode/site-web:build: ├ ○ /_not-found
@nativcode/site-web:build: ├ ○ /apple-icon.png
@nativcode/site-web:build: └ ○ /icon.svg
 Tasks:    4 successful, 4 total
EXIT=0

$ node scripts/check-boundaries.mjs
check-boundaries: 4 pacote(s) verificado(s), nenhuma violação.
EXIT=0
```

Checkpoint no navegador (script Playwright temporário sobre `out/`, Chromium, servidor
estático do próprio pacote; os E2E por história começam em US1):

```text
{"w":320, "tema":"light","bg":"rgb(250, 250, 250)","rolagemH":0,"nomeMarca":"NativCode factory, início","axe":[],"erros":[],"hosts":["127.0.0.1:4179"]}
{"w":320, "tema":"dark", "bg":"rgb(9, 9, 11)",     "rolagemH":0,"nomeMarca":"NativCode factory, início","axe":[],"erros":[],"hosts":["127.0.0.1:4179"]}
{"w":1280,"tema":"light","bg":"rgb(250, 250, 250)","rolagemH":0,"rolagemH200":0,"axe":[],"erros":[],"hosts":["127.0.0.1:4179"]}
{"w":1280,"tema":"dark", "bg":"rgb(9, 9, 11)",     "rolagemH":0,"rolagemH200":0,"axe":[],"erros":[],"hosts":["127.0.0.1:4179"]}
320 px, texto a 200% (depois do ajuste da marca): light {"h":0} dark {"h":0}
```

- Marcos: `HEADER NAV[Principal] MAIN FOOTER NAV[Rodapé]`; primeiro `Tab` em "Pular para o
  conteúdo", visível, contorno `2px` na cor `accent` de cada tema.
- Fonte: `document.fonts` com a Inter carregada; `<link rel="preload" … as="font"
type="font/woff2">` no HTML; um arquivo de fonte.
- Tamanho (gzip) dos recursos de `out/index.html`: JavaScript 175 233 bytes (171,1 KB;
  meta ≤ 190 KB), CSS 3 927 bytes (3,8 KB; meta ≤ 20 KB).

**Checkpoint da Phase 2**: página com cabeçalho, `<main>` vazio e rodapé, nos dois temas
do sistema; testes de conteúdo passando.

## Phase 3 — US1 Conhecer a NativCode

Saída do Playwright lida com `rtk proxy` (o hook do shell resume a saída do `list`
reporter e esconde as linhas por teste).

### T026 — E2E de US1 (falha esperada)

`e2e/us1-conhecer.spec.ts`: hero visível sem rolar (`toBeInViewport({ ratio: 1 })`, um
único `<h1>`, `scrollY` 0); chamada → `#produtos` por clique e por Enter; vitrine
`aria-hidden="true"`, sem focáveis, com "Exemplo", "Precifica", "R$ 1.200,00", "30%" e
"R$ 1.714,29"; "Sobre" com `<h2>`, texto, `<ol>` de quatro `<h3>` na ordem de FR-003 e
numeração "01"–"04" `aria-hidden`; axe.

```text
$ pnpm exec playwright test e2e/us1-conhecer.spec.ts --reporter=list
  ✘   1 [celular] › título, apoio e chamada visíveis sem rolar
  ✘   2 [computador] › título, apoio e chamada visíveis sem rolar
  ✘   3 [celular] › a chamada leva a #produtos por clique
  ✘   4 [computador] › a chamada leva a #produtos por clique
  ✘   5 [celular] › a chamada leva a #produtos pelo teclado (Enter)
  ✘   6 [computador] › a chamada leva a #produtos pelo teclado (Enter)
  ✘   7 [celular] › vitrine decorativa: oculta, sem focáveis, sem link e com o exemplo
  ✘   8 [computador] › vitrine decorativa: oculta, sem focáveis, sem link e com o exemplo
  ✘   9 [celular] › Sobre: título, texto e os quatro pilares na ordem
  ✘  10 [computador] › Sobre: título, texto e os quatro pilares na ordem
  ✓  11 [computador] › acessibilidade (axe)
  ✓  12 [celular] › acessibilidade (axe)
EXIT=1
```

O axe passa já aqui porque a página ainda está vazia.

- **Foco depois da âncora** (tasks.md: "o `Tab` seguinte cai dentro da seção"): nesta
  fase a seção `#produtos` só tem o título, sem nenhum elemento focável, então nenhum
  `Tab` pode cair dentro dela. O teste verifica a regra que vale em qualquer estado: o
  foco vai para o **primeiro elemento focável a partir do início de `#produtos`** (o ponto
  de partida da navegação sequencial passou para a seção, research.md §7). Com o estado
  vazio de US2, esse elemento é o link "Fale com a gente", dentro da seção.

### T027–T029 — Hero, vitrine, "Sobre" e montagem

| Tarefa | Arquivo(s)                                               | Observação                                                                                                                                                                                                                                                                                            |
| ------ | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T027   | `src/components/hero.tsx`, `src/components/showcase.tsx` | Uma coluna até `lg`, duas a partir dele; `<h1>` com `clamp(2.25rem, 1.5rem + 3vw, 3.75rem)` (máximo 1,67 × o mínimo); chamada `<a>` com `buttonVariants({ variant: "primary" })` e seta `aria-hidden`; vitrine `aria-hidden`, `data-vitrine`, resultado na cor do Precifica (`#1e3b30`, texto branco) |
| T028   | `src/components/about.tsx`                               | Faixa `bg-subtle`; `<ol>` a partir de `site.pilares`; numeração `aria-hidden` em `accent-ink`                                                                                                                                                                                                         |
| T029   | `src/app/page.tsx`                                       | Hero → `#produtos` (só o `<h2>` "Nossos produtos", **proposta**) → `#sobre`                                                                                                                                                                                                                           |

Ajustes feitos na verificação:

- **Rolagem horizontal com texto a 200% em 320 px** (271 px): as grades de uma coluna
  usavam a trilha implícita `auto`, que cresce até o conteúdo mínimo. Passaram a
  `grid-cols-1` (`minmax(0, 1fr)`). Restavam 35 px do título "Precifica" na vitrine:
  espaçamento interno menor no celular (`p-3`/`p-4`) e o título pode quebrar. Resultado:
  0 px.
- **Título do hero em três linhas** no computador, contra duas na referência `01`: máximo
  do `clamp()` de 4,5rem para 3,75rem (60 px a 1280 px, duas linhas).
- **Formatação da Phase 2**: o "All files formatted correctly" registrado na Phase 2 veio
  do resumo do hook do shell, não da saída do Prettier. Rodado sem o hook (`rtk proxy`),
  o Prettier apontou `derive.ts`, `produtos.ts`, `derive.test.ts` (quebra de linha de
  tipos união), `contracts/ui.md` (largura da tabela depois da troca do nome da marca),
  `tasks.md` (`[X]` → `[x]` nas tarefas concluídas) e este arquivo. Todos corrigidos com
  `prettier --write`, sem mudança de conteúdo; a partir daqui, as verificações de formato
  usam `rtk proxy pnpm format:check`.

```text
$ pnpm exec playwright test --reporter=list
  ✓   1 [celular] › título, apoio e chamada visíveis sem rolar
  ✓   2 [computador] › título, apoio e chamada visíveis sem rolar
  ✓   3 [computador] › a chamada leva a #produtos por clique
  ✓   4 [celular] › a chamada leva a #produtos por clique
  ✓   5 [computador] › a chamada leva a #produtos pelo teclado (Enter)
  ✓   6 [celular] › a chamada leva a #produtos pelo teclado (Enter)
  ✓   7 [computador] › vitrine decorativa: oculta, sem focáveis, sem link e com o exemplo
  ✓   8 [computador] › Sobre: título, texto e os quatro pilares na ordem
  ✓   9 [computador] › acessibilidade (axe)
  ✓  10 [celular] › vitrine decorativa: oculta, sem focáveis, sem link e com o exemplo
  ✓  11 [celular] › Sobre: título, texto e os quatro pilares na ordem
  ✓  12 [celular] › acessibilidade (axe)
  12 passed (2.2s)
EXIT=0

$ rtk proxy pnpm format:check
Checking formatting...
All matched files use Prettier code style!
EXIT=0

$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/site-web --force
@nativcode/site-web:test:       Tests  5 passed (5)
@nativcode/site-web:build: ✓ Compiled successfully in 4.0s
 Tasks:    4 successful, 4 total
EXIT=0

$ node scripts/check-boundaries.mjs
check-boundaries: 4 pacote(s) verificado(s), nenhuma violação.
```

Fora dos testes (script Playwright temporário), nos dois temas e tamanhos:

```text
{"w":320, "tema":"light","axe":[],"rolagemH":0,"rolagemH200":0}
{"w":320, "tema":"dark", "axe":[],"rolagemH":0,"rolagemH200":0}
{"w":1280,"tema":"light","axe":[],"rolagemH":0,"rolagemH200":0}
{"w":1280,"tema":"dark", "axe":[],"rolagemH":0,"rolagemH200":0}
JavaScript de out/index.html (gzip): 175 222 bytes; CSS: 4 604 bytes
```

**Comparação com as referências** (capturas de página inteira em 320 × 640 e 1280 × 800,
claro e escuro):

| Referência         | Resultado                                                                                                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `01` início claro  | Mesma composição: título em duas linhas, apoio, botão principal escuro; vitrine à direita com painel `accent-soft`, card branco, dois campos e o bloco do preço em destaque; faixa "Sobre" em `subtle` com numeração no acento |
| `02` início escuro | Fundo quase preto, botão principal no acento índigo (`btn` escuro), painel da vitrine `#1e1b4b`; contrastes do research.md §9 confirmados pelo axe                                                                             |
| `03` celular       | Texto e chamada primeiro (chamada em largura total), vitrine abaixo, pilares em uma coluna                                                                                                                                     |

Diferenças intencionais: textos da spec no lugar dos textos das referências (sem
etiqueta "Uma fábrica de possibilidades", sem segundo botão nem "Explorar produtos" no
cabeçalho); vitrine com o Precifica e "Exemplo" (FR-002a); seção de produtos ainda vazia
(US2); no celular, os links do cabeçalho em segunda linha até o menu recolhido de US4.

**Checkpoint da Phase 3**: US1 verificável sozinha (MVP).

## Phase 4 — US2 Conhecer os produtos

Guia do modern-web-guidance consultado antes do card: `card` (card de conteúdo:
`<article>` com mídia, `<header>`, conteúdo e `<footer>` com a ação, nessa ordem).

### T030 — Testes de conteúdo e de renderização (falha esperada)

- `src/content/derive.test.ts`: registro de teste com o Precifica `disponivel` mais dois
  fictícios `indisponivel` e `descontinuado`; `secaoProdutos` devolve `lista` só com o
  Precifica; os outros dois nunca aparecem.
- `src/components/render.test.tsx` (novo, `renderToStaticMarkup`): `Products` com o
  Precifica disponível (`<h3>`, categoria, "Gratuito", descrição, benefício, "Acessar
  Precifica", `href`, cor do ícone; sem o estado vazio; sem o selo quando não gratuito),
  `Products` com o registro real (mensagem, link "Fale com a gente" → `#contato`, nenhum
  card nem link de produto) e `SiteFooter` com e sem disponíveis.

Primeira execução: o Vite 8 (Oxc) não transformou o JSX, porque o `tsconfig.json` usa
`jsx: "preserve"` (quem transforma é o Next.js):

```text
 FAIL  src/components/render.test.tsx [ src/components/render.test.tsx ]
RolldownError: Parse failure: Parse failed with 1 error:
```

`vitest.config.ts` ganhou `oxc: { jsx: { runtime: "automatic" } }` (opção `OxcOptions` de
`vite/dist/node/index.d.ts`, conferida no pacote instalado). Falha esperada a seguir:

```text
$ pnpm --filter @nativcode/site-web test
 FAIL  src/components/render.test.tsx [ src/components/render.test.tsx ]
Error: Cannot find module './products' imported from apps/site/web/src/components/render.test.tsx
 Test Files  1 failed | 1 passed (2)
      Tests  7 passed (7)
EXIT=1
```

Os dois casos novos de `derive.test.ts` já passam: `secaoProdutos` existe desde a T016 e
eles fixam o comportamento para o registro de teste.

### T031 — E2E de US2 no estado real (falha esperada)

`e2e/us2-produtos.spec.ts`: `<h2>` "Nossos produtos", apoio e mensagem do estado vazio com
"Fale com a gente" → `#contato`, sem `<h3>`; nenhum link para `precifica.nativcode.com.br`
e "Precifica" ausente do rodapé; nenhum termo de avaliação, depoimento, números de
usuários ou métricas (FR-004); axe.

```text
$ pnpm exec playwright test e2e/us2-produtos.spec.ts --reporter=list
  ✘  1 [computador] › seção de produtos com título, apoio e estado vazio
  ✘  2 [celular] › seção de produtos com título, apoio e estado vazio
  ✓  3 [celular] › nenhum link para o Precifica na página nem no rodapé
  ✓  4 [computador] › nenhum link para o Precifica na página nem no rodapé
  ✓  5 [computador] › sem avaliações, depoimentos, números de usuários ou métricas (FR-004)
  ✓  6 [celular] › sem avaliações, depoimentos, números de usuários ou métricas (FR-004)
  ✓  7 [celular] › acessibilidade (axe)
  ✓  8 [computador] › acessibilidade (axe)
  2 failed
  6 passed
EXIT=1
```

Os testes de "ausência" (links, FR-004) passam já: são guardas contra regressão, não
dependem de código novo.

### T032–T033 — Card, seção e montagem

| Tarefa | Arquivo(s)                                        | Observação                                                                                                                                                                                                                                                           |
| ------ | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T032   | `src/components/product-card.tsx`                 | `<article id={produto.id}>`: ícone `aria-hidden` na cor do produto; `<header>` com `<h3>`, categoria e selo "Gratuito" (`ok-bg`/`ok-ink`); descrição e benefício; `<footer>` com "Acessar {nome}" em `buttonVariants({ variant: "secondary" })` e seta `aria-hidden` |
| T033   | `src/components/products.tsx`, `src/app/page.tsx` | Estados de `secaoProdutos`; lista em `flex-wrap` com cards de 18rem a 28rem (sem trilhas vazias); estado vazio em painel com a mensagem e "Fale com a gente" como botão secundário                                                                                   |

- **Texto do estado vazio**: o contrato tem a frase "… Enquanto isso, fale com a gente."
  (minúsculo) e o link "Fale com a gente" (maiúsculo). A frase fica inteira, como texto, e
  o link vem logo abaixo, como botão secundário; os dois textos são os do contrato.
- **Destino `#contato`**: a seção de contato entra em US6 (T046); até lá o link aponta
  para um destino que ainda não existe. A verificação de links internos é a T053, depois
  de US6.
- **Precifica**: a ação de acesso ainda não tem o nome acessível "Acessar Precifica, site
  externo"; isso é US3 (T034–T035).

```text
$ pnpm --filter @nativcode/site-web test
 Test Files  2 passed (2)
      Tests  14 passed (14)

$ pnpm exec playwright test --reporter=list
  20 passed (2.6s)
EXIT=0

$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/site-web --force
@nativcode/site-web:test:  Test Files  2 passed (2)
@nativcode/site-web:test:       Tests  14 passed (14)
@nativcode/site-web:build: ✓ Compiled successfully in 3.9s
 Tasks:    4 successful, 4 total
EXIT=0

$ node scripts/check-boundaries.mjs
check-boundaries: 4 pacote(s) verificado(s), nenhuma violação.
```

**Os dois estados no navegador**: o estado `lista` não é publicado, então foi conferido num
build local com `situacao: "disponivel"` no registro (desfeito em seguida com
`git checkout src/content/produtos.ts` e novo build com o registro real). Script
Playwright temporário, seção `#produtos`:

```text
{"tag":"lista","w":320, "tema":"light","axe":[],"rolagemH200":0}
{"tag":"lista","w":320, "tema":"dark", "axe":[],"rolagemH200":0}
{"tag":"lista","w":1280,"tema":"light","axe":[],"rolagemH200":0}
{"tag":"lista","w":1280,"tema":"dark", "axe":[],"rolagemH200":0}
{"tag":"vazia","w":320, "tema":"light","axe":[],"rolagemH200":0}
{"tag":"vazia","w":320, "tema":"dark", "axe":[],"rolagemH200":0}
{"tag":"vazia","w":1280,"tema":"light","axe":[],"rolagemH200":0}
{"tag":"vazia","w":1280,"tema":"dark", "axe":[],"rolagemH200":0}
```

Capturas: com um produto, o card ocupa ~28rem alinhado ao título, sem colunas vazias
(US2, cenário 2; referência `01`, cards); no celular, largura total. No estado vazio, o
painel com a mensagem e o botão.

**Checkpoint da Phase 4**: US1 + US2 funcionando.

## Phase 5 — US3 Acessar um produto

### T034 — Link de acesso (falha esperada)

- `src/content/derive.test.ts`: `linkDeAcesso` com o registro de teste (Precifica
  `disponivel`): `href` igual a `Produto.url`, texto visível "Acessar Precifica", nome
  acessível "Acessar Precifica, site externo", sem `target`, e os mesmos campos para um
  produto fictício.
- `src/components/render.test.tsx`: o card renderizado tem o link para
  `https://precifica.nativcode.com.br` sem `target` e com o nome acessível; a chamada do
  hero aponta para `#produtos` (duas interações até o produto, SC-002).

```text
$ pnpm --filter @nativcode/site-web test
     × leva ao endereço registrado
     × texto visível primeiro e nome acessível que indica outro site
     × abre na mesma aba: sem target
     × usa o nome e o endereço de cada produto
     × o card tem o link com nome acessível 'Acessar Precifica, site externo'
 FAIL  src/content/derive.test.ts > linkDeAcesso > leva ao endereço registrado
TypeError: linkDeAcesso is not a function
 FAIL  src/components/render.test.tsx > Acesso ao produto (US3) > o card tem o link com nome acessível 'Acessar Precifica, site externo'
AssertionError: expected 'Acessar Precifica' to be 'Acessar Precifica , site externo'
 Test Files  2 failed (2)
      Tests  5 failed | 15 passed (20)
EXIT=1
```

### T035 — Implementação

`linkDeAcesso(produto)` em `src/content/derive.ts` devolve `{ href, texto, nomeAcessivel }`
(sem `target`); `product-card.tsx` usa `href`, mostra `texto` e põe `nomeAcessivel` em
`aria-label`.

- **Ajuste do nome acessível**: a primeira versão (texto oculto ", site externo" com a
  classe `visually-hidden`, padrão do guia `card`) passou no Vitest, mas no Chromium o
  nome saiu "Acessar Precifica , site externo", com espaço antes da vírgula (o navegador
  separa o texto do elemento em posição absoluta). O link passou a usar `aria-label`
  com o nome exato; ele começa pelo texto visível (WCAG 2.5.3). A função e os testes
  foram ajustados (`complemento` → `nomeAcessivel`) e voltaram a passar:

```text
$ pnpm --filter @nativcode/site-web test
 Test Files  2 passed (2)
      Tests  20 passed (20)
```

### T036 — E2E de US3

`e2e/us3-acessar.spec.ts`, na rota `/` (`/privacidade/` entra na lista na T052): sem
`<form>`, `<input>`, `<textarea>`, `<select>` nem textos de cadastro, login ou dado
pessoal; nenhum `a[target]`; todo `href` externo começa com `https://`; nenhum link de
termos de uso.

Primeira execução: 8/8 passam, porque a página já cumpre essas regras (são guardas). Para
ver o teste falhar, uma mutação temporária no rodapé (link de privacidade trocado por
`href="http://exemplo.test/termos" target="_blank"`, desfeita com `git checkout` e novo
build):

```text
$ pnpm exec playwright test e2e/us3-acessar.spec.ts --reporter=list   # com a mutação
  ✓  1 [celular] › rota / › sem formulário, campo nem pedido de dado pessoal
  ✓  2 [computador] › rota / › sem formulário, campo nem pedido de dado pessoal
  ✘  3 [celular] › rota / › nenhum link abre em nova aba
  ✘  4 [computador] › rota / › nenhum link abre em nova aba
  ✘  6 [celular] › rota / › todo link externo usa https://
  ✘  5 [computador] › rota / › todo link externo usa https://
  ✘  8 [computador] › rota / › nenhum link para termos de uso (FR-019)
  ✘  7 [celular] › rota / › nenhum link para termos de uso (FR-019)
  6 failed
  2 passed
```

**Acesso no navegador com produto disponível**: build local com o Precifica `disponivel`
(desfeito com `git checkout src/content/produtos.ts` e novo build; `out/index.html` final
tem o estado vazio e nenhum link para o Precifica). O destino externo foi interceptado
(`context.route`), sem nenhuma requisição ao domínio real:

```text
{"w":320, "tema":"light","linksComONome":1,"target":null,"axe":[],"destino":"https://precifica.nativcode.com.br/","abas":1}
{"w":320, "tema":"dark", "linksComONome":1,"target":null,"axe":[],"destino":"https://precifica.nativcode.com.br/","abas":1}
{"w":1280,"tema":"light","linksComONome":1,"target":null,"axe":[],"destino":"https://precifica.nativcode.com.br/","abas":1}
{"w":1280,"tema":"dark", "linksComONome":1,"target":null,"axe":[],"destino":"https://precifica.nativcode.com.br/","abas":1}
```

`linksComONome`: links com o nome exato "Acessar Precifica, site externo"; o caminho foi
"Conheça nossos produtos" → "Acessar Precifica" (duas interações, SC-002), na mesma aba.

Verificação final:

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/site-web --force
@nativcode/site-web:test:  Test Files  2 passed (2)
@nativcode/site-web:test:       Tests  20 passed (20)
@nativcode/site-web:build: ✓ Compiled successfully in 2.0s
 Tasks:    4 successful, 4 total
EXIT=0

$ node scripts/check-boundaries.mjs
check-boundaries: 4 pacote(s) verificado(s), nenhuma violação.

$ pnpm exec playwright test --reporter=list
  28 passed (3.0s)

$ rtk proxy pnpm format:check
All matched files use Prettier code style!
```

**Checkpoint da Phase 5**: US1–US3 funcionando.

## Phase 6 — US4 Navegar pelo celular

Antes da UI: guia `navbar` do Modern Web Guidance (um único `<nav>`, lista
`popover="auto"` com `popovertarget`/`aria-controls`, `is-wide` por medição sem breakpoint,
`setAttribute`/`removeAttribute`, `anchor()` com deslocamento fixo antes, polyfill só sem
suporte nativo e `:is(:popover-open, .\:popover-open)`).

### T037 — E2E de US4 (falha esperada)

`apps/site/web/e2e/us4-celular.spec.ts`, no build anterior ao menu (cabeçalho sempre em
linha):

```text
$ rtk proxy pnpm exec playwright test e2e/us4-celular.spec.ts --reporter=list
  ✘ [celular]    forma do cabeçalho conforme a largura
  ✘ [computador] forma do cabeçalho conforme a largura
  ✘ [celular]    o botão Menu informa o estado do menu (cenário 2)
  ✘ [celular]    escolher uma seção fecha o menu e leva até ela (cenário 2)
  ✘ [celular]    Esc fecha o menu e o foco volta ao botão (cenário 3)
  ✘ [celular]    ordem de foco do contrato, com foco visível ≥ 2 px (cenário 4)
  ✘ [celular]    alvos de toque com pelo menos 44 × 44 px (NFR-007)
  ✘ [celular]    sem rolagem horizontal, também com texto a 200% (cenário 1)
  ✘ [computador] sem rolagem horizontal, também com texto a 200% (cenário 1)
  ✘ [celular]    acessibilidade (axe), com o menu fechado e aberto
  ✘ [celular]    polyfill … é baixado quando o navegador não tem Popover
  ✘ [computador] polyfill … é baixado quando o navegador não tem Popover
  ✘ [celular]    sem JavaScript … o menu recolhido abre pelo popover nativo
  ✘ [computador] sem JavaScript … o menu recolhido abre pelo popover nativo
  14 failed
  3 skipped
  7 passed (2.4m)
EXIT=1
```

Os 7 que já passavam verificam o que a moldura da Phase 2 cumpre: ordem de foco e alvos no
computador, rolagem suave só sem movimento reduzido (`globals.css`), axe no computador e
"polyfill não é baixado com Popover nativo" (vazio enquanto não há polyfill; passa a ter
sentido junto com o teste do caso contrário).

Como o estado "expandido" é lido: o Playwright só lê `aria-expanded`, e com
`popovertarget` o estado vem do navegador. O teste lê a árvore de acessibilidade do
Chromium pelo CDP (`Accessibility.getFullAXTree`), que é o que um leitor de tela recebe.

Ajuste do teste durante a implementação: a primeira versão esperava que, a 1280 px com
texto a 200%, a linha deixasse de caber e o menu recolhesse. Não deixa: marca e links
cabem em 1280 px mesmo a 200%. O teste passou a exigir o menu recolhido só a 320 px e
ganhou outro, só no computador, que estreita a janela para 360 px (menu recolhe) e volta a
1280 px (links em linha): a mudança de forma por medição, sem breakpoint.

### T038–T039 — Menu recolhido e polyfill

- `src/components/site-header.tsx`: botão "Menu" (ícone `aria-hidden` + texto) com
  `popoverTarget`/`popoverTargetAction`/`aria-controls`, seguido da lista
  `#menu-principal` com `popover="auto"`. Um `ResizeObserver` no cabeçalho e na lista mede
  a linha com `is-wide` + `is-measuring`: se cabe, fica `is-wide` e sem o atributo
  `popover`; se não, volta o atributo. Recolhido, só mede de novo quando o cabeçalho
  cresce. Um popover aberto fica na camada superior, fora da linha: a medição tira o
  atributo e, se a forma continuar recolhida, reabre com `showPopover({ source })`.
  Clique num link da lista fecha o popover (`hidePopover()`). Esc, clique fora e
  devolução do foco ficam com o popover nativo.
- Polyfill: `import("@oddbird/popover-polyfill")` só quando
  `!Object.hasOwn(HTMLElement.prototype, "popover")`, num chunk separado (3 797 bytes
  gzip), fora do JS inicial.
- `src/app/globals.css`, fora de camada para vencer os utilitários do Tailwind: lista
  `position: fixed` com `inset-block-start: 4.5rem` antes de
  `anchor(--menu-button bottom)`, `min(80dvw, 20rem)`, altura limitada a `100dvh - 6rem`;
  aberta com `.site-menu:is(:popover-open, .\:popover-open)`; `is-wide` volta a lista ao
  fluxo e esconde o botão; `is-measuring` sem transições; `@supports not
selector(:popover-open)` esconde popovers antes de o polyfill carregar. Recolhido, a
  linha quebra (`flex-wrap`); em linha, `nowrap` e nada encolhe, para a medição valer.

```text
$ rtk proxy pnpm exec playwright test e2e/us4-celular.spec.ts --reporter=list
  4 skipped
  22 passed (4.6s)
EXIT=0
```

Os 4 pulados são por projeto: 3 testes do botão Menu no computador (não há botão) e o de
estreitar a janela no celular.

Conferência no Chromium (build final, script temporário, servidor local; menu aberto no
celular):

```text
light 320  axe [] externos 0 erros [] menu [48, 64, 256, 158] botao [207, 12, 97, 44]
light 1280 axe [] externos 0 erros [] menu [937, 12, 255, 44] botao null
dark 320   axe [] externos 0 erros [] menu [48, 64, 256, 158] botao [207, 12, 97, 44]
dark 1280  axe [] externos 0 erros [] menu [937, 12, 255, 44] botao null
320  CLS 0
1280 CLS 0.001347559690475464
JS inicial gzip: 176025 (orçamento 190 KB)
CSS gzip: 5100
```

A 320 px a lista fica logo abaixo do botão (topo 64 = base do botão 56 + 8) e termina a
16 px da borda direita. O HTML estático vem recolhido e o script troca para a forma em
linha no computador: o deslocamento medido (CLS 0,0013) fica muito abaixo de 0,1.

Verificação final:

```text
$ pnpm lint        → lint=0
$ pnpm typecheck   → tc=0
$ pnpm test        → Tests  20 passed (20)
$ rtk proxy pnpm exec playwright test --reporter=list
  4 skipped
  50 passed (5.8s)
$ rtk proxy pnpm format:check
All matched files use Prettier code style!
$ node scripts/check-boundaries.mjs
check-boundaries: 4 pacote(s) verificado(s), nenhuma violação.
```

**Checkpoint da Phase 6**: todas as histórias P1 (US1–US4) completas.

## Phase 7 — US5 Tema claro ou escuro

Antes da UI: guias `dark-mode-toggle` e `dark-mode` do Modern Web Guidance (dois estados
no cabeçalho, escolha só quando difere do sistema, script inline mínimo antes da primeira
pintura, os dois nomes no HTML com o certo exibido por CSS, sincronização pelo evento
`storage`). Referência 02: botão de ícone com borda à direita dos links; no celular
(referência 03) só o botão Menu fica na linha, então o botão de tema é o último item da
lista: em linha no computador e dentro do menu recolhido (US4, cenário 2; ordem de foco
do contrato: Contato → tema).

### T040 — E2E de US5 (falha esperada)

`apps/site/web/e2e/us5-tema.spec.ts`, no build sem botão nem script de tema:

```text
$ rtk proxy pnpm exec playwright test e2e/us5-tema.spec.ts --reporter=list --timeout=10000
  ✘ [computador] sistema escuro › abre escuro antes de qualquer interação (cenário 1)
  ✘ [celular]    sistema escuro › abre escuro antes de qualquer interação (cenário 1)
  ✘ [computador] sistema escuro › troca para claro, grava a escolha e mantém ao recarregar (cenários 2 e 3)
  ✘ [celular]    sistema escuro › troca para claro, grava a escolha e mantém ao recarregar (cenários 2 e 3)
  ✘ [computador] sistema escuro › armazenamento bloqueado: a troca vale na visita, sem erro (cenário 4)
  ✘ [celular]    sistema escuro › armazenamento bloqueado: a troca vale na visita, sem erro (cenário 4)
  ✘ [computador] sistema escuro › a escolha feita em outra aba é aplicada (evento storage)
  ✘ [celular]    sistema escuro › a escolha feita em outra aba é aplicada (evento storage)
  ✘ [computador] sistema claro › abre claro e a escolha do escuro é gravada
  ✘ [celular]    sistema claro › abre claro e a escolha do escuro é gravada
  ✘ [computador] sistema claro › escolha salva é aplicada antes da primeira pintura
  ✘ [celular]    sistema claro › escolha salva é aplicada antes da primeira pintura
  ✓ [computador] acessibilidade (cenário 5) › axe no tema light
  ✓ [celular]    acessibilidade (cenário 5) › axe no tema light
  ✓ [computador] acessibilidade (cenário 5) › axe no tema dark
  ✓ [celular]    acessibilidade (cenário 5) › axe no tema dark
  12 failed
  4 passed
EXIT=1
```

O axe já passava: os dois temas existem desde a Phase 2 e seguem o sistema. "Abre escuro"
falha no nome do botão, que ainda não existia.

### T041–T042 — Script de tema e botão

- `src/lib/tema.ts`: chave `color-scheme`, `ehTema` e `proximaEscolha(escolhaAtual,
sistema)`, que devolve o tema a gravar ou `null` (remover a chave e seguir o sistema).
  Testes em `src/lib/tema.test.ts` (6), entre eles o caso em que o sistema passou a
  igualar a escolha gravada: a troca vai para o oposto do exibido.
- `src/components/theme-script.ts`: `SCRIPT_TEMA` (lê a chave em `try…catch` e aplica
  `light`/`dark` ao `<html>`) e `hashScriptTema()`. O layout o insere logo depois do meta.
- `src/components/theme-toggle.tsx`: botão com sol e lua `aria-hidden` e os dois nomes do
  contrato em texto oculto; o CSS mostra só o do tema exibido, também sem JavaScript.
  Clique: aplica `proximaEscolha`, grava ou remove a chave (erro de armazenamento
  ignorado: a troca vale na visita). Evento `storage` aplica a escolha de outra aba.

**Desvio do guia (registrado em research.md §5)**: a primeira versão mudava o `content`
do `<meta name="color-scheme">`, como o guia. No E2E, depois de recarregar com a escolha
"claro" e o sistema escuro, o botão mostrava o nome do tema escuro. Diagnóstico no
Chromium (script temporário):

```text
0 {
  meta: [
    '<meta name="color-scheme" content="light">',
    '<meta name="color-scheme" content="light dark">'
  ],
  bg: 'rgb(250, 250, 250)',
  claro: 'none',
  escuro: 'flex'
}
```

O React 19 trata o `<meta>` como elemento elevável ao `<head>` e o reencontra na
hidratação pelo `content`; como o script já o tinha trocado, o React inseriu outro meta
`light dark`, e o seletor do "segue o sistema escuro" passou a valer junto com o da
escolha. A escolha foi para o atributo `data-color-scheme` do `<html>` (o React não mexe
em atributos na hidratação; `suppressHydrationWarning` no `<html>`). O meta fica fixo em
`light dark`, como base para antes do CSS. O E2E passou a ler o atributo, verifica que há
um só meta depois de recarregar, e o teste de "primeira pintura" (o observador de pintura
não registrava no projeto `celular`) foi trocado por um mais direto: com os bundles JS
bloqueados, só o script inline roda e a página abre no tema salvo.

```text
$ rtk proxy pnpm test
      Tests  26 passed (26)

$ rtk proxy pnpm exec playwright test e2e/us5-tema.spec.ts --reporter=list --timeout=15000
  16 passed (3.3s)
EXIT=0
```

### T043 — Hash do script e capturas

O texto de `SCRIPT_TEMA` aparece igual no `out/index.html` gerado, e o hash bate
(teste temporário do Vitest lendo o build, apagado depois):

```text
"noHtml": true,
"hash": "sha256-Qwcfkb1i+N4seE6fYjqTBbZDzSJgD0MCUN1Z1F25Zuk=",
"inline": [
  "try{var t=localStorage.getItem(\"color-scheme\");if( | sha256-Qwcfkb1i+N4seE6fYjqTBbZDzSJgD0MCUN1Z1F25Zuk=",
  "(globalThis[\"TURBOPACK\"] || (globalThis[\"TURBOPACK | sha256-aY0VoD7zHiOZW/DuH1DlroPsQDJfRRBh1P6zIzT5IaM=",
  "(self.__next_f=self.__next_f||[]).push([0]) | sha256-OBTN3RiyCV4Bq7dFqZ5a2pAXjnCcCYeTJMO2I/LYKeo=",
  "self.__next_f.push([1,\"1:\\\"$Sreact.fragment\\\"\\n2:\\ | sha256-V9kF4YFpeq6hLY9JBunjA0BWT2wENwxiwBzHOhdy+G8="
]
```

**Hash para a CSP (`script-src`)**: `'sha256-Qwcfkb1i+N4seE6fYjqTBbZDzSJgD0MCUN1Z1F25Zuk='`.

**Achado para a spec de publicação (NFR-017)**: research.md §5 previa o script de tema
como único inline. O build tem mais três, gerados pelo Next (bootstrap do Turbopack e o
payload RSC em `self.__next_f`), o mesmo em `out/404.html`. O conteúdo deles depende das
páginas e do build, então uma CSP só com o hash do script de tema bloquearia a
hidratação. research.md §5 e contracts/seo.md foram corrigidos; a forma de tratar isso
(hashes gerados no build, ou outra) fica para a spec de publicação.

Capturas e axe no Chromium (build final, script temporário; menu aberto no celular):

```text
1280 sistema dark  escolha null  botao: Usar tema claro (tema atual: escuro) axe [] erros []
1280 sistema light escolha dark  botao: Usar tema claro (tema atual: escuro) axe [] erros []
1280 sistema dark  escolha light botao: Usar tema escuro (tema atual: claro) axe [] erros []
320  sistema dark  escolha null  botao: Usar tema claro (tema atual: escuro) axe [] erros []
320  sistema light escolha dark  botao: Usar tema claro (tema atual: escuro) axe [] erros []
320  sistema dark  escolha light botao: Usar tema escuro (tema atual: claro) axe [] erros []
```

Comparação com a referência `02` (tema escuro, 1280 px): fundo quase preto, superfícies e
bordas discretas, chamada principal no acento índigo, vitrine em moldura índigo escura e
o botão de tema com borda à direita dos links, como na referência. Diferenças são as já
decididas na spec (textos, produto Precifica, sem a seção "em desenvolvimento"). O ícone
mostra o tema exibido (lua no escuro), como o guia recomenda para o controle de dois
estados.

Verificação final:

```text
$ pnpm lint        → lint=0
$ pnpm typecheck   → tc=0
$ pnpm test        → Tests  26 passed (26)
$ rtk proxy pnpm exec playwright test --reporter=list
  4 skipped
  66 passed (6.4s)
$ node scripts/check-boundaries.mjs
check-boundaries: 4 pacote(s) verificado(s), nenhuma violação.
```

**Checkpoint da Phase 7**: tema completo nos dois tamanhos.

## Phase 8 — US6 Entrar em contato

Antes da UI: guia `component-specific-light-dark-theme` do Modern Web Guidance
(`color-scheme: dark` só num elemento com fundo próprio; redefinir as cores herdadas que
usam `light-dark()`; usar uma propriedade `<color>` registrada para "congelar" uma cor
resolvida no ancestral). Referências `01` e `02`: faixa final centralizada, quase preta no
tema claro e um pouco mais clara que o fundo no escuro.

### T044 — Função de contato (falha esperada)

`src/content/derive.test.ts`, bloco `linkDeContato` (4 testes: com e-mail, espaços em
volta, `null`/vazio, conteúdo real com `null`), antes da função existir:

```text
$ rtk proxy pnpm exec vitest run src/content/derive.test.ts
     × com e-mail: link mailto, texto visível e o endereço em texto
     × ignora espaços em volta do endereço
     × sem e-mail (null ou vazio): nada, nem link nem endereço
     × com o conteúdo real (e-mail ainda não informado), não há contato
TypeError: linkDeContato is not a function
      Tests  4 failed | 11 passed (15)
```

### T045 — E2E de US6 (falha esperada)

`e2e/us6-contato.spec.ts` no build da Phase 7 (sem a seção):

```text
$ rtk proxy pnpm exec playwright test e2e/us6-contato.spec.ts --reporter=list --timeout=10000
  ✘ [computador|celular] "Contato" na navegação leva à seção (cenário 1)
  ✘ [computador|celular] a seção diz para que serve o canal (cenário 1)
  ✘ [computador|celular] sem e-mail informado: nenhum link mailto e nenhum endereço (cenário 3)
  ✘ [computador|celular] faixa escura nos dois temas › tema light
  ✘ [computador|celular] faixa escura nos dois temas › tema dark
  10 failed
```

### T046 — Seção "Vamos conversar?"

- `linkDeContato(contato)` em `src/content/derive.ts`: `{ href: "mailto:…", texto:
"Enviar e-mail", endereco }`, ou `null` sem endereço (também vazio ou só espaços). O
  rodapé passou a usar a mesma função.
- `src/components/contact.tsx`: `<section id="contato" aria-labelledby>` com `<h2>`, o
  texto de finalidades do contrato e, só com e-mail, o link (`buttonVariants`
  `secondary`) e o endereço em texto. Sem formulário.
- `globals.css`: `.faixa-escura` com `color-scheme: dark`, `color` e `accent-color`
  redefinidos; fundo `--faixa-fundo` = `light-dark(#0a0a0a, #18181b)`, registrado com
  `@property` (`<color>`) para resolver com o tema da página e não de novo dentro da
  faixa. Sem `light-dark()`, o fallback define `--faixa-fundo` na raiz e os tokens escuros
  na faixa. Sem `@property`, a faixa fica `#18181b` nos dois temas (ainda escura).
- `render.test.tsx`: com e-mail de teste (`contato@exemplo.test`, domínio reservado, nunca
  publicado) aparece `mailto:` e o endereço; sem e-mail, nenhum `mailto:` nem `@`; rodapé
  idem.

Cores medidas no build (Chromium, script temporário; fundo da faixa, texto, texto
secundário, fundo da página):

```text
1280 sistema light escolha —     ["rgb(10, 10, 10)","rgb(250, 250, 250)","rgb(161, 161, 170)","rgb(250, 250, 250)"]
1280 sistema dark  escolha —     ["rgb(24, 24, 27)","rgb(250, 250, 250)","rgb(161, 161, 170)","rgb(9, 9, 11)"]
1280 sistema light escolha dark  ["rgb(24, 24, 27)","rgb(250, 250, 250)","rgb(161, 161, 170)","rgb(9, 9, 11)"]
1280 sistema dark  escolha light ["rgb(10, 10, 10)","rgb(250, 250, 250)","rgb(161, 161, 170)","rgb(250, 250, 250)"]
320  sistema light escolha —     ["rgb(10, 10, 10)","rgb(250, 250, 250)","rgb(161, 161, 170)","rgb(250, 250, 250)"]
```

Contrastes: `#fafafa`/`#0a0a0a` 18,97 e `#a1a1aa`/`#0a0a0a` 7,72 (research.md §9);
`#fafafa`/`#18181b` 16,12 e `#a1a1aa`/`#18181b` 6,63.

```text
$ rtk proxy pnpm test                → Tests  33 passed (33)
$ rtk proxy pnpm exec playwright test e2e/us6-contato.spec.ts --reporter=list
  10 passed (2.6s)
```

### T047 — `verify:release`

`scripts/verify-release.mjs` lê `src/content/` direto (Node 24 remove os tipos), lista as
URLs dos produtos `disponivel` a conferir por HTTPS e as verificações manuais
(quickstart.md §6–7), e falha sem `contato.email` (ou com valor que não parece e-mail).
Sem rede: a resposta HTTPS fica na conferência manual e na spec de publicação.

```text
$ rtk proxy pnpm verify:release
Produtos disponíveis: conferir que cada URL responde por HTTPS:
  (nenhum produto disponível)
...
Publicação bloqueada:
  ✗ contato.email não informado em src/content/site.ts. A publicação fica bloqueada até o responsável informar o e-mail institucional (FR-016; US6, cenário 3). Nenhum endereço deve ser inventado.
[ELIFECYCLE] Command failed with exit code 1.
```

Com o e-mail de teste posto por um instante em `site.ts` (revertido com `git checkout`):
`Nenhum bloqueio automático. Faça as verificações manuais acima.`, `EXIT=0`.

Verificação final:

```text
$ pnpm lint        → lint=0
$ pnpm typecheck   → tc=0
$ pnpm test        → site-web: Tests  33 passed (33); precifica-web: 177 passed (177)
$ pnpm format:check → All matched files use Prettier code style!
$ rtk proxy pnpm exec playwright test --reporter=list
  4 skipped
  76 passed (7.5s)
$ node scripts/check-boundaries.mjs
check-boundaries: 4 pacote(s) verificado(s), nenhuma violação.
```

**Checkpoint da Phase 8**: P2 de tema e contato completas.

## Phase 9 — US7 Incluir novos produtos

Sem mudança de tela nesta fase: os componentes já leem o registro (Phases 4 e 5).

### T048 — Registro de teste com dois produtos (falha esperada)

`src/content/derive.test.ts`, bloco "registro de teste com dois produtos (US7)": o
Precifica `disponivel` e um produto fictício (`ficticio.exemplo.test`, cor `#7c2d12`,
não gratuito), nunca publicado. Ordem do registro na seção e no rodapé; fictício
`indisponivel` some de todas as saídas; `dadosEstruturados` igual ao contrato, `price` só
no gratuito; estado real sem `email` nem `makesOffer`; `email` com contato definido;
`serializarJsonLd` sem `<` e com `JSON.parse` de volta ao mesmo objeto.
`src/components/render.test.tsx`, bloco "Dois produtos (US7)": o fictício renderizado na
seção (com a cor própria) e no rodapé, e ausente dos dois quando `indisponivel`.

```text
$ rtk proxy pnpm exec vitest run
     × indisponivel: some da seção, do rodapé e dos dados estruturados
     × dadosEstruturados segue contracts/seo.md, com price só quando gratuito
     × estado real: sem email nem makesOffer
     × email só quando contato.email existe
     × serializarJsonLd escapa < (nada fecha o <script>) e continua JSON válido
TypeError: dadosEstruturados is not a function
      Tests  5 failed | 36 passed (41)
```

Os testes de renderização já passavam antes de qualquer código novo: os componentes não
precisaram mudar para o segundo produto.

### T049 — `dadosEstruturados`

- `dadosEstruturados(site, registro)` e `serializarJsonLd(dados)` em `src/content/derive.ts`
  (`<` → `\u003c`). A inclusão na página fica para T051.
- **Lacuna do contrato resolvida no registro**: contracts/seo.md fixa
  `applicationCategory: "BusinessApplication"` para o Precifica, mas o `Produto` não tinha
  esse dado. Entrou o campo `categoriaAplicacao` em `src/content/produtos.ts`
  (Precifica: `BusinessApplication`), documentado em data-model.md. Assim um produto novo
  informa a própria categoria sem mudar código.

**SC-008**: para o produto de teste nenhum arquivo fora de `src/content/` mudou além dos
testes:

```text
$ git diff --stat
 apps/site/web/src/components/render.test.tsx | 36 ++++++++++
 apps/site/web/src/content/derive.test.ts     | 99 ++++++++++++++++++++++++++++
 apps/site/web/src/content/derive.ts          | 68 +++++++++++++++++++
 apps/site/web/src/content/produtos.ts        |  5 +-
```

Verificação final:

```text
$ pnpm lint        → lint=0
$ pnpm typecheck   → tc=0
$ pnpm test        → site-web: Tests  41 passed (41); precifica-web: 177 passed (177)
$ pnpm format:check → All matched files use Prettier code style!
$ pnpm build       → build=0
$ rtk proxy pnpm exec playwright test --reporter=list
  4 skipped
  76 passed (7.7s)
$ node scripts/check-boundaries.mjs
check-boundaries: 4 pacote(s) verificado(s), nenhuma violação.
```

**Checkpoint da Phase 9**: todas as histórias completas.

## Final Phase — Busca, privacidade, documentação e encerramento

### T050 — E2E de SEO (falha esperada)

`e2e/seo.spec.ts` (contracts/seo.md), só no projeto `computador` (arquivos e `<head>` não
dependem da largura), no build da Phase 9:

```text
$ rtk proxy pnpm exec playwright test e2e/seo.spec.ts --reporter=list --timeout=10000
  ✘ [computador] <head> de / › título, descrição, idioma e canônica
  ✘ [computador] <head> de / › Open Graph e cartão
  ✘ [computador] <head> de / › a imagem de compartilhamento existe e é PNG
  ✘ [computador] <head> de / › JSON-LD válido, sem email nem makesOffer no estado atual
  ✘ [computador] sitemap.xml só com as rotas da landing
  ✘ [computador] robots.txt exato
  6 failed
  6 skipped
```

### T051 — Metadados, JSON-LD, sitemap, robots e imagem

- `layout.tsx`: `metadataBase`, título com modelo `%s — NativCode`, descrição, Open Graph
  do site e `twitter:card`. `src/app/metadados.ts`: `TITULO` e `metadadosDaRota` (canônica
  e `og:url` por rota; o Next troca `openGraph` inteiro quando a rota o define).
- `page.tsx`: `<script type="application/ld+json">` com
  `serializarJsonLd(dadosEstruturados(site, produtos))`.
- `sitemap.ts` e `robots.ts` com `dynamic = "force-static"`.
- `opengraph-image.png` (1200 × 630, 37.820 bytes): wordmark e slogan em Inter sobre
  `#fafafa`, com uma barra no acento; renderizada com a fonte do próprio repositório no
  Chromium do Playwright (script temporário no scratchpad). Texto alternativo em
  `opengraph-image.alt.txt`.

**Desvio registrado em contracts/seo.md**: o Next acrescenta ao `og:image` um parâmetro de
versão (`https://nativcode.com.br/opengraph-image.png?opengraph-image.1b91o3ix695fo.png`).
O arquivo continua em `/opengraph-image.png`, e o parâmetro muda quando a imagem muda, o
que ajuda as redes a não usar uma cópia velha. O teste compara origem e caminho.

Saídas do build:

```text
$ cat out/robots.txt
User-Agent: *
Allow: /

Sitemap: https://nativcode.com.br/sitemap.xml
$ cat out/sitemap.xml   (resumo)
<loc>https://nativcode.com.br/</loc>              <lastmod>2026-12-03T19:44:28.045Z</lastmod>
<loc>https://nativcode.com.br/privacidade/</loc>  <lastmod>2026-12-03T19:44:28.045Z</lastmod>
JSON-LD em out/index.html:
{"@context":"https://schema.org","@type":"Organization","name":"NativCode","url":"https://nativcode.com.br/","slogan":"Problemas reais. Soluções simples."}

$ rtk proxy pnpm exec playwright test e2e/seo.spec.ts --reporter=list
  6 passed (1.2s)
```

### T052 — Política de privacidade

`src/app/privacidade/page.tsx`, com o conteúdo de contracts/ui.md: a quem se aplica; o que
o site não faz (cadastro, cookies, analytics, rastreamento, conteúdo de outros sites,
recebimento de dados); a escolha de tema guardada no navegador e como apagá-la; produtos
com páginas próprias; dúvidas pelo e-mail (só quando `contato.email` existir); data da
última atualização em `<time>`. Largura de ~65ch (guia `typography`). **Redação
(proposta), pendente de aprovação do responsável (FR-018, T059).**

`seo.spec.ts` ganhou o teste de `/privacidade/` (título `Política de privacidade —
NativCode`, canônica, descrição própria, `og:url`, sem JSON-LD).
`us3-acessar.spec.ts` passou a cobrir `/privacidade/`; a busca por palavras como
"cadastro" ficou só em `/`, porque a política precisa dizer que não há cadastro (a
ausência de `form` e campos vale nas duas rotas).

```text
$ rtk proxy pnpm exec playwright test e2e/seo.spec.ts e2e/us3-acessar.spec.ts --reporter=list
  23 passed (1.5s)
```

### T053 — Privacidade e rede

`e2e/privacidade-e-rede.spec.ts`, em `/` e `/privacidade/`, nos dois projetos: nenhuma
requisição a outra origem; nenhuma requisição depois do carregamento ao rolar, abrir o
menu e trocar o tema; nenhum cookie, `sessionStorage` ou banco IndexedDB, e no
`localStorage` só `color-scheme` depois da troca de tema; todo link da mesma origem
responde 200 e, quando tem `#id`, o HTML do destino tem esse `id`; axe nos dois temas.

```text
$ rtk proxy pnpm exec playwright test e2e/privacidade-e-rede.spec.ts --reporter=list
  20 passed (6.9s)
```

### T054 — Tamanho e Lighthouse (parcial)

Soma dos arquivos referenciados por `out/index.html` (`gzip -9`):

```text
JavaScript
  171848    46814 /_next/static/chunks/05wzilem4pv4y.js
  112594    39390 /_next/static/chunks/0cz1d0mv5g_q7.js
  229284    71589 /_next/static/chunks/15z9l3jqith92.js
   32620     8991 /_next/static/chunks/1gt9h_t21czlo.js
    4926     2051 /_next/static/chunks/31ha_t-_td55a.js
   13990     3533 /_next/static/chunks/382d2w1pt28ni.js
    9974     3936 /_next/static/chunks/turbopack-2u1d16houkiyo.js
TOTAL raw=575236 gzip=176304
CSS
   20581     5339 /_next/static/chunks/1uiwmsi_as-um.css
```

**JavaScript 176.304 bytes gzip: meta ≤ 190 KB (194.560 bytes) atingida.** CSS 5.339
bytes. A fonte (`InterVariable.woff2`, 48.256 bytes, já comprimida) não entra na soma.

**Lighthouse: não executado nesta sessão.** O servidor com gzip (descartável, no
scratchpad, como na spec 002) foi preparado, mas a execução de `npx -y lighthouse@12` foi
negada pelo controle de permissões do agente. Pendência: rodar quickstart.md §5 (3×
celular, 3× computador) com autorização, ou o responsável roda e informa os números. O
plano B da fonte (research.md §8) só se aplica se o resultado pedir.

**Fechamento (2026-12-03)**: o responsável fez as verificações e informou resultado
satisfatório. Os números (notas, LCP, CLS) e a configuração usada não foram informados.

### T055 — Precifica sem alterações (SC-010)

```text
$ git diff --stat 1731bb9 -- apps/precifica | wc -l
       0
$ rtk proxy pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/precifica-web
@nativcode/precifica-web:test:       Tests  177 passed (177)
@nativcode/precifica-web:test:e2e:   118 passed (10.6s)
 Tasks:    5 successful, 5 total
```

### T056 — ADR 0006

Seção "Evidências da implementação (2026-12-03)" acrescentada em "Forma de verificação",
sem mudar a decisão: fronteiras, pipeline do site, Precifica intocado, hash do script de
tema (igual em `/` e `/privacidade/`), o achado dos três scripts inline do Next para a CSP
(contradiz "um único script inline" das implicações de segurança, a resolver na spec de
publicação), tamanhos e o Lighthouse (informado pelo responsável em T054).

```text
$ pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/site-web
@nativcode/site-web:test:       Tests  41 passed (41)
@nativcode/site-web:test:e2e:   11 skipped
@nativcode/site-web:test:e2e:   111 passed (9.5s)
 Tasks:    5 successful, 5 total
Scripts inline executáveis em out/index.html:
  sha256-Qwcfkb1i+N4seE6fYjqTBbZDzSJgD0MCUN1Z1F25Zuk=  tema (o mesmo de T043)
  sha256-aY0VoD7zHiOZW/DuH1DlroPsQDJfRRBh1P6zIzT5IaM=  bootstrap do Turbopack
  sha256-OBTN3RiyCV4Bq7dFqZ5a2pAXjnCcCYeTJMO2I/LYKeo=  self.__next_f (início)
  sha256-676NoRTybTxErlnHwmjTe620VwkFVPCuZvaQHYp2c6U=  payload RSC (muda por página)
```

### T057 — Documentação

- `apps/site/web/README.md`: como rodar e testar, um único teste, conteúdo em
  `src/content/`, como incluir/publicar/retirar um produto, `verify:release`, publicação
  anual por causa do ano no rodapé e build.
- `README.md` da raiz: tabela de aplicações com o site, tarefas do Turborepo, comando de
  E2E do site e estrutura.
- `CLAUDE.md`: estrutura com `apps/site/web`, tarefas declaradas pelos dois pacotes e
  comandos do site.

### T058 — Verificação completa na raiz

```text
$ pnpm format:check → format:check=0
$ pnpm lint         → lint=0
  check-boundaries: 4 pacote(s) verificado(s), nenhuma violação.
  Tasks:    2 successful, 2 total
$ pnpm typecheck    → typecheck=0
$ pnpm test         → test=0
  ℹ tests 12  ℹ pass 12            (scripts/check-boundaries.test.mjs)
  @nativcode/precifica-web:test:       Tests  177 passed (177)
  @nativcode/site-web:test:       Tests  41 passed (41)
$ pnpm build        → build=0  (Tasks:    2 successful, 2 total)
$ pnpm audit --prod
  No known vulnerabilities found
$ pnpm exec turbo run test:e2e --filter=@nativcode/precifica-web --filter=@nativcode/site-web
  @nativcode/precifica-web:test:e2e:   118 passed (18.9s)
  @nativcode/site-web:test:e2e:   11 skipped
  @nativcode/site-web:test:e2e:   111 passed (19.7s)
   Tasks:    4 successful, 4 total
```

Os 11 pulados são os testes de `seo.spec.ts` no projeto `celular` (iguais nos dois) e os
de US4 que só valem num dos projetos.

### T059 — Verificações manuais

Feitas pelo responsável, fora da sessão do agente:

| Verificação                                                      | Situação                   |
| ---------------------------------------------------------------- | -------------------------- |
| VoiceOver (marcos, títulos, botão de tema, "site externo")       | Satisfatória (responsável) |
| Safari/WebKit (popover do menu, tema sem piscar, rolagem)        | Satisfatória (responsável) |
| Zoom real do navegador até 200%                                  | Satisfatória (responsável) |
| Teste de compreensão de 5 s com ≥ 5 pessoas (SC-001)             | Satisfatória (responsável) |
| Revisão dos textos **(proposta)** e da Política (SC-012, FR-018) | Satisfatória (responsável) |

**Resultado (2026-12-03)**: informado pelo responsável como satisfatório em todas as
verificações, sem detalhar dispositivos, versões e participantes. Os textos marcados como
**(proposta)** e a Política de privacidade ficam aprovados.

### T060 — Requisitos → evidência

| Requisito                                   | Evidência                                                                    | Situação                      |
| ------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------- |
| FR-001, FR-002, FR-002a, FR-003             | `us1-conhecer.spec.ts`; capturas contra as referências (Phase 3)             | OK                            |
| FR-004                                      | `us2-produtos.spec.ts` ("sem avaliações, depoimentos…")                      | OK                            |
| FR-005–FR-008                               | `us2-produtos.spec.ts`, `derive.test.ts`, `render.test.tsx`                  | OK                            |
| FR-009                                      | `derive.test.ts` (`linkDeAcesso`), `render.test.tsx`                         | OK                            |
| FR-010–FR-012                               | `us4-celular.spec.ts`, `us1-conhecer.spec.ts`                                | OK                            |
| FR-013–FR-015                               | `us5-tema.spec.ts`, `tema.test.ts`                                           | OK                            |
| FR-016                                      | `us6-contato.spec.ts`, `derive.test.ts`, `render.test.tsx`; `verify:release` | OK; e-mail pendente           |
| FR-017                                      | `render.test.tsx` (rodapé), `privacidade-e-rede.spec.ts` (links)             | OK                            |
| FR-018                                      | `/privacidade/`, `seo.spec.ts`                                               | Aprovada (T059)               |
| FR-019                                      | Sem rota de termos; `us3-acessar.spec.ts`                                    | OK                            |
| FR-020, SC-003                              | `privacidade-e-rede.spec.ts` (links internos), `us3-acessar.spec.ts`         | OK                            |
| FR-021                                      | `seo.spec.ts`                                                                | OK                            |
| NFR-001, NFR-002, SC-005                    | T054                                                                         | OK (responsável)              |
| NFR-003, NFR-019, NFR-020, SC-013           | `privacidade-e-rede.spec.ts`                                                 | OK                            |
| NFR-004, NFR-006, NFR-008, SC-006           | axe em todas as specs E2E, nos dois temas e projetos                         | OK                            |
| NFR-005, NFR-007, NFR-009, NFR-010, NFR-012 | `us4-celular.spec.ts`                                                        | OK; zoom real OK (T059)       |
| NFR-011                                     | Automatizado; revisão manual em T059                                         | OK                            |
| NFR-013, NFR-014                            | plan.md (riscos); sem segredos no código                                     | OK                            |
| NFR-015                                     | `us3-acessar.spec.ts` (sem `target`), `privacidade-e-rede.spec.ts`           | OK                            |
| NFR-016                                     | `pnpm audit --prod`: nenhuma vulnerabilidade                                 | OK                            |
| NFR-017                                     | Hash do tema e scripts do Next registrados (ADR 0006)                        | Spec de publicação            |
| NFR-018                                     | `us3-acessar.spec.ts`                                                        | OK                            |
| NFR-021, SC-007, SC-009                     | Pipeline isolado por `--filter`; exportação estática; `check-boundaries`     | OK; publicação fora do escopo |
| NFR-022, SC-008                             | Conteúdo em `src/content/`; Phase 9 (só o registro muda)                     | OK                            |
| SC-001                                      | T059                                                                         | OK (responsável)              |
| SC-002                                      | `render.test.tsx`, `us1-conhecer.spec.ts`                                    | OK                            |
| SC-004                                      | E2E nos projetos `celular` e `computador`                                    | OK (Chromium; Safari em T059) |
| SC-010                                      | T055                                                                         | OK                            |
| SC-011                                      | Capturas nos dois temas (Phases 3, 7, 8)                                     | OK                            |
| SC-012                                      | T059                                                                         | OK (responsável)              |

#### Definition of Done (Constitution)

| Item                                          | Situação                                                                         |
| --------------------------------------------- | -------------------------------------------------------------------------------- |
| Dor principal resolvida e critérios atendidos | Sim (SC-001, SC-005 e SC-012 informados pelo responsável)                        |
| Escopo mínimo e dependências justificadas     | Sim (plan.md; uma dependência de produção nova, ADR 0006)                        |
| Identidade própria, responsivo e acessível    | Sim (axe no Chromium em 320 e 1280 px e dois temas; VoiceOver e Safari, T059)    |
| Regras críticas e casos limite testados       | Sim (41 Vitest, 111 E2E)                                                         |
| Lint, typecheck, testes e build               | Sim (T058)                                                                       |
| Controles de segurança aplicáveis             | Sim (audit, sem requisições externas, sem dados); CSP/HSTS na spec de publicação |
| Dados, credenciais e dependências isolados    | Sim: sem dados nem credenciais; pacote isolado (`check-boundaries`)              |
| ADRs e instruções de execução                 | Sim (ADR 0006 com evidências; READMEs; CLAUDE.md)                                |
| Publicação e rollback independentes           | **N/A nesta spec**: publicar está fora do escopo; fica para a spec de publicação |
| Métricas mínimas e hipótese comercial         | Hipótese na spec; **métricas N/A** aqui; spec de métricas antes da publicação    |
| Smoke test em produção                        | **N/A**: não há publicação nesta spec                                            |

#### Pendências

1. **E-mail de contato** em `src/content/site.ts`; até lá `verify:release` bloqueia.
2. **Publicação do Precifica**: o site só o lista quando ele estiver `disponivel`.
3. **Spec de CI** (merge na `main`, ADR 0002).
4. **Spec de métricas** que respeite a privacidade (Constitution, DoD).
5. **Spec de publicação**: domínio, HTTPS, cabeçalhos (CSP com os hashes dos scripts
   inline do Next, além do de tema), rollback e smoke test.

## Ajustes pós-encerramento: auditoria de SEO (2026-12-03)

Auditoria local depois do merge (PR #3), no build de produção: script temporário com o
Chromium do Playwright em `/`, `/privacidade/` e um endereço inexistente (título,
descrição, canônica, `robots`, Open Graph, cartão do Twitter, `h1` e hierarquia, `alt`,
texto dos links, JSON-LD). A página inicial estava completa. Dois problemas:

1. `/privacidade/` sem `og:image` e `twitter:image`: o `openGraph` da rota substitui o do
   layout inteiro (merge raso, documentação do Next instalado), e a imagem do arquivo
   `src/app/opengraph-image.png` se perdia. O contrato pede "mesmos OG de site".
2. Página 404 padrão do Next, em inglês (`404: This page could not be found.`), com três
   `<title>` e a descrição da página inicial.

Contratos atualizados antes do código: contracts/ui.md, "Página não encontrada (404)", e
contracts/seo.md (imagens da Política e `<head>` da 404). Tarefas T061–T064 em tasks.md.

### T061 — Testes (falha esperada)

`seo.spec.ts`: imagem da Política igual à de `/` (`og:image`, `og:image:alt`,
`twitter:image`); 404 com status 404, um único `<title>` "Página não encontrada —
NativCode", `noindex`, sem canônica, descrição própria, `<h1>` e link "Voltar para o
início". `privacidade-e-rede.spec.ts`: axe na 404 nos dois temas.

```text
$ rtk proxy pnpm exec playwright test e2e/seo.spec.ts e2e/privacidade-e-rede.spec.ts -g "404|mesma imagem" --reporter=list
  ✓ [computador] página 404: axe sem violações nos dois temas
  ✓ [celular]    página 404: axe sem violações nos dois temas
  ✘ [computador] /privacidade/ usa a mesma imagem de compartilhamento de /   (meta ausente)
  ✘ [computador] página 404 em português, sem indexação
    Expected: 1
    Received: 3
  2 failed
  2 passed
```

### T062 — Imagem de compartilhamento na Política

`privacidade/page.tsx` passou a `generateMetadata(_, parent)` e repassa
`(await parent).openGraph.images` a `metadadosDaRota` (novo parâmetro `imagens`), como na
documentação do Next. O cartão do Twitter herdou a imagem junto:

```text
$ grep -oE '<meta (property|name)="(og|twitter):image"[^>]*>' out/privacidade/index.html
<meta property="og:image" content="https://nativcode.com.br/opengraph-image.png?opengraph-image.1b91o3ix695fo.png"/>
<meta name="twitter:image" content="https://nativcode.com.br/opengraph-image.png?opengraph-image.1b91o3ix695fo.png"/>
```

### T063 — Página 404

`src/app/not-found.tsx`: `<h1>` "Página não encontrada", texto "O endereço pode ter mudado
ou não existir mais." **(proposta)** e link "Voltar para o início" com aparência de botão
principal; `metadata` com título e descrição próprios. Cabeçalho e rodapé vêm do layout.
Conferida por captura em 1280 px (claro) e 320 px (escuro).

```text
$ grep -oE '<title>[^<]*</title>|<meta name="(robots|description)"[^>]*>|<link rel="canonical"[^>]*>' out/404.html
<meta name="robots" content="noindex"/>
<title>Página não encontrada — NativCode</title>
<meta name="description" content="O endereço procurado não existe no site da NativCode."/>

$ rtk proxy pnpm exec playwright test e2e/seo.spec.ts e2e/privacidade-e-rede.spec.ts -g "404|mesma imagem" --reporter=list
  4 passed (1.5s)
```

### T064 — Verificação completa

```text
$ pnpm format:check → 0    $ pnpm lint → 0    $ pnpm typecheck → 0    $ pnpm test → 0
$ pnpm exec turbo run test build test:e2e --filter=@nativcode/site-web
@nativcode/site-web:test:       Tests  41 passed (41)
@nativcode/site-web:test:e2e:   13 skipped
@nativcode/site-web:test:e2e:   115 passed (10.8s)
 Tasks:    3 successful, 3 total
$ node scripts/check-boundaries.mjs
check-boundaries: 4 pacote(s) verificado(s), nenhuma violação.
```

Fica para depois de publicar: indexação, Search Console, HTTPS e redirecionamentos,
Lighthouse no domínio e prévias reais de compartilhamento (spec de publicação).
