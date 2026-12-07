---
description: "Tasks — 007 OrçaPro MVP"
---

# Tasks: OrçaPro MVP

**Input**: `specs/007-orcapro-mvp/` (spec.md, plan.md, research.md, data-model.md,
contracts/ui.md, contracts/documento.md, contracts/dominio.md, contracts/arquivo.md,
contracts/publicacao.md, quickstart.md)

**Prerequisites**: spec e plan.md; **ADR 0010 aceito pelo responsável** (T001). Branch
`007-orcapro-mvp`.

**Tests**: pedidos pela spec (SC-003 a SC-007, SC-015, SC-019) e pela Constitution VII.
Testes (Vitest, `node:test`, Playwright + axe) são escritos **antes** da implementação
correspondente e vistos falhando.

**Evidência**: toda saída de comando vai para `specs/007-orcapro-mvp/validation.md`
(T002). Nenhuma tarefa é marcada `[x]` sem evidência registrada (saída real).

**Interface**: antes de cada tarefa de tela, consultar a skill `modern-web-guidance`
(CLAUDE.md, "Interface web") com os guias de research §20 e registrar a versão.

**Servidor e GitHub**: tarefas **(responsável)** são feitas pelo responsável seguindo
`infra/README.md`; o agente escreve código, modelos e documentação e confere as saídas
coladas por ele. Nunca registrar IP do servidor, chaves ou segredos. Tarefa manual ou de
aprovação só é marcada com a evidência da execução (Clarifications, Q2).

**Turborepo** (AGENTS.md): antes de mexer em `turbo.json`, ler `docs/` do pacote
instalado.

**Citações**: limites de campo em research §21; restrições de campo em `data-model.md`
(`EstadoFormulario.<grupo>.<campo>`, `ItemBruto.<campo>`, `Logotipo.<campo>` etc.).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: User Story da spec.md (US1–US11)

---

## Phase 1: Setup

**Purpose**: aprovação estrutural e app criado e verificável.

- [x] T001 Obter a aceitação do responsável para o ADR 0010 e atualizar o status para "Aceito (data)" em `docs/adr/0010-orcapro-architecture.md` e no índice `docs/adr/README.md`; sem aceitação, parar aqui (a decisão do desfazer até a próxima mudança na lista já está na FR-018)
- [x] T002 Criar `specs/007-orcapro-mvp/validation.md` (cabeçalho, ambiente: Node, pnpm, turbo, commit base, versão do modern-web-guidance) no formato de `specs/006-reciboja-mvp/validation.md`
- [x] T003 Criar `apps/orcapro/web` espelhando a configuração de `apps/reciboja/web` (sem importar código dele): `package.json` (`@nativcode/orcapro-web`, scripts `dev`, `build` = `next build && csp-estatica out --form-action none`, `lint`, `typecheck`, `test`, `test:e2e`, `evidencias`, `clean`; `engines`), `next.config.ts` (`output: "export"`), `tsconfig.json`, `eslint.config.mjs` (`no-console` como erro, `no-restricted-syntax` para `dangerouslySetInnerHTML`), `postcss.config.mjs`, `vitest.config.ts`, `turbo.json` (outputs `.next/**`, `out/**`, tarefa `test:e2e`), `README.md` inicial (research §1)
- [x] T004 Declarar em `apps/orcapro/web/package.json` as dependências da tabela de plan.md com as **mesmas versões exatas** do ReciboJá; `pnpm install`; conferir no diff do `pnpm-lock.yaml` que só o importer novo mudou (nenhum pacote novo no repositório, research §2) e registrar o diff resumido e `pnpm audit --prod --audit-level high` em `validation.md`
- [x] T005 [P] Criar `apps/orcapro/web/playwright.config.ts` (projetos `celular` 320 × 640, `celular-390` 390 × 844, `computador` 1440 × 900, porta 4176; projeto `evidencias` excluído do `test:e2e` padrão) e `apps/orcapro/web/e2e/serve-static.mjs` (servidor do `out/`, tipos e 404 como no ReciboJá)
- [x] T006 [P] Copiar `InterVariable.woff2` e `OFL.txt` para `apps/orcapro/web/src/app/fonts/` e as fontes do PDF (`Inter-Regular.ttf`, `Inter-SemiBold.ttf`, `OFL.txt`) de `apps/reciboja/web/public/fontes/` para `apps/orcapro/web/public/fontes/`; registrar os SHA-256 (iguais aos de origem) em `validation.md` (research §4)
- [x] T007 [P] Escrever `apps/orcapro/web/src/domain/caracteres.ts` com as faixas de caracteres suportados pelo subconjunto (mesmos dados do ReciboJá, reescritos no app; research §4, E20)
- [x] T008 Escrever `apps/orcapro/web/scripts/gerar-metricas.mjs` (Node: carrega as duas TTF no jsPDF e grava as larguras de cada caractere de `caracteres.ts` nos dois pesos) e gerar `apps/orcapro/web/src/domain/metricas-inter.ts`; escrever `apps/orcapro/web/src/domain/metricas-inter.test.ts` comparando a tabela com `getTextWidth` do jsPDF numa amostra (research §4); registrar tamanho do arquivo gerado em `validation.md`
- [x] T009 Página mínima (`src/app/layout.tsx` com `lang="pt-BR"` e Inter via `next/font/local`; `src/app/page.tsx` com o `<h1>` de FR-004) e `apps/orcapro/web/e2e/inicial.spec.ts` (abre `/`, título visível, axe com `wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`, configuração reutilizada por todos os E2E em `e2e/helpers.ts`); rodar lint, typecheck, test, build (conferir `csp-estatica: … páginas`) e `test:e2e` do app; registrar em `validation.md`

---

## Phase 2: Foundational (domínio e base visual)

**Purpose**: regras puras usadas por todas as histórias e a base de estilo. Nenhuma
história começa antes.

### Testes primeiro

- [x] T010 [P] Escrever `apps/orcapro/web/src/domain/numeros.test.ts`: `lerDinheiro`, `lerQuantidade`, `lerPercentual` — aceitos, recusados e limites de spec "Regras de entrada numérica", E4, E7 (`data-model.md` ItemBruto.quantidade, ItemBruto.valorUnitario, EstadoFormulario.ajustes.descontoPercentual, EstadoFormulario.ajustes.descontoFixo, EstadoFormulario.ajustes.despesasValor; research §6); `formatarMoeda` e `formatarQuantidade`
- [x] T011 [P] Escrever `apps/orcapro/web/src/domain/contas.test.ts`: `totalItem` com casos de meio centavo, `resumir` (subtotal de totais arredondados, desconto percentual arredondado, fixo igual e maior que o subtotal, 0% e 100%, despesas, total acima de R$ 999.999.999,99, total nunca negativo) — E3, E5, E6, E10, E11, E13; exemplo da US3 (R$ 4.700,00, 5% → R$ 4.465,00) (`data-model.md` EstadoFormulario.ajustes.descontoTipo)
- [x] T012 [P] Escrever `apps/orcapro/web/src/domain/datas.test.ts`: `hoje` local (perto da meia-noite, fuso injetado), `vencimento` (virada de mês e ano, 29/02, 365 dias), `formatarData`, validade fora de 1–365 (`data-model.md` EstadoFormulario.identificacao.emissao, EstadoFormulario.identificacao.validadeDias; E15, E16)
- [x] T013 [P] Escrever `apps/orcapro/web/src/domain/documento.test.ts` e `apps/orcapro/web/src/domain/contato.test.ts`: CPF, CNPJ numérico e alfanumérico, formatação; telefone (10/11 dígitos, `+55`, DDD, celular com 9) e e-mail (`data-model.md` EstadoFormulario.fornecedor.documento, EstadoFormulario.fornecedor.telefone, EstadoFormulario.fornecedor.email, EstadoFormulario.cliente.documento, EstadoFormulario.cliente.telefone, EstadoFormulario.cliente.email; research §8; E17, E18)
- [x] T014 [P] Escrever `apps/orcapro/web/src/domain/texto.test.ts`: espaços nas pontas, controles removidos, limites de caracteres e de linhas de research §21, caractere fora de `caracteres.ts` (`data-model.md` EstadoFormulario.fornecedor.nome, EstadoFormulario.fornecedor.nomeFantasia, EstadoFormulario.fornecedor.endereco, EstadoFormulario.cliente.nome, EstadoFormulario.cliente.endereco, EstadoFormulario.identificacao.numero, EstadoFormulario.identificacao.titulo, ItemBruto.descricao, ItemBruto.unidade, EstadoFormulario.ajustes.despesasDescricao, EstadoFormulario.condicoes.pagamento, EstadoFormulario.condicoes.prazo, EstadoFormulario.condicoes.garantia, EstadoFormulario.condicoes.observacoes; E8, E19, E20)
- [x] T015 [P] Escrever `apps/orcapro/web/src/domain/cor.test.ts`: as oito cores sugeridas aceitas, `#FDE68A` e `#FB923C` recusadas, formato diferente de `#RRGGBB` recusado, contraste com a faixa a 8% (`data-model.md` EstadoFormulario.personalizacao.cor; research §15)
- [x] T016 [P] Escrever `apps/orcapro/web/src/domain/imagem.test.ts`: `identificarImagem` com fixtures pequenas (PNG, JPEG, WebP, SVG, texto renomeado, PNG truncado, cabeçalho de 7000 px, > 24 MP) (`data-model.md` Logotipo.dataUrl, Logotipo.largura, Logotipo.altura; research §13; E24, E25)
- [x] T017 [P] Escrever `apps/orcapro/web/src/domain/orcamento.test.ts`: `itemVazio` (E2), `montarOrcamento` (obrigatórios, sem itens, itens vazios ignorados, opcionais omitidos, nenhum `undefined`/`NaN` no texto, `exemplo` só no estado inicial e nunca misturado), `nomeArquivo` para `.pdf` e `.json` (`data-model.md` OrcamentoDocumento, ItemBruto.descricao; contracts/dominio.md; E1, E2)
- [x] T018 [P] Escrever `apps/orcapro/web/src/domain/paginar.test.ts`: `quebrarLinhas` (respeita `\n`, parte palavra longa, usa métricas); `paginar` com 1, 20 e 100 itens e o pior caso de research §21: nada fora da área útil, item nunca partido, cabeçalho da tabela no topo dos itens de cada página, resumo e assinaturas inteiros, continuação de condições com "(continuação)" e sem rótulo órfão, linha compacta nas páginas seguintes, "Página X de Y" em todas, saída determinística (contracts/documento.md; E19, E21–E23)
- [x] T019 [P] Escrever `apps/orcapro/web/src/domain/arquivo.test.ts` e as fixtures de contracts/arquivo.md em `apps/orcapro/web/e2e/fixtures/orcamentos/`: `serializarOrcamento` determinístico e sem `id`; ida e volta idêntica (completo, rascunho, com logotipo); cada recusa da ordem de verificação (não JSON, formato, versão futura com mensagem própria, número fora do canônico, cor, limite, caractere, `__proto__` sem efeito, chaves extras ignoradas) (`data-model.md` ItemBruto.id, EstadoFormulario.identificacao.validadeDias, EstadoFormulario.personalizacao.logotipo; E26–E29)
- [x] T020 [P] Escrever `apps/orcapro/web/src/domain/salvamento.test.ts`: `alterado` falso no estado inicial e depois de salvar/abrir, verdadeiro depois de editar, PDF/impressão não mudam a referência, impressão digital do logotipo (`data-model.md` Referencia; FR-060, FR-061)

### Implementação

- [x] T021 Implementar `apps/orcapro/web/src/domain/tipos.ts` com os tipos de data-model.md (`EstadoFormulario`, `ItemBruto`, erros tipados, `OrcamentoDocumento`, `Pagina`, `Elemento`, `Logotipo`, `Removido`, `EstadoGeracao`)
- [x] T022 [P] Implementar `apps/orcapro/web/src/domain/numeros.ts` e `apps/orcapro/web/src/domain/contas.ts` até T010 e T011 passarem (research §6)
- [x] T023 [P] Implementar `apps/orcapro/web/src/domain/datas.ts` até T012 passar (research §7)
- [x] T024 [P] Implementar `apps/orcapro/web/src/domain/documento.ts` e `apps/orcapro/web/src/domain/contato.ts` até T013 passar (`data-model.md` EstadoFormulario.fornecedor.documento, EstadoFormulario.fornecedor.telefone, EstadoFormulario.fornecedor.email, EstadoFormulario.cliente.documento, EstadoFormulario.cliente.telefone, EstadoFormulario.cliente.email; research §8)
- [x] T025 [P] Implementar `apps/orcapro/web/src/domain/texto.ts` (limites de research §21) até T014 passar (`data-model.md` EstadoFormulario.fornecedor.nome, EstadoFormulario.fornecedor.nomeFantasia, EstadoFormulario.fornecedor.endereco, EstadoFormulario.cliente.nome, EstadoFormulario.cliente.endereco, EstadoFormulario.identificacao.numero, EstadoFormulario.identificacao.titulo, ItemBruto.descricao, ItemBruto.unidade, EstadoFormulario.ajustes.despesasDescricao, EstadoFormulario.condicoes.pagamento, EstadoFormulario.condicoes.prazo, EstadoFormulario.condicoes.garantia, EstadoFormulario.condicoes.observacoes)
- [x] T026 [P] Implementar `apps/orcapro/web/src/domain/cor.ts` até T015 passar
- [x] T027 [P] Implementar `apps/orcapro/web/src/domain/imagem.ts` até T016 passar
- [x] T028 Implementar `apps/orcapro/web/src/domain/orcamento.ts` e `apps/orcapro/web/src/domain/exemplo.ts` (`ORCAMENTO_EXEMPLO` com os dados fictícios de spec "Assumptions") até T017 passar (`data-model.md` OrcamentoDocumento: validade, exemplo nunca misturado ao real)
- [x] T029 Implementar `apps/orcapro/web/src/domain/layout.ts` (medidas de contracts/documento.md) e `apps/orcapro/web/src/domain/paginar.ts` até T018 passar; medir o tempo de `paginar` com 100 itens no Node e registrar
- [x] T030 Implementar `apps/orcapro/web/src/domain/arquivo.ts` (construção campo a campo, sem espalhar objetos lidos) até T019 passar
- [x] T031 Implementar `apps/orcapro/web/src/domain/salvamento.ts` até T020 passar
- [x] T032 [P] Tokens em `apps/orcapro/web/src/app/globals.css`: tokens da spec e complementares, token Input, foco, com `light-dark()` e fallback (research §19); recalcular o contraste de cada par usado e registrar a tabela em `validation.md`
- [x] T033 [P] Componentes base em `apps/orcapro/web/src/components/ui/` (Button com variantes primária, secundária, contornada e fantasma; Input; Label; Textarea; Checkbox; Radio; Output), `apps/orcapro/web/src/components/icones.tsx` (SVG do Lucide da lista de research §14, licença ISC no topo) e `apps/orcapro/web/src/components/marca.tsx` (logotipo do OrçaPro, research §14)
- [x] T034 Verificação da fase: lint, typecheck, `vitest run` (todos os testes do domínio verdes), build; registrar em `validation.md`

**Checkpoint**: domínio completo e testado; base visual pronta.

---

## Phase 3: User Story 1 - Montar um orçamento e baixar em PDF (Priority: P1) 🎯 MVP

**Goal**: fornecedor, cliente, identificação e um item geram um PDF correto, sem conta.

**Independent Test**: só os obrigatórios com um item → baixar PDF e conferir dados,
contas e total no arquivo (spec US1).

### Testes primeiro

- [x] T035 [P] [US1] Escrever `apps/orcapro/web/src/lib/pdf.test.ts`: gerar PDF de 1 e de 3 páginas a partir de `paginar` e extrair com `pdfjs-dist`: número de páginas igual ao modelo, 595 × 842 pt, texto por página igual às linhas do modelo, acentos, "Página X de Y", metadados sem dados pessoais, recusa de documento `exemplo` (contracts/documento.md, "PDF")
- [x] T036 [P] [US1] Escrever `apps/orcapro/web/e2e/us1-gerar.spec.ts`: cenários 1–3 da US1 em `celular` e `computador` (download, nome do arquivo de FR-045, texto do PDF; bloqueio com obrigatório vazio abre a seção e foca o primeiro campo; nenhuma rota de conta; seções 1–4 abertas e 5–7 fechadas na abertura, FR-010; resumo das seções 1–3 quando fechadas, FR-009); "Gerando PDF…", `aria-busy` e pedidos repetidos ignorados (E31); falha com "Tentar de novo" e limite de 20 s simulado segurando as fontes (E32, E33)

### Implementação

- [x] T037 [US1] Implementar o estado em `apps/orcapro/web/src/components/gerador.tsx` (`useReducer` com `EstadoFormulario`, tocados, seções abertas, data de hoje depois da hidratação; `data-model.md` EstadoFormulario, ItemBruto.id) e a região de anúncios
- [x] T038 [US1] Implementar as seções 1–3 em `apps/orcapro/web/src/components/secoes/` (`<details>` não exclusivos, `summary` sem heading, resumo quando fechada, "Revise N campo(s)", campos e `autocomplete` por seção de contracts/ui.md, contador a partir de 80%, vencimento como `<output>`; seções 1–4 abertas na abertura (FR-010); animação de abertura só sem `prefers-reduced-motion` (NFR-011); `data-model.md` EstadoFormulario.fornecedor.nome, EstadoFormulario.fornecedor.nomeFantasia, EstadoFormulario.fornecedor.documento, EstadoFormulario.fornecedor.telefone, EstadoFormulario.fornecedor.email, EstadoFormulario.fornecedor.endereco, EstadoFormulario.cliente.nome, EstadoFormulario.cliente.documento, EstadoFormulario.cliente.telefone, EstadoFormulario.cliente.email, EstadoFormulario.cliente.endereco, EstadoFormulario.identificacao.numero, EstadoFormulario.identificacao.titulo, EstadoFormulario.identificacao.emissao, EstadoFormulario.identificacao.validadeDias; guias `accordion`, `forms`, `validate-input-after-interaction`, `accessible-error-announcement`)
- [x] T039 [US1] Implementar o item inicial editável em `apps/orcapro/web/src/components/secoes/item.tsx` (descrição, unidade com `<datalist>`, quantidade, valor unitário, total `<output>`; `data-model.md` ItemBruto.descricao, ItemBruto.unidade, ItemBruto.quantidade, ItemBruto.valorUnitario)
- [x] T040 [US1] Implementar `apps/orcapro/web/src/lib/pdf.ts` (jsPDF por `import()`, pré-carga no primeiro `pointerenter`/`focus`, fontes da origem, desenho das páginas de `paginar`, limite de 20 s com tentativa numerada; research §5; `data-model.md` EstadoGeracao) e `apps/orcapro/web/src/lib/baixar.ts` até T035 passar
- [x] T041 [US1] Implementar `apps/orcapro/web/src/components/acoes.tsx` ("Baixar PDF" primário com validação, foco no primeiro inválido, resumo anunciado, estados de geração, aviso de falha com "Tentar de novo"; mensagem de processamento local de FR-049) e compor em `apps/orcapro/web/src/app/page.tsx` com cabeçalho, apresentação e rodapé de contracts/ui.md
- [x] T042 [US1] Rodar T036 até passar; lint, typecheck, test, build, `test:e2e`; medir JS inicial (soma dos scripts de `out/index.html`, meta ≤ 200 KB gzip, sem jsPDF) e registrar em `validation.md`

**Checkpoint**: MVP funcional — orçamento de um item em PDF.

---

## Phase 4: User Story 2 - Adicionar e organizar itens (Priority: P1)

**Goal**: lista dinâmica com adicionar, duplicar, remover com desfazer e reordenar.

**Independent Test**: três itens (fracionado, unidade personalizada), duplicar, remover,
desfazer, mover e conferir totais no formulário, na prévia e no PDF (spec US2).

- [x] T043 [P] [US2] Escrever `apps/orcapro/web/e2e/us2-itens.spec.ts`: cenários 1–4 da US2; foco depois de cada ação e um anúncio por ação (contracts/ui.md, "Itens"); desfazer volta à mesma posição; aviso some na próxima mudança da lista; limite de 100 itens (E9); 320 px sem rolagem horizontal; ações dos itens com pelo menos 44 × 44 px no projeto `celular` (NFR-010); reordenação sem animação com `emulateMedia({ reducedMotion: 'reduce' })` (NFR-011); resumo da seção 4 fechada (FR-009); axe com 5 itens
- [x] T044 [US2] Implementar `apps/orcapro/web/src/components/secoes/lista-itens.tsx`: `<ol>` com chaves estáveis, "Item N" e grupo nomeado, ações mover/duplicar/remover com rótulo do número, menu `popover` no contêiner < 520 px com degradação para botões visíveis e alvos de 44 × 44 px (NFR-010), animação de reordenação só sem `prefers-reduced-motion` (NFR-011), resumo da seção quando fechada (FR-009), "Adicionar item", subtotal, limite de 100, aviso em linha com "Desfazer" (`data-model.md` Removido, ItemBruto.id; research §11; guias `dynamic-sort`, `persistent-toast-notifications`)
- [x] T045 [US2] Ações no reducer de `apps/orcapro/web/src/components/gerador.tsx` (adicionar, duplicar, remover com `Removido`, desfazer, mover; qualquer outra mudança descarta `Removido`) e anúncios únicos na região de status; rodar T043 até passar e registrar

---

## Phase 5: User Story 3 - Aplicar desconto e despesas adicionais (Priority: P1)

**Goal**: desconto percentual ou fixo, despesas e resumo financeiro corretos.

**Independent Test**: subtotal conhecido com percentual, fixo, nenhum, com e sem despesas
(spec US3).

- [x] T046 [P] [US3] Escrever `apps/orcapro/web/e2e/us3-desconto.spec.ts`: cenários 1–4 da US3; troca de tipo preserva valores (E12); desconto fixo que fica inválido ao remover item (E13); despesas com e sem descrição (E14); texto do PDF com as linhas do resumo
- [x] T047 [US3] Implementar a seção 5 em `apps/orcapro/web/src/components/secoes/ajustes.tsx` (rádios de tipo, campo do tipo escolhido, despesas, resumo financeiro, resumo das seções 5 e 6 quando fechadas (FR-009); `data-model.md` EstadoFormulario.ajustes.descontoTipo, EstadoFormulario.ajustes.descontoPercentual, EstadoFormulario.ajustes.descontoFixo, EstadoFormulario.ajustes.despesasDescricao, EstadoFormulario.ajustes.despesasValor) e a seção 6 em `apps/orcapro/web/src/components/secoes/condicoes.tsx` (`data-model.md` EstadoFormulario.condicoes.pagamento, EstadoFormulario.condicoes.prazo, EstadoFormulario.condicoes.garantia, EstadoFormulario.condicoes.observacoes); rodar T046 até passar e registrar

---

## Phase 6: User Story 4 - Ver a prévia enquanto preenche (Priority: P1)

**Goal**: prévia A4 paginada, idêntica ao PDF, com navegação e ampliação.

**Independent Test**: cada mudança aparece na prévia; com muitos itens, navegar entre
páginas e ampliar (spec US4).

- [ ] T048 [P] [US4] Escrever `apps/orcapro/web/e2e/us4-previa.spec.ts`: cenários 1–5 da US4; selo "Exemplo" e exemplo nunca no PDF; 40 itens → mesmo número de páginas na prévia e no PDF e mesmo texto por página; nenhuma linha transbordando a folha (largura de cada linha ≤ coluna) nos três tamanhos; ampliação com `Esc` e foco devolvido; documento branco no tema escuro; axe na ampliação
- [ ] T049 [US4] Implementar `apps/orcapro/web/src/components/previa/folha.tsx` (folha `<article aria-label="Página X de Y">`, linhas posicionadas em mm via `cqi`, `white-space: pre`, `color-scheme: only light`, cor do documento numa variável; contracts/documento.md, "Prévia e impressão")
- [ ] T050 [US4] Implementar `apps/orcapro/web/src/components/previa/previa.tsx` ("Pré-visualização", "A4 · N páginas", selo "Exemplo", controles de página com "Página X de Y" em `role="status"`, ajuste da página atual quando N diminui, `sticky` com `@media (min-height: 760px)`) e `apps/orcapro/web/src/components/previa/ampliacao.tsx` (`<dialog>`; guia `dialog`); rodar T048 até passar
- [ ] T051 [US4] Medir a atualização da prévia com 20 e 100 itens (NFR-003) no build de produção e, se passar de 100 ms, aplicar `useDeferredValue` na paginação (research §22); registrar em `validation.md`

---

## Phase 7: User Story 5 - Usar pelo celular (Priority: P1)

**Goal**: fluxo completo em 320 e 390 px sem rolagem horizontal, com acesso rápido.

**Independent Test**: fluxo com três itens em 320 e 390 px (spec US5).

- [ ] T052 [P] [US5] Escrever `apps/orcapro/web/e2e/us5-celular.spec.ts`: cenários 1–3 da US5 nos projetos `celular` e `celular-390`; barra fixa some com campo focado e com a prévia visível; "Ver prévia" rola e foca a prévia; nenhum elemento além da largura da janela
- [ ] T053 [US5] Implementar a barra fixa em `apps/orcapro/web/src/components/acoes.tsx` (região "Ações do orçamento", espaço reservado, `env(safe-area-inset-bottom)`, visibilidade por foco e por interseção da prévia) e o layout de uma coluna < 1024 px em `apps/orcapro/web/src/app/page.tsx`; rodar T052 até passar e registrar

---

## Phase 8: User Story 6 - Proteger os meus dados e os do cliente (Priority: P1)

**Goal**: nenhum dado sai do dispositivo nem fica no navegador; aviso ao sair com
alterações não salvas.

**Independent Test**: fluxo completo observando rede e armazenamento; recarregar (spec
US6).

- [ ] T054 [P] [US6] Escrever `apps/orcapro/web/e2e/us6-privacidade.spec.ts`: rede observada no fluxo completo (preencher, logotipo, salvar, abrir, PDF, impressão) sem dados e sem outra origem; `localStorage` só com `orcapro-tema`, `sessionStorage`, IndexedDB e cookies vazios (FR-059, SC-019); recarregar não recupera nada; `beforeunload` disparado com alterações e não disparado sem alterações ou depois de salvar (FR-062); CSP sem violações; texto com `<script>` aparece literal
- [ ] T055 [US6] Implementar `apps/orcapro/web/src/lib/saida.ts` (ouvinte `beforeunload` registrado só enquanto `alterado`, `preventDefault()` sem texto; research §9) ligado ao estado em `apps/orcapro/web/src/components/gerador.tsx` com `data-model.md` Referencia; aviso de perda de FR-064 e mensagem de processamento local; rodar T054 até passar e registrar

---

## Phase 9: User Story 7 - Salvar e reabrir um orçamento (Priority: P2)

**Goal**: arquivo JSON editável que reabre o orçamento igual; arquivos inválidos
recusados.

**Independent Test**: salvar completo com logotipo, novo, abrir e conferir; abrir inválido
(spec US7).

- [ ] T056 [P] [US7] Escrever `apps/orcapro/web/e2e/us7-arquivo.spec.ts`: cenários 1–6 da US7; download real do JSON e reabertura idêntica (formulário, prévia e totais); rascunho incompleto salvo; formato inválido bloqueia o salvamento; retorno "Arquivo do orçamento gerado…" sem dizer "salvo no disco"; cada fixture inválida recusada sem mudar a tela; confirmação de substituição com e sem alterações; cancelar a escolha não muda nada (E30); mesmo arquivo aberto duas vezes
- [ ] T057 [US7] Implementar `apps/orcapro/web/src/lib/ler-arquivo.ts` (limite de 4 MB antes de ler, `file.text()`, `JSON.parse` em `try`, `lerArquivoOrcamento`, reprocessamento do logotipo; research §12) e `apps/orcapro/web/src/components/confirmar.tsx` (`<dialog>` reutilizável com foco em "Cancelar"; research §17)
- [ ] T058 [US7] Implementar `apps/orcapro/web/src/components/barra-orcamento.tsx` ("Seu orçamento", selo de estado, "Novo orçamento", "Abrir orçamento", "Salvar orçamento" com aparência distinta do PDF, retornos em linha e anúncios; contracts/ui.md, "Barra do orçamento"; FR-007, FR-050 a FR-053, FR-063) e a referência do salvamento no reducer; rodar T056 até passar e registrar

---

## Phase 10: User Story 8 - Personalizar o documento (Priority: P2)

**Goal**: logotipo, cor de destaque e espaços de assinatura e aceite.

**Independent Test**: carregar, trocar e remover logotipo; escolher e recusar cor; ligar e
desligar assinaturas; conferir prévia e PDF (spec US8).

- [ ] T059 [P] [US8] Escrever `apps/orcapro/web/e2e/us8-personalizacao.spec.ts`: cenários 1–5 da US8; PNG, JPEG, WebP e transparente aceitos; SVG, texto renomeado, > 2 MB e 7000 px recusados com a mensagem e o anterior mantido; cor só no documento (tokens da interface inalterados); `#FDE68A` recusada; assinaturas no fim do documento e inteiras; bytes do logotipo em nenhuma requisição
- [ ] T060 [US8] Implementar `apps/orcapro/web/src/lib/logotipo.ts` (assinatura, dimensões, `createImageBitmap`, redesenho ≤ 800 px em PNG, liberação de referências; `data-model.md` Logotipo.dataUrl, Logotipo.largura, Logotipo.altura; research §13)
- [ ] T061 [US8] Implementar a seção 7 em `apps/orcapro/web/src/components/secoes/personalizacao.tsx` (logotipo com miniatura, "Substituir" e "Remover"; `<fieldset>` de cores com oito amostras e "Outra cor"; duas caixas de assinatura, resumo da seção quando fechada (FR-009); `data-model.md` EstadoFormulario.personalizacao.logotipo, EstadoFormulario.personalizacao.cor, EstadoFormulario.personalizacao.assinaturaFornecedor, EstadoFormulario.personalizacao.aceiteCliente; guia `brand-consistent-forms`); rodar T059 até passar e registrar

---

## Phase 11: User Story 9 - Imprimir o orçamento (Priority: P2)

**Goal**: impressão só do documento, com a mesma paginação.

**Independent Test**: orçamento válido de 3 páginas impresso (spec US9).

- [ ] T062 [P] [US9] Escrever `apps/orcapro/web/e2e/us9-imprimir.spec.ts`: com `emulateMedia({ media: 'print' })`, só as folhas visíveis, N folhas A4 com quebra entre elas; inválido bloqueia a impressão com a mesma validação; `window.print` só depois de validar
- [ ] T063 [US9] Implementar "Imprimir orçamento" em `apps/orcapro/web/src/components/acoes.tsx` e o CSS de impressão em `apps/orcapro/web/src/app/globals.css` (`@page { size: A4; margin: 0 }`, todas as folhas, `break-after: page`, resto oculto; contracts/documento.md); rodar T062 até passar e registrar

---

## Phase 12: User Story 10 - Começar um novo orçamento (Priority: P2)

**Goal**: limpar com confirmação só quando há alterações não salvas.

**Independent Test**: com dados, "Novo orçamento" → cancelar e confirmar; sem dados, sem
pergunta (spec US10).

- [ ] T064 [P] [US10] Escrever `apps/orcapro/web/e2e/us10-novo.spec.ts`: cenários 1–3 da US10; depois de salvar, novo sem pergunta; foco no início do formulário; prévia volta ao exemplo; axe no diálogo
- [ ] T065 [US10] Ligar "Novo orçamento" ao diálogo de `apps/orcapro/web/src/components/confirmar.tsx` e ao reducer de `apps/orcapro/web/src/components/gerador.tsx` (estado inicial, referência inicial, descarta `Removido`; FR-055); rodar T064 até passar e registrar

---

## Phase 13: User Story 11 - Escolher o tema (Priority: P3)

**Goal**: tema claro, escuro ou do sistema, sem piscar.

**Independent Test**: alternar, recarregar, conferir documento branco (spec US11).

- [ ] T066 [P] [US11] Escrever `apps/orcapro/web/e2e/us11-tema.spec.ts`: sistema na primeira visita, troca, persistência, sincronização entre abas, armazenamento bloqueado sem erro, documento branco nos dois temas, axe no tema escuro
- [ ] T067 [US11] Implementar `apps/orcapro/web/src/components/theme-script.ts` e `apps/orcapro/web/src/components/theme-toggle.tsx` (chave `orcapro-tema`; `data-model.md` PreferenciaTema; research §18; guia `dark-mode-toggle`); conferir o hash do script no `csp-estatica`; rodar T066 até passar e registrar

---

## Phase 14: Páginas legais, SEO e marca

**Purpose**: textos factuais aprovados, metadados e identidade do produto.

- [ ] T068 [P] Escrever `apps/orcapro/web/src/app/privacidade/page.tsx` e `apps/orcapro/web/src/app/termos/page.tsx` com o conteúdo de research §27 (inclui FR-065: perda ao fechar sem salvar; o arquivo contém dados do cliente); os `<h1>` são exatamente "Política de Privacidade" e "Termos de uso", textos que o smoke test procura (contracts/publicacao.md)
- [ ] T069 **(responsável)** Revisar e aprovar os textos de `/privacidade/` e `/termos/`; registrar a aprovação (data e eventuais ajustes) em `specs/007-orcapro-mvp/validation.md`
- [ ] T070 [P] Metadados e arquivos em `apps/orcapro/web/src/app/` (`layout.tsx` com título, descrição e Open Graph de contracts/ui.md; `robots.ts`, `sitemap.ts`, `not-found.tsx`, `icon.svg`, `apple-icon.png`, `opengraph-image.png`, dados estruturados `WebApplication`) e `apps/orcapro/web/e2e/paginas.spec.ts` (páginas legais, 404, metadados, axe)
- [ ] T071 Verificação: lint, typecheck, test, build, `test:e2e` completo do app nos três projetos; registrar em `validation.md`

---

## Phase 15: Entregáveis de design (evidências)

**Purpose**: os oito entregáveis a partir da aplicação (Clarifications, Q3; research §28).

- [ ] T072 Escrever `apps/orcapro/web/e2e/evidencias.spec.ts` (projeto `evidencias`, data simulada e dados fictícios fixos) gerando em `specs/007-orcapro-mvp/evidencias/`: as quatro capturas (1440 e 390 px, claro e escuro), uma captura por estado de contracts/ui.md ("Estados obrigatórios"), `orcamento-simples.pdf` (1 página) e `orcamento-varias-paginas.pdf` (3 páginas); script `evidencias` em `apps/orcapro/web/package.json`
- [ ] T073 Escrever `specs/007-orcapro-mvp/evidencias/componentes.md` (tokens com valores e contraste de T032; componentes com estados e o recorte de captura correspondente); rodar `pnpm --filter @nativcode/orcapro-web evidencias` e registrar a lista de arquivos gerados em `validation.md`
- [ ] T074 **(responsável)** Revisar as evidências e o logotipo do produto contra a referência visual e os tokens Orange & Stone; registrar a aprovação (ou os ajustes pedidos e a nova rodada) em `specs/007-orcapro-mvp/validation.md` antes de qualquer publicação (SC-011)

---

## Phase 16: Publicação (unidade `orcapro`)

**Purpose**: quinta unidade da spec 005, métrica sem IP, rollback (FR-066 a FR-071).

### Testes primeiro

- [ ] T075 [P] Acrescentar casos da unidade `orcapro` em `infra/ci/precisa-publicar.test.mjs`, `infra/ci/empacotar.test.mjs`, `infra/ci/smoke.test.mjs`, `infra/ci/workflow.test.mjs` e `infra/servidor/publicar.test.mjs` (contracts/publicacao.md)
- [ ] T076 [P] Renomear `infra/servidor/visitas-reciboja.test.mjs` para `infra/servidor/visitas.test.mjs` cobrindo `reciboja` e `orcapro`, unidade inválida (código 2) e dias inválidos; teste estático do formato de log de `infra/nginx/orcapro.nativcode.com.br.conf` sem `$remote_addr`, `$http_referer`, `$args` nem user agent fora do `map`

### Implementação

- [ ] T077 Acrescentar `orcapro` em `infra/ci/precisa-publicar.mjs`, `infra/ci/empacotar.mjs`, `infra/ci/smoke.mjs` (verificações de contracts/publicacao.md) e `infra/servidor/publicar.mjs` até T075 passar
- [ ] T078 Substituir `infra/servidor/visitas-reciboja.sh` por `infra/servidor/visitas.sh <reciboja|orcapro> [dias]` (lista fechada; mesma saída) até T076 passar; `shellcheck` sem avisos
- [ ] T079 [P] Criar `infra/nginx/orcapro.nativcode.com.br.conf` (cópia autocontida do modelo do ReciboJá) e `infra/servidor/logrotate-orcapro`
- [ ] T080 Atualizar `.github/workflows/principal.yml` (E2E do OrçaPro no `verificar`, `shellcheck infra/servidor/visitas.sh`, pacote e artefato `pacote-orcapro`, job `publicar-orcapro` com grupo `producao-orcapro`, opções no `workflow_dispatch` e no `reverter`) com as actions fixadas pelo SHA (ADR 0003); `node --test "infra/**/*.test.mjs"` verde
- [ ] T081 Atualizar `infra/README.md` (seção do OrçaPro com os passos 1–12 de contracts/publicacao.md, cada um com fazer, conferir e desfazer; comando `visitas.sh` para as duas unidades); registrar em `validation.md`
- [ ] T082 **(responsável)** Preparar o servidor: passos 1–9 de contracts/publicacao.md (levantamento, DNS, pasta, `publicar.mjs` novo com SHA-256, certificado, pasta de registros, Nginx com `nginx -t`, logrotate, troca do script de visitas); colar as saídas e registrá-las em `validation.md`
- [ ] T083 **(responsável)** Abrir o PR, conferir o `verificar` verde, fazer o merge e a primeira publicação (`workflow_dispatch` com `orcapro`); registrar o resultado do job e do smoke em `validation.md`
- [ ] T084 **(responsável)** Rollback de verificação (`reverter orcapro`, depois `publicar orcapro`), confirmando que as outras unidades não mudaram; `sudo bash visitas.sh orcapro 7` e conferência de que o registro não tem IP; levantamento depois; registrar em `validation.md` (SC-016, SC-017)

---

## Phase 17: Site institucional

**Purpose**: o OrçaPro no portfólio, só depois da verificação em produção (FR-069).

- [ ] T085 Depois de T083 e T084 registrados: acrescentar a entrada `orcapro` em `apps/site/web/src/content/produtos.ts` (research §26), o ícone `"orcamento"` no tipo `IconeProduto` e no componente de ícones do site, e atualizar os testes do site para três produtos; rodar lint, typecheck, test, build e `test:e2e` do site; registrar em `validation.md`
- [ ] T086 **(responsável)** Aprovar descrição e benefício do card; fazer o merge; conferir a publicação do `site` (smoke ok, demais unidades "sem mudança") e o link do card funcionando em produção; registrar em `validation.md` (SC-018)

---

## Final Phase: Polish & Cross-Cutting Concerns

- [ ] T087 [P] Atualizar `README.md` da raiz (tabela de aplicações, estrutura com `apps/orcapro/web`, quinta unidade), `CLAUDE.md` (estrutura, comandos do OrçaPro, porta 4176, `visitas.sh`) e `apps/orcapro/web/README.md` (comandos, um teste isolado, evidências, limitações)
- [ ] T088 [P] Acrescentar evidências da implementação no fim de `docs/adr/0010-orcapro-architecture.md`
- [ ] T089 Rodar a verificação completa `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, `pnpm format:check`, os E2E dos quatro apps e `pnpm audit --prod --audit-level high`; registrar em `validation.md`
- [ ] T090 **(responsável)** Verificações manuais do quickstart §5: leitor de tela, Safari e Firefox, Android e iOS (PDF, impressão, salvar, abrir, aviso de saída; limitações registradas), Lighthouse e INP em timespan, tempo do PDF de 3 páginas no celular de referência, usabilidade com ≥ 5 pessoas; registrar em `validation.md`
- [ ] T091 Revisar a cobertura da spec em `specs/007-orcapro-mvp/validation.md`: cada FR, NFR e SC com teste ou evidência, ou marcado como pendente com o motivo
- [ ] T092 **(responsável)** Conferir a Definition of Done da Constitution e registrar o resultado em `specs/007-orcapro-mvp/validation.md`

---

## Dependencies & Execution Order

### Phases

- **Setup (1)** → **Foundational (2)** → histórias.
- **US1 (3)** é o MVP e base das demais (estado, seções, PDF).
- **US2, US3, US4** dependem de US1; podem seguir em paralelo entre si (arquivos
  diferentes: `lista-itens.tsx`, `ajustes.tsx`/`condicoes.tsx`, `previa/`), com cuidado nas
  ações do reducer em `gerador.tsx` (T045 é sequencial).
- **US5** depende de US4 (barra fixa observa a prévia).
- **US6** depende de US1; o teste completo de rede usa US7 e US8 (rodar T054 por inteiro
  depois de T058 e T061).
- **US7** depende de US1 e do domínio de arquivo (T030); **US10** usa `confirmar.tsx` de
  US7.
- **US8**, **US9**, **US11** dependem de US1 (US9 também de US4: folhas).
- **Páginas legais (14)** podem começar depois de US1. **Evidências (15)** depois de todas
  as histórias. **Publicação (16)**: código (T075–T081) pode correr em paralelo às
  histórias; T082–T084 só depois de T074 (aprovação visual). **Site (17)** só depois de
  T084. **Final** por último.

### Within each story

Testes escritos e vistos falhando → implementação → teste verde → registro em
`validation.md`.

### Parallel opportunities

- Phase 1: T005, T006, T007 juntos.
- Phase 2: T010–T020 (testes) juntos; depois T022–T027 juntos; T032 e T033 a qualquer
  momento da fase.
- Testes E2E marcados [P] de cada história podem ser escritos em paralelo.
- Phase 16: T075, T076, T079 juntos.

## Parallel Example: Foundational

```text
T010 numeros.test.ts   T011 contas.test.ts   T012 datas.test.ts   T013 documento/contato
T014 texto.test.ts     T015 cor.test.ts      T016 imagem.test.ts  T017 orcamento.test.ts
T018 paginar.test.ts   T019 arquivo.test.ts  T020 salvamento.test.ts
→ depois: T022 numeros/contas  T023 datas  T024 documento/contato  T025 texto  T026 cor  T027 imagem
```

## Parallel Example: US2 + US3 + US4 (depois de US1)

```text
T043 us2-itens.spec.ts   T046 us3-desconto.spec.ts   T048 us4-previa.spec.ts
T044 lista-itens.tsx     T047 ajustes.tsx            T049 folha.tsx → T050 previa.tsx
```

## Implementation Strategy

### MVP first

1. Phase 1 e Phase 2.
2. Phase 3 (US1): orçamento de um item em PDF. **Parar e validar** (T042).

### Incremental delivery

3. US2 → US3 → US4 → US5 → US6 (todas P1): o produto completo para uso real.
4. US7 → US8 → US9 → US10 (P2) → US11 (P3).
5. Páginas legais e SEO → evidências e aprovação visual → publicação → site → final.

Cada história termina com seus testes verdes e o registro em `validation.md`; a
publicação só acontece com tudo P1 e P2 pronto, textos legais e evidências aprovados.
