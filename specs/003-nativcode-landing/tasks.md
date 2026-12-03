---
description: "Tasks — 003 Landing page institucional da NativCode"
---

# Tasks: Landing page institucional da NativCode

**Input**: `specs/003-nativcode-landing/` (spec.md, plan.md, research.md, data-model.md,
contracts/, quickstart.md, references/)

**Prerequisites**: spec com 5 clarificações e plan.md aprovados. Branch
`003-nativcode-landing`, criada a partir de `1731bb9` (spec 002). Merge na `main` só depois
da 002 e da spec de CI integradas (ADR 0002). Publicação só depois do e-mail de contato, da
revisão de conteúdo e da spec de métricas.

**Tests**: pedidos pela spec (SC-002 a SC-013) e pelo plano ("Testing"). As funções de
conteúdo (Vitest) são escritas **antes** da implementação e devem falhar primeiro; cada
história tem seu E2E (Playwright + axe), também escrito antes e visto falhando.

**Organization**: a base (pacote, tokens, fonte, conteúdo, cabeçalho e rodapé sem menu)
fica nas Phases 1–2. Cada história acrescenta a parte que entrega o seu valor e o seu
teste. Ordem: P1 (US1, US2, US3, US4) e depois P2 (US5, US6, US7).

**Evidência**: toda saída de comando vai para `specs/003-nativcode-landing/validation.md`,
criado em T001. Nenhuma tarefa é marcada `[x]` sem a evidência registrada ali.

**Interface web** (CLAUDE.md): antes de cada tarefa que cria ou altera tela, consulte a
skill `modern-web-guidance` e aplique o que se encaixar. Guias já levantados: research.md
§5–§9. Referência visual: `specs/003-nativcode-landing/references/01`–`04`.

**Textos**: os do contracts/ui.md, exatamente; os marcados **(proposta)** entram como
estão e só são trocados após a revisão de conteúdo (T059).

**Versões**: as do plan.md ("Primary Dependencies"), reconferidas na instalação com a regra
das 24 h (ADR 0003). Se uma versão mudar, registre o motivo em `validation.md`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: User Story da spec.md (US1–US7)

## Path Conventions

App em `apps/site/web/`. Conteúdo em `apps/site/web/src/content/`, componentes em
`apps/site/web/src/components/`, rotas em `apps/site/web/src/app/`, E2E em
`apps/site/web/e2e/`.

---

## Phase 1: Setup

**Purpose**: pacote criado, dependências instaladas sob a política da fábrica e build vazio
passando

- [x] T001 Criar `specs/003-nativcode-landing/validation.md` com cabeçalho (data, branch, commit base `1731bb9`, versões de Node e pnpm) e uma seção por fase
- [x] T002 Ler a documentação empacotada antes de configurar (`node_modules/turbo/docs`, conforme AGENTS.md, e `next/dist/docs`: static exports, metadata `sitemap`/`robots`/`opengraph-image`/`app-icons`, `next/font/local`); registrar em `validation.md` as páginas lidas e qualquer divergência com research.md §2, §8 e §10
- [x] T003 Escrever `docs/adr/0006-institutional-site.md` como **Aceito** (2026-12-03, aprovado pelo responsável na análise) com localização `apps/site/web` (exceção de nomenclatura a `apps/<produto>/web`), script de tema inline e hash na CSP, preferência de tema no navegador, fonte auto-hospedada e polyfill condicional; atualizar `docs/adr/README.md`; nada em `apps/site/` é criado antes desta tarefa
- [x] T004 Criar `apps/site/web/package.json` (`@nativcode/site-web`, `private`, `type: module`, `engines.node` igual ao Precifica) com scripts `dev`, `build`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `test:e2e` (`playwright test`), `verify:release` (`node scripts/verify-release.mjs`) e `clean`
- [x] T005 Instalar as dependências do plan.md com `pnpm --filter @nativcode/site-web add` (prod e `-D`, versões exatas); registrar em `validation.md` a saída, `pnpm --filter @nativcode/site-web ls --depth 0` e qualquer build script pedido (tratar conforme ADR 0003 antes de seguir)
- [x] T006 [P] Criar `apps/site/web/tsconfig.json` igual ao do Precifica (base da fundação + `DOM`, `Bundler`, `jsx: preserve`, plugin `next`, `include` de `src`, `e2e`, `scripts` e configs)
- [x] T007 [P] Criar `apps/site/web/next.config.ts` com `output: 'export'`, `images: { unoptimized: true }`, `reactStrictMode: true` e `trailingSlash: true` (research.md §2)
- [x] T008 [P] Criar `apps/site/web/eslint.config.mjs` (base da fundação + `eslint-plugin-react-hooks`; `ignores` de `.next/**`, `out/**`, `next-env.d.ts`, `playwright-report/**`, `test-results/**`)
- [x] T009 [P] Criar `apps/site/web/postcss.config.mjs` (`@tailwindcss/postcss`) e `apps/site/web/vitest.config.ts` (ambiente `node`, `include: ['src/**/*.test.{ts,tsx}']`)
- [x] T010 [P] Criar `apps/site/web/turbo.json` como o do Precifica (`extends: ["//"]`, outputs `.next/**`, `!.next/cache/**`, `out/**`, tarefa `test:e2e` com `dependsOn: ["build"]` e `cache: false`)
- [x] T011 [P] Copiar e adaptar `apps/precifica/web/e2e/serve-static.mjs` para `apps/site/web/e2e/serve-static.mjs` e criar `apps/site/web/playwright.config.ts` (Chromium; projetos `celular` 320 × 640 e `computador` 1280 × 800; servidor estático de `out/` em porta própria)
- [x] T012 Criar `apps/site/web/src/app/layout.tsx` e `apps/site/web/src/app/page.tsx` mínimos e `apps/site/web/src/app/globals.css` com `@import "tailwindcss"`; rodar `pnpm exec turbo run lint typecheck test build --filter=@nativcode/site-web` e `node scripts/check-boundaries.mjs`, registrando a saída (a aplicação `site` deve ser reconhecida pelo verificador sem mudanças)

**Checkpoint**: pacote compila, lint e typecheck passam, `out/index.html` existe.

---

## Phase 2: Foundational

**Purpose**: identidade, conteúdo e moldura (cabeçalho e rodapé) que todas as histórias
usam

**⚠️ CRITICAL**: nenhuma história começa antes desta fase

### Testes de conteúdo (escrever primeiro, ver falhar)

- [x] T013 Escrever `apps/site/web/src/content/derive.test.ts` cobrindo `produtosDisponiveis` e `secaoProdutos` (data-model.md, "Funções derivadas"): só `disponivel` passa, ordem preservada, `{ estado: "vazia" }` sem disponíveis, e o registro real com o Precifica `nao-publicado` (data-model.md `Produto.situacao`) resulta em `vazia`; rodar e registrar a falha

### Implementação

- [x] T014 Criar `apps/site/web/src/content/produtos.ts` com o tipo `Produto` e o registro inicial do data-model.md (campos `Produto.id`, `Produto.nome`, `Produto.categoria`, `Produto.descricao`, `Produto.beneficio`, `Produto.gratuito`, `Produto.url`, `Produto.situacao`, `Produto.identidade` conforme data-model.md; `url` tipado como `` `https://${string}` `` e `situacao` como união fechada)
- [x] T015 [P] Criar `apps/site/web/src/content/site.ts` com `Site.url`, `Site.nome`, `Site.slogan`, `Site.descricao`, `Site.contato` (`email: null`), `Site.pilares` (`Pilar.titulo`, `Pilar.descricao`, textos exatos de FR-003) e `Site.finalidades` (data-model.md)
- [x] T016 Implementar `produtosDisponiveis` e `secaoProdutos` em `apps/site/web/src/content/derive.ts` até T013 passar
- [x] T017 [P] Copiar o `woff2` latino variável de `@fontsource-variable/inter` 5.3.0 e a licença OFL para `apps/site/web/src/app/fonts/` (obtido por `pnpm dlx`/`npm pack` fora do lockfile ou download do pacote publicado; registrar origem, versão, tamanho e SHA-256 em `validation.md`) (research.md §8)
- [x] T018 Escrever os tokens de research.md §9 em `apps/site/web/src/app/globals.css`: valores brutos claro/escuro, tokens com `light-dark()` e fallback por `prefers-color-scheme` (`:root { color-scheme: light dark }` e os seletores `:has(> head > meta[name="color-scheme"][content=…])`), `@theme` do Tailwind apontando para os tokens, base tipográfica (`line-height` 1.5, `font-size-adjust: from-font`, `text-wrap` em títulos e parágrafos, `overflow-wrap: break-word`), foco visível (2 px `accent`, afastamento 2 px) e `scroll-behavior: smooth` só com `prefers-reduced-motion: no-preference` (research.md §5, §7–§9; guias `dark-mode`, `typography`, `motion`)
- [x] T019 Carregar a fonte com `next/font/local` (`display: "swap"`) e montar o documento em `apps/site/web/src/app/layout.tsx`: `<html lang="pt-BR">`, `<meta name="color-scheme" content="light dark">` no `<head>` (o script de tema entra em US5), link "Pular para o conteúdo" → `#conteudo`, `<main id="conteudo">`, cabeçalho e rodapé (contracts/ui.md, "Documento")
- [x] T020 [P] Criar `apps/site/web/src/components/icons.tsx` com SVGs inline `aria-hidden` (seta externa, seta para baixo, menu, sol, lua, etiqueta de preço) e o wordmark "nativcode factory." em `apps/site/web/src/components/wordmark.tsx` (research.md §9, "Marca")
- [x] T021 [P] Criar `apps/site/web/src/lib/utils.ts` (`cn` com `clsx` + `tailwind-merge`) e `apps/site/web/src/components/ui/button.tsx` no padrão shadcn/ui escrito à mão, como no Precifica (ADR 0005): `buttonVariants` com `cva`, variantes `primary` (`btn`/`btn-ink`) e `secondary` (`surface`, borda `line`), altura mínima de 44 px e foco visível; `buttonVariants()` também estiliza links (contracts/ui.md, "Visual"; Constitution VI)
- [x] T022 Criar `apps/site/web/src/components/site-header.tsx` na forma larga, ainda sem menu recolhido nem tema: marca (nome "NativCode factory, início", WCAG 2.5.3; ver validation.md) e `<nav aria-label="Principal">` com Produtos, Sobre, Contato (contracts/ui.md, "Cabeçalho")
- [x] T023 [P] Criar `apps/site/web/src/components/site-footer.tsx` (contracts/ui.md, "Rodapé"): wordmark, descrição, `<nav aria-label="Rodapé">` com as seções e `/privacidade/`, lista de produtos a partir de `produtosDisponiveis` (oculta quando vazia), e-mail só quando `Site.contato` (data-model.md `Site.contato`) não for `null`, "© {ano do build} NativCode." (research.md §13)
- [x] T024 [P] Criar `apps/site/web/src/app/icon.svg` e `apps/site/web/src/app/apple-icon.png` ("n." no acento, research.md §9)
- [x] T025 Criar `apps/site/web/e2e/helpers.ts` (abrir a página, emular `colorScheme`, medir rolagem horizontal, aplicar texto a 200%, rodar axe com WCAG 2.x A/AA) a partir dos helpers do Precifica

**Checkpoint**: página com cabeçalho, `<main>` vazio e rodapé, nos dois temas do sistema;
testes de conteúdo passando.

---

## Phase 3: User Story 1 - Conhecer a NativCode (Priority: P1) 🎯 MVP

**Goal**: o visitante entende o que é a NativCode e encontra a chamada para os produtos.

**Independent Test**: sem rolar, título, apoio e chamada visíveis; a chamada leva a
`#produtos`; a seção "Sobre" mostra os quatro pilares.

- [x] T026 [US1] Escrever `apps/site/web/e2e/us1-conhecer.spec.ts`: textos exatos do hero (contracts/ui.md, "Seção principal") visíveis sem rolar nos dois tamanhos; um único `<h1>`; "Conheça nossos produtos" leva a `#produtos` (por clique e por Enter) e o `Tab` seguinte cai dentro da seção (research.md §7); vitrine com `aria-hidden="true"`, sem elementos focáveis e com "R$ 1.714,29"; "Sobre" com o `<h2>`, o texto e os quatro pilares em `<h3>` na ordem de FR-003; axe sem violações; rodar e registrar a falha
- [x] T027 [P] [US1] Criar `apps/site/web/src/components/hero.tsx` (duas colunas no computador, empilhado no celular; título com `clamp()` em `rem` + `vw`, máximo ≤ 2,5 × mínimo) e `apps/site/web/src/components/showcase.tsx` (cartão "Exemplo" com a identidade do Precifica e os valores de research.md §4, `aria-hidden`, sem link) (FR-002, FR-002a; referência `01`); a chamada usa `buttonVariants({ variant: "primary" })` em `<a>`
- [x] T028 [P] [US1] Criar `apps/site/web/src/components/about.tsx`: faixa `subtle`, `<h2>`, texto e `<ol>` de pilares a partir de `Site.pilares` (data-model.md `Pilar.titulo`, `Pilar.descricao`) com numeração "01"–"04" `aria-hidden` (contracts/ui.md, "Sobre"; referência `01`, faixa de valores)
- [x] T029 [US1] Montar hero e "Sobre" em `apps/site/web/src/app/page.tsx` (com a seção `#produtos` ainda só com o título, preenchida em US2) até T026 passar; conferir capturas de tela contra as referências `01`–`03` e registrar em `validation.md`

**Checkpoint**: US1 verificável sozinha (MVP).

---

## Phase 4: User Story 2 - Conhecer os produtos (Priority: P1)

**Goal**: a seção de produtos mostra só o que está disponível e trata o estado vazio.

**Independent Test**: com o registro real (Precifica `nao-publicado`), a seção mostra a
mensagem de "a caminho" sem link de produto; com dados de teste, o card aparece completo.

- [x] T030 [US2] Ampliar `apps/site/web/src/content/derive.test.ts` com um registro de teste em que o Precifica está `disponivel`: `secaoProdutos` devolve `lista` com um item; produtos `indisponivel` e `descontinuado` (data-model.md `Produto.situacao`) nunca aparecem; e criar `apps/site/web/src/components/render.test.tsx`, que renderiza `Products` e `SiteFooter` com esse registro por `renderToStaticMarkup` (`react-dom/server`) e verifica o card completo (contracts/ui.md, "Produtos") e o produto no rodapé; rodar e registrar a falha
- [x] T031 [US2] Escrever `apps/site/web/e2e/us2-produtos.spec.ts` para o estado real: `<h2>` da seção, mensagem de estado vazio e link "Fale com a gente" → `#contato` (contracts/ui.md, "Produtos"); nenhum link para `precifica.nativcode.com.br` em toda a página e no rodapé; nenhuma ocorrência de avaliações, depoimentos ou números de usuários (FR-004); rodar e registrar a falha
- [x] T032 [P] [US2] Criar `apps/site/web/src/components/product-card.tsx`: ícone na cor de `Produto.identidade`, `<h3>` com `Produto.nome`, `Produto.categoria`, selo "Gratuito" quando `Produto.gratuito`, `Produto.descricao`, `Produto.beneficio` e o link de acesso com `buttonVariants` (data-model.md `Produto.*`; contracts/ui.md, "Produtos"; referência `01`, cards)
- [x] T033 [US2] Criar `apps/site/web/src/components/products.tsx` (estados `lista` e `vazia` de `secaoProdutos`; grade que se ajusta sem colunas vazias com um produto só) e usá-la em `apps/site/web/src/app/page.tsx` até T031 passar

**Checkpoint**: US1 + US2 funcionando.

---

## Phase 5: User Story 3 - Acessar um produto (Priority: P1)

**Goal**: o link de cada produto disponível leva ao endereço correto, com nome acessível
claro e sem cadastro.

**Independent Test**: com um produto disponível nos dados de teste, o link tem o destino
exato, o nome "Acessar {nome}, site externo" e abre na mesma aba.

- [x] T034 [US3] Ampliar `apps/site/web/src/content/derive.test.ts` com a função que monta o link de acesso (`href` = `Produto.url`, nome acessível, sem `target`; data-model.md `Produto.url`, `Produto.nome`) e testá-la com o registro de teste; em `apps/site/web/src/components/render.test.tsx`, verificar que o card renderizado tem esse link e que a chamada do hero aponta para `#produtos` (duas interações até o produto, SC-002); rodar e registrar a falha
- [x] T035 [US3] Implementar a função em `apps/site/web/src/content/derive.ts` e usá-la em `apps/site/web/src/components/product-card.tsx` (texto visível "Acessar {nome}" primeiro, research.md §12) até T034 passar
- [x] T036 [US3] Escrever `apps/site/web/e2e/us3-acessar.spec.ts`: a página não tem `<form>`, `<input>` nem pedido de dado pessoal; nenhum link usa `target="_blank"`; todo `href` externo começa com `https://` (FR-020, NFR-015); nenhum link para termos de uso (FR-019); rodar e registrar a falha

**Checkpoint**: US1–US3 funcionando.

---

## Phase 6: User Story 4 - Navegar pelo celular (Priority: P1)

**Goal**: navegação completa em telas estreitas, por toque e teclado, sem rolagem
horizontal.

**Independent Test**: em 320 px, o menu abre, leva às seções, fecha com Esc e devolve o
foco; a página inteira percorrida só por teclado.

- [x] T037 [US4] Escrever `apps/site/web/e2e/us4-celular.spec.ts`: em 320 px o botão "Menu" aparece e os links ficam recolhidos; o botão informa o estado do menu (expandido/recolhido) a tecnologias assistivas; abrir, escolher "Sobre" fecha o menu e chega a `#sobre`; Esc fecha e o foco volta ao botão; em 1280 px os links ficam visíveis e não há botão "Menu"; ordem de foco do contrato (contracts/ui.md, "Cabeçalho"); foco visível ≥ 2 px; alvos ≥ 44 × 44 px; sem rolagem horizontal nos dois tamanhos e com texto a 200%; com `javaScriptEnabled: false`, conteúdo e links de seção funcionam e o menu recolhido abre pelo popover nativo (spec, Edge Cases); com `reducedMotion: "reduce"`, `scroll-behavior` do `<html>` é `auto`, e sem a preferência é `smooth` (NFR-009); axe; rodar e registrar a falha
- [x] T038 [US4] Implementar o menu recolhido em `apps/site/web/src/components/site-header.tsx` (componente client): botão "Menu" com `popovertarget`/`aria-controls`, lista `popover="auto"`, medida da linha com `ResizeObserver` e classe `is-wide` sem breakpoint fixo, remoção/reposição do atributo `popover` com `setAttribute`/`removeAttribute`, fechamento ao escolher um link, posicionamento com `anchor()` precedido de deslocamento fixo (research.md §6; guia `navbar`)
- [x] T039 [US4] Carregar `@oddbird/popover-polyfill` por import dinâmico só quando `HTMLElement.prototype` não tem `popover`, e combinar `:popover-open` com `.\:popover-open` nos estilos de `apps/site/web/src/app/globals.css` (research.md §6) até T037 passar

**Checkpoint**: todas as histórias P1 completas.

---

## Phase 7: User Story 5 - Escolher tema claro ou escuro (Priority: P2)

**Goal**: o tema segue o sistema, pode ser trocado e a escolha persiste no navegador.

**Independent Test**: sistema escuro abre escuro; troca para claro; recarga mantém;
armazenamento bloqueado não quebra.

- [x] T040 [US5] Escrever `apps/site/web/e2e/us5-tema.spec.ts`: com `colorScheme: "dark"` a página abre escura antes de qualquer interação (cor de fundo do `<body>` no primeiro `load`); o botão tem o nome "Usar tema claro (tema atual: escuro)" e, após o clique, "Usar tema escuro (tema atual: claro)"; a chave `color-scheme` (data-model.md, "Preferência de tema") é gravada quando o alvo difere do sistema e removida quando coincide; recarga mantém; com `localStorage` lançando erro (script de inicialização), a troca funciona e nenhum erro aparece no console da página além do esperado; axe sem violações nos dois temas; rodar e registrar a falha
- [x] T041 [US5] Criar `apps/site/web/src/components/theme-script.ts` com o texto do script inline (lê `localStorage["color-scheme"]` em `try…catch` e aplica ao atributo `data-color-scheme` do `<html>`; ajuste da T042) e o cálculo do SHA-256 dele; inserir o script logo depois do meta em `apps/site/web/src/app/layout.tsx` (research.md §5; data-model.md, "Preferência de tema": chave `color-scheme`, valores `light`/`dark`)
- [x] T042 [US5] Criar `apps/site/web/src/components/theme-toggle.tsx` (client) com o modelo de dois estados de research.md §5 (grava ou remove a chave conforme data-model.md, "Preferência de tema"), sincronização pelo evento `storage`, os dois nomes acessíveis no HTML e o certo exibido por CSS (guia `dark-mode-toggle`), e usá-lo em `apps/site/web/src/components/site-header.tsx` até T040 passar
- [x] T043 [US5] Registrar em `validation.md` o hash SHA-256 do script de tema gerado no build (para a CSP da spec de publicação) e conferir capturas de tela do tema escuro contra a referência `02`

**Checkpoint**: tema completo nos dois tamanhos.

---

## Phase 8: User Story 6 - Entrar em contato (Priority: P2)

**Goal**: seção "Vamos conversar?" com o canal institucional, sem formulário; publicação
bloqueada sem e-mail.

**Independent Test**: "Contato" leva à seção; sem e-mail não há link nem endereço e
`verify:release` falha; com e-mail de teste, o link `mailto:` aparece.

- [x] T044 [US6] Ampliar `apps/site/web/src/content/derive.test.ts` com a função que monta o contato (`mailto:` e texto visível quando `Site.contato.email` existe; nada quando é `null`; data-model.md `Site.contato`); rodar e registrar a falha
- [x] T045 [US6] Escrever `apps/site/web/e2e/us6-contato.spec.ts` para o estado real: "Contato" na navegação leva a `#contato`; `<h2>` "Vamos conversar?" e o texto de finalidades; nenhum link `mailto:` e nenhum endereço de e-mail na página; axe com a faixa escura nos dois temas; rodar e registrar a falha
- [x] T046 [US6] Implementar a função em `apps/site/web/src/content/derive.ts` e criar `apps/site/web/src/components/contact.tsx` (faixa escura nos dois temas, referência `01`, faixa final; o link de e-mail usa `buttonVariants`) até T044 e T045 passarem
- [x] T047 [US6] Criar `apps/site/web/scripts/verify-release.mjs`: falha com mensagem clara quando `contato.email` é `null` e, para cada produto `disponivel` (data-model.md `Produto.situacao`), lista a `Produto.url` a conferir por HTTPS antes da publicação, além das verificações manuais restantes (quickstart.md §7); rodar e registrar a falha esperada

**Checkpoint**: P2 de tema e contato completas.

---

## Phase 9: User Story 7 - Incluir novos produtos (Priority: P2)

**Goal**: um produto novo entra mudando só o registro.

**Independent Test**: com um produto fictício de teste (nunca publicado), ele aparece na
seção, no rodapé e nos dados estruturados, e some quando marcado como indisponível.

- [x] T048 [US7] Ampliar `apps/site/web/src/content/derive.test.ts` com um registro de teste de dois produtos (o fictício com `Produto.identidade` própria; data-model.md `Produto.identidade`, `Produto.situacao`): ambos na seção e no rodapé, na ordem do registro; com o fictício `indisponivel`, ele some de todas as saídas; `dadosEstruturados` (contracts/seo.md, "JSON-LD") inclui só os disponíveis, com `price` só quando `Produto.gratuito`; em `apps/site/web/src/components/render.test.tsx`, o produto fictício aparece renderizado na seção e no rodapé e some quando `indisponivel` (SC-008); rodar e registrar a falha
- [x] T049 [US7] Implementar `dadosEstruturados` em `apps/site/web/src/content/derive.ts` (serialização com escape de `<`) até T048 passar e registrar em `validation.md` que nenhum arquivo fora de `src/content/` precisou mudar para o produto de teste (SC-008)

**Checkpoint**: todas as histórias completas.

---

## Final Phase: Busca, privacidade, documentação e encerramento

**Purpose**: requisitos transversais e evidências de conclusão

- [x] T050 Escrever `apps/site/web/e2e/seo.spec.ts` (contracts/seo.md): título, descrição, canônica, OG, `twitter:card`, JSON-LD válido (`JSON.parse`) sem `email` nem `makesOffer` no estado atual, `sitemap.xml` e `robots.txt` exatos; rodar e registrar a falha
- [x] T051 Implementar `metadata` em `apps/site/web/src/app/layout.tsx` e `apps/site/web/src/app/page.tsx`, o JSON-LD na página, `apps/site/web/src/app/sitemap.ts` e `apps/site/web/src/app/robots.ts` (`dynamic = "force-static"`) e `apps/site/web/src/app/opengraph-image.png` (1200 × 630, wordmark e slogan) até T050 passar
- [x] T052 Criar `apps/site/web/src/app/privacidade/page.tsx` com o conteúdo de contracts/ui.md, "Política de privacidade" (redação marcada como pendente de aprovação do responsável, FR-018) e estender `apps/site/web/e2e/seo.spec.ts` com o título e a canônica dela
- [x] T053 Escrever `apps/site/web/e2e/privacidade-e-rede.spec.ts`: em `/` e `/privacidade/`, nenhuma requisição a outro domínio e nenhuma requisição depois do carregamento; nada gravado além de `color-scheme` (cookies, `sessionStorage`, IndexedDB vazios); todos os links internos (`#…` e rotas) têm destino existente (SC-003, SC-013)
- [x] T054 Medir o JavaScript e o CSS de `out/index.html` (gzip) e rodar o Lighthouse 12 (3× celular, 3× computador) com o build servido comprimido, conforme quickstart.md §5; registrar configuração e números em `validation.md`; se Performance < 95 por causa da fonte, aplicar o plano B de research.md §8 e medir de novo
- [x] T055 Verificar o Precifica sem alterações (SC-010): `git diff --stat 1731bb9 -- apps/precifica` vazio e `pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/precifica-web` passando; registrar
- [x] T056 Completar a seção de verificação do `docs/adr/0006-institutional-site.md` com as evidências (hash da CSP, Lighthouse, fronteiras) sem reescrever a decisão aceita
- [x] T057 [P] Escrever `apps/site/web/README.md` (como rodar, testar, `verify:release`, atualizar o registro de produtos, publicação anual por causa do ano no rodapé) e atualizar a estrutura, os comandos e a tabela de produtos/aplicações em `CLAUDE.md` e `README.md` da raiz
- [x] T058 Rodar a verificação completa na raiz (`pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm audit --prod`) e os E2E das duas aplicações; registrar a saída real em `validation.md`
- [x] T059 Verificações manuais (quickstart.md §6): VoiceOver, Safari/WebKit, zoom real até 200%, teste de compreensão de 5 s (SC-001) e revisão de conteúdo dos textos **(proposta)** e da Política de privacidade (SC-012, FR-018), com data, dispositivo e resultado informados pelo responsável; o que não for feito fica como pendência com motivo
- [x] T060 Fechar `validation.md` com a tabela FR/NFR/SC → evidência, o checklist da Definition of Done da Constitution (itens de publicação como N/A justificados) e as pendências (e-mail de contato, publicação do Precifica, spec de CI, spec de métricas, spec de publicação)

---

## Ajustes pós-encerramento: auditoria de SEO (2026-12-03)

**Purpose**: corrigir o que a auditoria local de SEO encontrou depois do merge (PR #3)

- [x] T061 Estender `apps/site/web/e2e/seo.spec.ts`: `og:image` e `twitter:image` em `/privacidade/` iguais aos de `/`; página 404 com status 404, título `Página não encontrada — NativCode`, um único `<title>`, `noindex`, sem canônica e descrição própria (contracts/seo.md); rodar e registrar a falha
- [x] T062 Fazer `/privacidade/` herdar as imagens de Open Graph do layout (`generateMetadata` com `parent`, como na documentação do Next instalado) até T061 passar na parte da Política
- [x] T063 Criar `apps/site/web/src/app/not-found.tsx` com o conteúdo de contracts/ui.md, "Página não encontrada (404)", e `metadata` própria, até T061 passar; axe nos dois temas
- [x] T064 Verificação completa do site (format, lint, typecheck, test, build, E2E) e registro em `validation.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências.
- **Foundational (Phase 2)**: depende da Phase 1; bloqueia todas as histórias.
- **US1–US4 (P1)**: dependem da Phase 2. US2 depende da seção `#produtos` criada em US1
  (T029); US3 depende do card de US2 (T032); US4 depende do cabeçalho da Phase 2.
- **US5–US7 (P2)**: dependem da Phase 2. US5 altera `site-header.tsx` (depois de US4);
  US6 é independente; US7 depende das funções de US2 e US3.
- **Final Phase**: depende das histórias. T051 usa `dadosEstruturados` (T049).

### Within Each User Story

- Teste (Vitest ou E2E) escrito e visto falhando antes da implementação.
- Conteúdo e funções puras → componentes → montagem na página → E2E passando.
- Evidência em `validation.md` antes de marcar `[x]`.

### Parallel Opportunities

- Phase 1: T006–T011 em paralelo depois de T005.
- Phase 2: T015, T017, T020, T021, T023 e T024 em paralelo depois de T014.
- US1: T027 e T028 em paralelo.
- Depois da Phase 2, US6 pode correr em paralelo com US1–US4 (arquivos diferentes, exceto
  `page.tsx`, montado em sequência).

---

## Parallel Example: User Story 1

```bash
# Depois de T026 (E2E falhando):
Task: "T027 [P] [US1] hero.tsx e showcase.tsx"
Task: "T028 [P] [US1] about.tsx"
# Em seguida, sequencial:
Task: "T029 [US1] montar em page.tsx e verificar contra as referências"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 e Phase 2.
2. Phase 3 (US1): a página já apresenta a NativCode e seus pilares.
3. **Parar e validar** US1 sozinha (E2E, capturas contra as referências).

### Incremental Delivery

1. Base → US1 (MVP) → US2 → US3 → US4: todas as P1, página navegável no celular.
2. US5 (tema) → US6 (contato) → US7 (registro extensível).
3. Final Phase: SEO, privacidade, desempenho, ADR, documentação e evidências.
4. Commit por fase, como na spec 002; push só quando pedido.
