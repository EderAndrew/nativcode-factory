---
description: "Tasks — 002 Precifica MVP"
---

# Tasks: Precifica MVP

**Input**: `specs/002-precifica-mvp/` (spec.md, plan.md, research.md, data-model.md,
contracts/, quickstart.md)

**Prerequisites**: spec com 4 clarificações e plan.md aprovados. Merge na `main` só depois
da spec 003 (CI) integrada (ADR 0002); publicação só depois da spec de métricas.

**Tests**: pedidos pela spec (NFR-031, SC-003, SC-012, SC-016) e pelo plano ("Estratégia de
testes"). Testes do domínio (Vitest) são escritos **antes** da implementação e devem falhar
primeiro. Testes E2E (Playwright + axe) entram em cada história.

**Organization**: as regras de cálculo são uma só para todas as histórias, então o domínio
inteiro fica na Phase 2. Cada história acrescenta a parte da página que entrega o seu valor
e o seu teste E2E. Ordem: P1 (US1, US2, US3, US4, US6) e depois P2 (US5).

**Evidência**: toda saída de comando vai para `specs/002-precifica-mvp/validation.md`,
criado em T001. Nenhuma tarefa é marcada `[x]` sem a evidência registrada ali.

**Interface web** (CLAUDE.md): antes de cada tarefa que cria ou altera tela, consulte a
skill `modern-web-guidance` (com `DISABLE_TELEMETRY=1`) e aplique o que se encaixar. Os
guias já levantados estão em research.md §7–§9.

**Versões**: as do plan.md ("Primary Dependencies"), reconferidas na instalação com a regra
das 24 h (research.md). Se uma versão mudar, registre o motivo em `validation.md`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: User Story da spec.md (US1–US6)

## Path Conventions

App em `apps/precifica/web/` (abreviado como `web/` abaixo só quando o caminho completo já
apareceu na mesma tarefa). Domínio em `apps/precifica/web/src/domain/`, componentes em
`apps/precifica/web/src/components/`, E2E em `apps/precifica/web/e2e/`.

---

## Phase 1: Setup

**Purpose**: pacote criado, dependências instaladas sob a política da fábrica e build vazio
passando

- [ ] T001 Criar `specs/002-precifica-mvp/validation.md` com cabeçalho (data, branch, commit base `79d6562`, versões de Node e pnpm) e uma seção por fase
- [ ] T002 Ler a documentação empacotada antes de configurar: `node_modules/turbo/docs` (package configurations) e, depois de T006, `apps/precifica/web/node_modules/next/dist/docs` (static exports, `useTypeScriptCli`, metadata, app icons); registrar em `validation.md` as páginas lidas e qualquer divergência com research.md §2 e §14
- [ ] T003 Escrever `docs/adr/0006-dependency-build-scripts.md` (Proposto): negar o script de instalação do `sharp`, critério para os próximos casos, consequências; atualizar o índice em `docs/adr/README.md` (research.md §12)
- [ ] T004 Conferir na documentação do pnpm 11.25.0 a chave que nega build scripts de dependências e adicioná-la em `pnpm-workspace.yaml` só para `sharp`, com comentário apontando o ADR 0006
- [ ] T005 Criar `apps/precifica/web/package.json` (`@nativcode/precifica-web`, `private`, `type: module`, `engines.node` igual à raiz) com scripts `dev`, `build`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `test:e2e` (`playwright test`) e `clean`
- [ ] T006 Instalar as dependências do plan.md com `pnpm --filter @nativcode/precifica-web add` (prod e `-D`, versões exatas); registrar em `validation.md` a saída, a lista final (`pnpm --filter @nativcode/precifica-web ls --depth 0`) e qualquer build script pedido além do `sharp` (tratar conforme ADR 0006 antes de seguir)
- [ ] T007 [P] Criar `apps/precifica/web/tsconfig.json` estendendo `@nativcode/typescript-config/base.json`, com `lib` `ES2022`+`DOM`+`DOM.Iterable`, `module` `ESNext`, `moduleResolution` `Bundler`, `jsx` `preserve`, `noEmit`, plugin `next` e `include` de `src`, `e2e`, `next-env.d.ts` e configs
- [ ] T008 [P] Criar `apps/precifica/web/next.config.ts` com `output: 'export'`, `images: { unoptimized: true }` e `reactStrictMode: true`, sem `ignoreBuildErrors` (research.md §1–§2)
- [ ] T009 [P] Criar `apps/precifica/web/eslint.config.mjs` com `@nativcode/eslint-config/base` + `eslint-plugin-react-hooks` (recomendado) e `ignores` para `.next/**`, `out/**`, `next-env.d.ts`, `playwright-report/**`, `test-results/**` (research.md §11)
- [ ] T010 [P] Criar `apps/precifica/web/postcss.config.mjs` com `@tailwindcss/postcss`
- [ ] T011 [P] Criar `apps/precifica/web/vitest.config.ts` (ambiente `node`, `include: ['src/**/*.test.ts']`)
- [ ] T012 [P] Criar `apps/precifica/web/turbo.json` com `extends: ["//"]`, `build.outputs` = `$TURBO_EXTENDS$`, `.next/**`, `!.next/cache/**`, `out/**` e tarefa `test:e2e` (`dependsOn: ["build"]`, `cache: false`) (research.md §14)
- [ ] T013 [P] Conferir que `.gitignore` da raiz cobre `.next/`, `out/`, `next-env.d.ts`, `playwright-report/`, `test-results/` e `*.tsbuildinfo`; acrescentar só o que faltar
- [ ] T014 Criar página mínima (`apps/precifica/web/src/app/layout.tsx` com `<html lang="pt-BR">` e `apps/precifica/web/src/app/page.tsx` com o nome do produto) e `apps/precifica/web/src/app/globals.css` com `@import "tailwindcss"`; rodar `pnpm exec turbo run lint typecheck build --filter=@nativcode/precifica-web` e registrar a saída (inclui o checker por CLI do Next.js com TS 7; se falhar, parar e registrar conforme plan.md "Riscos")

**Checkpoint A**: `out/index.html` gerado; lint, typecheck e build com código 0; `pnpm lint`
da raiz (fronteiras) passa.

---

## Phase 2: Foundational (domínio, identidade e base da página)

**Purpose**: regras de negócio completas e testadas, componentes base e esqueleto da página.
Bloqueia todas as histórias.

### Testes do domínio (escrever primeiro; devem falhar)

- [ ] T015 [P] Escrever `apps/precifica/web/src/domain/parse.test.ts`: cenários E1–E10 da spec e todas as situações de data-model.md `FieldParse` (ordem de verificação, `1,` e `,5` inválidos, espaços nas pontas, 20/21 caracteres, limites de data-model.md `PricingInput.custos` e `PricingInput.margem`/`PricingInput.taxas`) via `parseMoney` e `parsePercent` (contracts/domain.md)
- [ ] T016 [P] Escrever `apps/precifica/web/src/domain/pricing.test.ts`: Cenários 1–12 com valores exatos, limites e invariantes do estado `ok` (data-model.md `PricingResult`), prioridade de estados, margem efetiva meio para cima e preço sem teto indevido (contracts/domain.md, "Casos de teste obrigatórios")
- [ ] T017 [P] Escrever `apps/precifica/web/src/domain/format.test.ts`: `formatMoney` (0, 1, 123456, 10000000000 centavos; separador de milhar; espaço comum após `R$`) e `formatPercent` (0, 3002, 9999)
- [ ] T018 Rodar `pnpm --filter @nativcode/precifica-web test` e registrar em `validation.md` que os testes falham por falta de implementação

### Implementação do domínio

- [ ] T019 [P] Implementar `apps/precifica/web/src/domain/types.ts` com os tipos de data-model.md: `RawInputs` (6 campos), `FieldParse` (situações), `PricingInput` (`custos`, `custoTotal`, `margem`, `taxas`, `margemInformadaZero`) e `PricingResult` (união discriminada dos 6 estados)
- [ ] T020 [P] Implementar `apps/precifica/web/src/domain/format.ts` (`formatMoney`, `formatPercent`) sem `Intl` e sem ponto flutuante (contracts/domain.md, "Garantias")
- [ ] T021 Implementar `apps/precifica/web/src/domain/parse.ts` com `parseMoney` e `parsePercent` usando esquemas `zod/mini` que produzem data-model.md `FieldParse` e os limites de `PricingInput.custos`, `PricingInput.margem` e `PricingInput.taxas`; mensagens em `apps/precifica/web/src/domain/messages.ts` com os textos exatos de contracts/ui.md ("Mensagens de erro de campo"); se `zod/mini` não cobrir as mensagens, usar `zod` e registrar (research.md §4)
- [ ] T022 Implementar `apps/precifica/web/src/domain/pricing.ts` com `calculatePrice` (`bigint`, fórmulas de research.md §5, limite de preço) e `evaluate` (data-model.md `RawInputs` → `fields` + `PricingResult`, regras de vazio de data-model.md `RawInputs.margem` e prioridade de estados)
- [ ] T023 Rodar `pnpm --filter @nativcode/precifica-web test` e registrar em `validation.md` todos os testes de T015–T017 passando

### Base da página

- [ ] T024 [P] Criar `apps/precifica/web/src/lib/utils.ts` com `cn()` (`clsx` + `tailwind-merge`)
- [ ] T025 [P] Criar `apps/precifica/web/src/components/ui/button.tsx`, `input.tsx` e `label.tsx` no padrão shadcn/ui (`cva`, `cn`, elementos nativos, sem Radix); `Input` com `font-size: max(1rem, 1em)`, altura mínima de 48 px e foco visível (research.md §3, §9)
- [ ] T026 [P] Definir a identidade em `apps/precifica/web/src/app/globals.css` (`@theme` com os tokens de plan.md "Identidade visual", fonte do sistema, `tabular-nums`, foco visível) e criar `apps/precifica/web/src/app/icon.svg` com as cores da marca
- [ ] T027 Completar `apps/precifica/web/src/app/layout.tsx`: `metadata` (título e descrição de contracts/ui.md "Documento"), `viewport` com `width=device-width`, `<meta name="text-scale" content="scale">`, sem recursos de outra origem
- [ ] T028 Criar `apps/precifica/web/src/components/calculator/use-calculator.ts`: `useReducer` com o estado de interface de data-model.md (`texto` e `podeMostrarErro` por campo; `copia`; `textoManualVisivel`), ações `digitar`, `sair-do-campo`, `pausa`, `limpar`, `copiar-ok`, `copiar-falhou`, `fim-mensagem-copia`, e `evaluate` derivado do estado a cada render (sem estado duplicado)
- [ ] T029 Criar `apps/precifica/web/src/components/calculator/money-field.tsx` (campo genérico de contracts/ui.md "Campos": label acima, dica acima do campo, `type="text"`, `inputmode="decimal"`, `autocomplete="off"`, `enterkeyhint`, sufixo visual, erro com ícone "Erro", `aria-invalid` e `aria-describedby` só com erro visível, pausa de 1.000 ms para `pausa`)
- [ ] T030 Criar `apps/precifica/web/src/components/calculator/field-error-announcer.tsx`: um único `aria-live="polite"` visualmente oculto que anuncia "<rótulo>: <mensagem>" 500 ms após o `blur` que revelou o erro (research.md §7)
- [ ] T031 Criar `apps/precifica/web/src/components/calculator/calculator.tsx` (`"use client"`, `<form>` sem envio, título "Dados do produto") e montar `apps/precifica/web/src/app/page.tsx` com cabeçalho (nome, slogan), a calculadora e o rodapé (contracts/ui.md "Estrutura e nomes acessíveis")
- [ ] T032 Criar `apps/precifica/web/playwright.config.ts` (Chromium; projetos `celular` 320×640 e `computador` 1280×800; `webServer` servindo `out/` com servidor estático do próprio Playwright ou `node:http` em script local, sem nova dependência) e `apps/precifica/web/e2e/helpers.ts` (preencher campos, ler resultado, rodar axe com tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`); instalar o Chromium e registrar
- [ ] T033 Criar `apps/precifica/web/e2e/smoke.spec.ts`: página carrega, título e descrição corretos, `lang="pt-BR"`, axe sem violações no estado inicial; rodar `test:e2e` e registrar

**Checkpoint B**: 100% dos testes do domínio passando; página com identidade, cabeçalho e
rodapé; E2E de fumaça passando.

---

## Phase 3: User Story 1 — Informar os custos do produto (P1) 🎯 MVP

**Goal**: a pessoa informa os quatro custos de uma unidade e vê o custo total.

**Independent Test**: preencher os quatro custos (inclusive com vírgula e ponto) e conferir o
custo total; valor negativo ou inválido mostra a mensagem ao sair do campo.

- [ ] T034 [P] [US1] Escrever `apps/precifica/web/e2e/us1-custos.spec.ts`: custo total com os 4 campos, vazios valendo zero, E1/E2/E4/E6 digitados, mensagem só após `blur`, mensagem some ao corrigir, `aria-invalid` e `aria-describedby` conforme contracts/ui.md
- [ ] T035 [US1] Criar `apps/precifica/web/src/components/calculator/costs-fieldset.tsx` com os campos de data-model.md `RawInputs.materiaPrima`, `RawInputs.embalagem`, `RawInputs.maoDeObra` e `RawInputs.outrosCustos` (rótulos, ids e dica de contracts/ui.md), legenda "Custos de uma unidade" e "Custo total" de data-model.md `PricingInput.custoTotal` exibido só quando todos os custos são válidos
- [ ] T036 [US1] Ligar `costs-fieldset.tsx` em `apps/precifica/web/src/components/calculator/calculator.tsx` e o anúncio de erro de T030; rodar `us1-custos.spec.ts` e registrar

**Checkpoint US1**: custos e custo total funcionando e testados.

---

## Phase 4: User Story 2 — Definir a margem de lucro (P1)

**Goal**: a pessoa informa a margem (obrigatória) e entende a diferença para acréscimo sobre
o custo.

**Independent Test**: com custo válido, variar a margem: vazia mostra orientação (Cenário 9),
0% mostra a nota (Cenário 10), 100% é recusada; com taxas vazias, o preço aparece (Cenários 1,
3 e 8).

- [ ] T037 [P] [US2] Escrever `apps/precifica/web/e2e/us2-margem.spec.ts`: Cenários 1, 3, 8, 9 e 10; margem `100` e `-5` recusadas; margem com ponto e com vírgula (E9)
- [ ] T038 [US2] Criar `apps/precifica/web/src/components/calculator/rates-fieldset.tsx` com a legenda "Margem e taxas sobre a venda" e o campo de data-model.md `RawInputs.margem` (rótulo e dica de contracts/ui.md, obrigatoriedade de data-model.md `RawInputs.margem`)
- [ ] T039 [US2] Criar `apps/precifica/web/src/components/calculator/result-panel.tsx` mostrando, por estado de data-model.md `PricingResult`, as mensagens de contracts/ui.md "Área de resultado" e, no estado `ok`, o preço sugerido em destaque e a nota de data-model.md `PricingInput.margemInformadaZero`; nenhum valor monetário fora do estado `ok`
- [ ] T040 [US2] Ligar `rates-fieldset.tsx` e `result-panel.tsx` em `apps/precifica/web/src/components/calculator/calculator.tsx`; rodar `us2-margem.spec.ts` e registrar

**Checkpoint US2**: preço sugerido com custo e margem; orientações de margem vazia e 0%.

---

## Phase 5: User Story 3 — Informar as taxas sobre a venda (P1)

**Goal**: a pessoa inclui as taxas percentuais e o preço as cobre.

**Independent Test**: com custo e margem válidos, variar as taxas: Cenários 2, 4 e 12; Cenário 5
mostra a mensagem de soma e nenhum preço.

- [ ] T041 [P] [US3] Escrever `apps/precifica/web/e2e/us3-taxas.spec.ts`: Cenários 2, 4, 5 e 12; taxas `99,995` recusadas (E10); soma 99,99% válida
- [ ] T042 [US3] Acrescentar o campo de data-model.md `RawInputs.taxas` (rótulo e dica de contracts/ui.md) em `apps/precifica/web/src/components/calculator/rates-fieldset.tsx` e a mensagem do estado `percentuais-invalidos` com a soma atual em `apps/precifica/web/src/components/calculator/result-panel.tsx`
- [ ] T043 [US3] Rodar `us3-taxas.spec.ts` e registrar

**Checkpoint US3**: cálculo completo com taxas e validação da soma.

---

## Phase 6: User Story 4 — Visualizar o preço sugerido e sua composição (P1)

**Goal**: a pessoa vê e entende a composição do preço e como ele foi calculado.

**Independent Test**: Cenários 1–12 mostram preço, custo total, taxas, lucro e margem efetiva
corretos; leitor de tela recebe um anúncio só após a pausa.

- [ ] T044 [P] [US4] Escrever `apps/precifica/web/e2e/us4-resultado.spec.ts`: composição completa nos Cenários 1, 2, 4 e 8 (soma = preço), aviso de estimativa, "Como calculamos" acessível por teclado, anúncio de `role="status"` só após 1.000 ms sem mudança e só quando o texto muda, estado `acima-do-limite`, axe sem violações nos estados erro e `ok`
- [ ] T045 [US4] Completar `apps/precifica/web/src/components/calculator/result-panel.tsx` com custo total, taxas estimadas, lucro estimado, margem efetiva (data-model.md `PricingResult`, estado `ok`) e o aviso "Estimativa baseada nos valores informados. Não é lucro líquido contábil."
- [ ] T046 [US4] Criar `apps/precifica/web/src/components/calculator/result-announcer.tsx` (`role="status"` oculto, debounce de 1.000 ms, anuncia só quando o texto muda; contracts/ui.md "Área de resultado") e ligá-lo em `result-panel.tsx`
- [ ] T047 [US4] Criar `apps/precifica/web/src/components/calculator/methodology.tsx` (`<details>` "Como calculamos": fórmula, margem × acréscimo sobre o custo, arredondamento ao centavo) e usar no resultado; resumo da metodologia e aviso no rodapé de `apps/precifica/web/src/app/page.tsx`
- [ ] T048 [US4] Decidir a barra de composição (contracts/ui.md, "Proposta"): implementar em `apps/precifica/web/src/components/calculator/composition-bar.tsx` (decorativa, `aria-hidden`, cor `brand-500` só não textual) só se melhorar a leitura no celular, ou registrar em `validation.md` por que ficou fora
- [ ] T049 [US4] Rodar `us4-resultado.spec.ts` e registrar

**Checkpoint US4**: resultado completo, explicado e acessível. **MVP funcional** (US1–US4).

---

## Phase 7: User Story 6 — Usar em diferentes dispositivos (P1)

**Goal**: o fluxo funciona no celular e no computador, só com teclado, sem rolagem
horizontal.

**Independent Test**: fluxo completo em 320 px e em 1280 px; sem rolagem horizontal; só com
teclado; zoom de texto de 200%.

- [ ] T050 [P] [US6] Escrever `apps/precifica/web/e2e/us6-dispositivos.spec.ts`: nos dois projetos, `scrollWidth ≤ clientWidth`, fluxo completo só com `Tab` e digitação (ordem de contracts/ui.md "Teclado e foco"), foco visível, alvos ≥ 48 px de altura, texto a 200% (`font-size` do documento dobrado via CSS de teste) sem rolagem horizontal
- [ ] T051 [US6] Ajustar o layout em `apps/precifica/web/src/components/calculator/calculator.tsx` e `apps/precifica/web/src/app/page.tsx`: coluna única no celular e duas colunas com `grid` e `minmax(min(100%, 20rem), 1fr)` em telas largas, sem breakpoints em px fixos (research.md §9); preço com `clamp()` sem estourar 320 px
- [ ] T052 [US6] Rodar `us6-dispositivos.spec.ts` e registrar

**Checkpoint US6**: todas as histórias P1 completas.

---

## Phase 8: User Story 5 — Copiar o resultado (P2)

**Goal**: a pessoa copia o resultado com uma ação e recebe confirmação; se a cópia falhar, tem
uma alternativa acessível.

**Independent Test**: com resultado válido, copiar e colar o texto do Cenário 2; com a cópia
negada, aparece o texto para cópia manual com foco.

- [ ] T053 [P] [US5] Escrever `apps/precifica/web/src/domain/copy-text.test.ts`: `buildCopyText` nos Cenários 1, 2, 4, 8 e 10 compara o texto inteiro de contracts/copy-text.md (data-model.md `CopyText`)
- [ ] T054 [P] [US5] Escrever `apps/precifica/web/e2e/us5-copiar.spec.ts`: com permissão de área de transferência, colar e comparar com o Cenário 2; mensagem "Resultado copiado." em `role="status"`; com `navigator.clipboard.writeText` rejeitando (via `page.addInitScript`), `<textarea readonly>` com o texto, selecionado e com foco; botão ausente fora do estado `ok`
- [ ] T055 [US5] Implementar `apps/precifica/web/src/domain/copy-text.ts` (`buildCopyText`, data-model.md `CopyText`); rodar `copy-text.test.ts` até passar
- [ ] T056 [US5] Criar `apps/precifica/web/src/components/calculator/result-actions.tsx`: "Copiar resultado" (só no estado `ok`, `type="button"`, nunca desabilitado, `role="status"` ao lado, mensagem por 4 s, ` ` na repetição, fallback `<textarea readonly>` rotulado "Texto do resultado" usando data-model.md `textoManualVisivel`) e "Limpar campos" (ação `limpar` de data-model.md, foco no primeiro campo) (research.md §8)
- [ ] T057 [US5] Ligar `result-actions.tsx` em `apps/precifica/web/src/components/calculator/calculator.tsx`; rodar `us5-copiar.spec.ts` e registrar

**Checkpoint US5**: copiar e limpar funcionando, com fallback.

---

## Final Phase: Privacidade, documentação e encerramento

**Purpose**: critérios transversais (SC-006, SC-008–SC-011, SC-013–SC-016), ADRs, documentação
e evidências

- [ ] T058 [P] Escrever `apps/precifica/web/e2e/privacidade.spec.ts`: depois de carregar, digitar Cenário 2, copiar e limpar, 0 requisições de rede (`page.on('request')`); URL sem valores; `localStorage`, `sessionStorage`, cookies e IndexedDB vazios; recarregar volta ao estado inicial; limpar mostra a orientação do Cenário 7 com foco no primeiro campo (SC-006, SC-008, SC-009)
- [ ] T059 Escrever `docs/adr/0005-precifica-architecture.md` (Proposto) com as decisões de plan.md "ADRs planejados" item 1 e o resultado real do checker por CLI do Next.js; atualizar `docs/adr/README.md`
- [ ] T060 [P] Escrever `apps/precifica/web/README.md`: o que é, como rodar (`dev`, `build`, `test`, `test:e2e`, instalar Chromium), como rodar um único teste do Vitest, opt-out da telemetria do Next.js, onde fica o build (`out/`), limitações e pendências (métricas, CSP, SC-015)
- [ ] T061 [P] Atualizar `README.md` da raiz (produto existente; ressalva sobre build scripts de dependências e ADR 0006) e `CLAUDE.md` ("Estrutura" com `apps/precifica/web`; como rodar um teste do Vitest; nota de que `test:e2e` não roda no `pnpm test`)
- [ ] T062 Rodar quickstart.md §1–§3 e §5 completos e registrar cada saída em `validation.md`; conferir JavaScript da página ≤ 150 KB gzip a partir de `out/` e medir LCP e CLS com Lighthouse em modo celular (plan.md "Performance Goals")
- [ ] T063 Fazer as verificações manuais de quickstart.md §4 (VoiceOver, Safari/WebKit, zoom 200%, contraste da paleta final, identidade) e registrar data, dispositivo e resultado; o que não puder ser feito fica como pendência com motivo
- [ ] T064 Rodar `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm build` na raiz; `pnpm audit --audit-level high`; registrar as saídas
- [ ] T065 Fechar `validation.md`: tabela FR × evidência e SC × evidência (SC-015 pendente até teste com usuários), DoD da Constitution com itens N/A justificados (publicação, rollback, métricas, smoke test em produção), riscos e pendências (spec 003 de CI antes do merge, spec de métricas antes da publicação, cabeçalhos de segurança na spec de publicação)
- [ ] T066 Pedir ao responsável o aceite dos ADRs 0005 e 0006; registrar a decisão e atualizar o status deles e o índice

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências. T003 → T004 → T006 (a configuração de build scripts precisa existir antes da instalação). T005 → T006 → T007–T013 → T014.
- **Foundational (Phase 2)**: depende do Checkpoint A. Testes (T015–T017) → T018 → implementação (T019–T022) → T023. Base da página (T024–T033) pode correr em paralelo com o domínio, exceto T028, que importa `evaluate` (T022).
- **US1 (Phase 3)**: depende do Checkpoint B.
- **US2 (Phase 4)**: depende de US1 (o preço precisa de custo).
- **US3 (Phase 5)**: depende de US2 (mesmo fieldset e mesmo painel).
- **US4 (Phase 6)**: depende de US3 (composição com taxas).
- **US6 (Phase 7)**: depende de US4 (layout da página completa).
- **US5 (Phase 8)**: T053 e T055 podem começar depois do Checkpoint B; T056–T057 dependem de US4.
- **Final Phase**: depende de todas as histórias.

### Por que as histórias são sequenciais

As histórias compartilham a mesma página e os mesmos componentes (`calculator.tsx`,
`rates-fieldset.tsx`, `result-panel.tsx`). O domínio inteiro fica pronto na Phase 2, então
cada história continua testável sozinha pelo seu E2E, mas a edição dos arquivos é em série.

### Within Each User Story

- O teste E2E da história é escrito primeiro e deve falhar.
- Componentes → ligação em `calculator.tsx` → rodar o E2E e registrar.

## Parallel Opportunities

- Phase 1: T007–T013 (arquivos de configuração diferentes).
- Phase 2: T015, T016 e T017 juntos; T019 e T020 juntos; T024, T025 e T026 juntos, em paralelo
  com o domínio.
- Em cada história: o E2E `[P]` pode ser escrito enquanto outra pessoa termina a história
  anterior.
- US5: T053 e T055 (domínio do texto copiado) em paralelo com US2–US4.
- Final Phase: T058, T060 e T061 juntos.

### Parallel Example: Phase 2

```text
Task: "T015 Escrever apps/precifica/web/src/domain/parse.test.ts"
Task: "T016 Escrever apps/precifica/web/src/domain/pricing.test.ts"
Task: "T017 Escrever apps/precifica/web/src/domain/format.test.ts"
Task: "T024 Criar apps/precifica/web/src/lib/utils.ts"
Task: "T025 Criar apps/precifica/web/src/components/ui/{button,input,label}.tsx"
```

## Implementation Strategy

### MVP First

1. Phase 1 e Phase 2: app gerando HTML estático e regras de negócio provadas por testes.
2. US1 → US2 → US3 → US4: a calculadora resolve a dor (custos, margem, taxas, resultado
   explicado). **Parar e validar**: Cenários 1–12 no navegador.
3. US6: garantir celular, teclado e 320 px (P1; o público usa o celular).
4. US5 (P2): copiar e limpar.
5. Final Phase: privacidade, ADRs, documentação e evidências.

### Incremental Delivery

Cada checkpoint deixa a página funcionando e com os testes passando. Commit por fase,
quando o responsável pedir. Nada vai para a `main` antes da spec 003 (CI).
