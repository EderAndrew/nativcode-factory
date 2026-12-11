---
description: "Tasks — 009 LucroMarket MVP"
---

# Tasks: LucroMarket MVP

**Input**: `specs/009-lucromarket-mvp/` (spec.md, plan.md, research.md, data-model.md,
contracts/ui.md, contracts/dominio.md, contracts/publicacao.md, quickstart.md,
referencia-visual.png)

**Prerequisites**: spec e plan.md; **ADR 0013 aceito pelo responsável** (2026-12-10).
Branch `009-lucromarket-mvp`.

**Tests**: pedidos pela spec (SC-003, SC-006, SC-007, SC-008, SC-010, SC-011, SC-012) e
pela Constitution VII. Testes (Vitest, `node:test`, Playwright + axe) são escritos
**antes** da implementação correspondente e vistos falhando.

**Evidência**: toda saída de comando vai para `specs/009-lucromarket-mvp/validation.md`
(T002). Nenhuma tarefa é marcada `[x]` sem evidência registrada (saída real).

**Interface**: antes de cada tarefa de tela, consultar as skills `modern-web-guidance` e
`gemini-frontend-design` (CLAUDE.md, "Interface web" e "Direção visual") com os guias de
research §24, conferir contra `referencia-visual.png` e as "Diferenças deliberadas" da
spec, e registrar a versão da guia.

**Servidor e GitHub**: tarefas **(responsável)** são feitas pelo responsável seguindo
`infra/README.md`; o agente escreve código, modelos e documentação e confere as saídas
coladas por ele. Nunca registrar IP do servidor, chaves ou segredos. DNS e snapshot pelo
MCP `hostinger` só com autorização explícita para aquela ação. Tarefa manual ou de
aprovação só é marcada com a evidência da execução.

**Telas e velocidade**: o agente pode adiantar as verificações visuais e de velocidade
pelo MCP `chrome-devtools` (CLAUDE.md), registrando-as como "pré-verificação pelo agente"
sem marcar as tarefas **(responsável)**.

**Turborepo** (AGENTS.md): antes de mexer em `turbo.json`, ler `docs/` do pacote
instalado.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: User Story da spec.md (US1–US8)

---

## Phase 1: Setup

**Purpose**: aprovação estrutural e app criado e verificável.

- [x] T001 Escrever `docs/adr/0013-lucromarket-architecture.md` e a linha em `docs/adr/README.md`; obter a aceitação do responsável e mudar o estado para "Aceito (data)" (feito em 2026-12-10, durante o plano; registrar em `validation.md` na T002)
- [x] T002 Criar `specs/009-lucromarket-mvp/validation.md` (cabeçalho, ambiente: Node, pnpm, turbo, commit base, versão da modern-web-guidance; registro da aceitação do ADR 0013) no formato de `specs/008-printcost-mvp/validation.md`
- [x] T003 Criar `apps/lucromarket/web` espelhando a configuração de `apps/printcost/web` (sem importar código dele): `package.json` (`@nativcode/lucromarket-web`, scripts `dev`, `build` = `next build && csp-estatica out --form-action none`, `lint`, `typecheck`, `test`, `test:e2e` com os três projetos, `clean`; `engines`), `next.config.ts` (`output: "export"`, `trailingSlash: true`), `tsconfig.json`, `eslint.config.mjs` (`no-console` como erro, `no-restricted-syntax` para `dangerouslySetInnerHTML`), `postcss.config.mjs`, `vitest.config.ts`, `turbo.json` (outputs `.next/**`, `out/**`, tarefa `test:e2e`), `README.md` inicial (research §1)
- [x] T004 Declarar em `apps/lucromarket/web/package.json` as dependências da tabela de plan.md com as **mesmas versões exatas** do PrintCost; `pnpm install`; conferir no diff do `pnpm-lock.yaml` que só o importer novo mudou (research §2) e registrar o diff resumido e `pnpm audit --prod --audit-level high` em `validation.md`
- [x] T005 [P] Criar `apps/lucromarket/web/playwright.config.ts` (projetos `celular` 320 × 640, `celular-390` 390 × 844, `computador` 1440 × 900, porta 4178) e `apps/lucromarket/web/e2e/serve-static.mjs` (servidor do `out/`, tipos, rotas com barra final e 404 como no PrintCost; `/uso/calculo` responde 204 para os testes)
- [x] T006 [P] Copiar `InterVariable.woff2` e `OFL.txt` de `apps/printcost/web/src/app/fonts/` para `apps/lucromarket/web/src/app/fonts/`; registrar os SHA-256 (iguais aos de origem) em `validation.md` (research §14)
- [x] T007 Página mínima (`src/app/layout.tsx` com `lang="pt-BR"` e Inter via `next/font/local`; `src/app/page.tsx` com o `<h1>` "Descubra quanto realmente sobra de cada venda.") e `apps/lucromarket/web/e2e/inicial.spec.ts` (abre `/`, título visível, axe com `wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`; configuração reutilizada em `e2e/helpers.ts`); rodar lint, typecheck, test, build (conferir `csp-estatica: … páginas`) e `test:e2e` do app; registrar em `validation.md`

---

## Phase 2: Foundational (domínio e base visual)

**Purpose**: regras puras usadas por todas as histórias e a base de estilo. Nenhuma
história começa antes.

### Testes primeiro

- [x] T008 [P] Escrever `apps/lucromarket/web/src/domain/inteiros.test.ts`: `dividirMeioParaCima`, `dividirMeioLongeDoZero` (positivos, negativos, metade exata), `dividirTeto`, `linha` (16% de 129,90 = 20,78; 6% = 7,79); recusa de argumento não inteiro ou inseguro (contracts/dominio.md, "Aritmética")
- [x] T009 [P] Escrever `apps/lucromarket/web/src/domain/entrada.test.ts`: os 16 Cenários de entrada da spec como tabela; cada código de erro na ordem de contracts/dominio.md ("Entrada"); limites de research §5 em ±1 na última casa (R$ 1.000.000,00 e 1.000.000,01; 99,99 e 100; 99,9 e 99,95); preço 0 inválido e custo 0 válido; texto nunca reescrito (`data-model.md` EstadoPagina.precoVenda, EstadoPagina.custoProduto, EstadoPagina.margem, Cenario.comissao, Cenario.tarifaFixa, Cenario.impostos, Cenario.frete, Cenario.embalagem, Cenario.publicidade, Cenario.outros)
- [x] T010 [P] Escrever `apps/lucromarket/web/src/domain/calcular.test.ts`: os 12 cenários de lucro e preço da spec (REF, A, B, F, G, G2, H, C, C0, D, I, J) valor a valor; garantias 1–6 de contracts/dominio.md ("Garantias testadas"), com a força bruta "menor P a partir do qual" em janela de ±30.000 centavos para 10.000 entradas com semente fixa; equilíbrio acima do limite; teste com todos os campos no máximo (`data-model.md` ResultadoLucro.linhaComissao, ResultadoLucro.linhaImpostos, ResultadoLucro.custosOperacionais, ResultadoLucro.taxasPlataforma, ResultadoLucro.impostos, ResultadoLucro.totalDespesas, ResultadoLucro.lucro, ResultadoLucro.estado, ResultadoLucro.margemDecimos, ResultadoLucro.equilibrio, ResultadoPreco)
- [x] T011 [P] Escrever `apps/lucromarket/web/src/domain/comparar.test.ts`: cenários E, E2, E3 da spec; empate dos três; empate no menor prejuízo; cenário inválido e incompleto → `pendente` com os números; preço ou custo comuns inválidos; marketplace repetido (`data-model.md` Comparacao, Cenario.marketplace)
- [x] T012 [P] Escrever `apps/lucromarket/web/src/domain/formatar.test.ts`: `reais` (milhar, negativo com U+2212), `reaisDespesa`, `porcentagem` (22,2%, −10,0%, 0,0%, −79.930,0%) (contracts/dominio.md, "Formatação")
- [x] T013 [P] Escrever `apps/lucromarket/web/src/domain/resumo.test.ts`: textos de contracts/ui.md ("Resumo copiável") para REF (exemplo), A, B (prejuízo), F (equilíbrio), H (custos zerados), C (preço), E e E3 (comparação), sem marketplace; `null` sem resultado válido
- [x] T014 [P] Escrever `apps/lucromarket/web/src/domain/sinal.test.ts` e `exemplo.test.ts`: `deveEnviarSinal` verdadeiro só com resultado válido, sem exemplo e sem envio anterior; o estado inicial do exemplo reproduz o Cenário REF (`data-model.md` EstadoPagina.exemplo, EstadoPagina.sinalEnviado)

### Implementação

- [x] T015 Implementar `apps/lucromarket/web/src/domain/tipos.ts` com os tipos de data-model.md (`EstadoPagina`, `Cenario`, `Interpretado`, `ResultadoLucro`, `ResultadoPreco`, `Comparacao`)
- [x] T016 Implementar `apps/lucromarket/web/src/domain/inteiros.ts` até T008 passar (research §3)
- [x] T017 [P] Implementar `apps/lucromarket/web/src/domain/entrada.ts` até T009 passar (research §5)
- [x] T018 [P] Implementar `apps/lucromarket/web/src/domain/formatar.ts` até T012 passar
- [x] T019 Implementar `apps/lucromarket/web/src/domain/calcular.ts` (`calcularLucro`, `calcularPreco`, `equilibrio`; research §4; `data-model.md` ResultadoLucro.preco, ResultadoLucro.linhaComissao, ResultadoLucro.linhaImpostos, ResultadoLucro.custosOperacionais, ResultadoLucro.taxasPlataforma, ResultadoLucro.impostos, ResultadoLucro.totalDespesas, ResultadoLucro.lucro, ResultadoLucro.estado, ResultadoLucro.margemDecimos, ResultadoLucro.equilibrio, ResultadoLucro.itens, ResultadoPreco) até T010 passar; medir no Node o tempo do pior caso da busca (r = 99,99%) e de 10.000 cálculos e registrar
- [x] T020 Implementar `apps/lucromarket/web/src/domain/comparar.ts` (depois de T019) até T011 passar
- [x] T021 Implementar `apps/lucromarket/web/src/domain/resumo.ts` (depois de T018–T020) até T013 passar
- [x] T022 [P] Implementar `apps/lucromarket/web/src/domain/sinal.ts` e `apps/lucromarket/web/src/domain/exemplo.ts` até T014 passar
- [x] T023 [P] Tokens em `apps/lucromarket/web/src/app/globals.css`: tokens de research §15 com `light-dark()` e fallback, `divisoria`, foco, `accent-color`, `tabular-nums`, escala de três tamanhos no corpo e título da abertura (research §14), transições de 160 ms desligadas em `prefers-reduced-motion`; recalcular o contraste de cada par usado nos dois temas e registrar a tabela em `validation.md`
- [x] T024 [P] Componentes base em `apps/lucromarket/web/src/components/ui/` (Button com variantes primária, secundária e fantasma; Input com unidade interna; Label; Select nativo), `apps/lucromarket/web/src/components/icones.tsx` (SVG inline: loja, recibo, caixa, tendência, desfazer, alvo, informação, copiar; origem e licença no topo) e `apps/lucromarket/web/src/components/marca.tsx` (marca do LucroMarket em SVG, research §14)
- [x] T025 Verificação da fase: lint, typecheck, `vitest run` (todos os testes do domínio verdes), build; registrar em `validation.md`

**Checkpoint**: domínio completo e testado; base visual pronta.

---

## Phase 3: User Story 1 - Calcular o lucro de uma venda (Priority: P1) 🎯 MVP

**Goal**: preço, custo, taxas e despesas geram lucro, margem, total de despesas e preço de
equilíbrio, ao vivo, no modo "Quanto eu lucro".

**Independent Test**: preencher os Cenários A, B, F, G e H e conferir os resultados (spec
US1).

### Testes primeiro

- [x] T026 [P] [US1] Escrever `apps/lucromarket/web/e2e/us1-lucro.spec.ts`: cenários 1–7 da US1 em `celular` e `computador` (sem botão de calcular; A: R$ 24,00, 24,0%, R$ 76,00, R$ 70,37; B: "Prejuízo estimado" −R$ 5,00; F: "Sem lucro nem prejuízo"; opcionais vazios valem zero; orientação com obrigatório vazio; "Corrija os campos indicados" com inválido; G sem preço de equilíbrio, com a frase); escolher cada marketplace, inclusive "Outro", não altera nenhum campo de taxa ou despesa nem o resultado (FR-011); mensagens ao sair do campo e após pausa, sumindo quando válido; `aria-invalid` e `aria-describedby`; nenhuma rota de conta
- [x] T027 [P] [US1] Escrever `apps/lucromarket/web/e2e/inicial.spec.ts` (ampliar o da T007): o HTML exportado, sem JavaScript, já mostra o exemplo (selo "Exemplo", R$ 28,83, "22,2% de margem", R$ 92,95, "Valores ilustrativos…"); ao editar um campo o selo some e a nota muda (FR-054)

### Implementação

- [x] T028 [US1] Implementar o estado em `apps/lucromarket/web/src/components/calculadora.tsx` (`useReducer` com as transições de data-model.md; resultados calculados a cada render; tocados por campo com `blur` e pausa de 1.000 ms; região `aria-live` de erros; research §6; `data-model.md` EstadoPagina.modo, EstadoPagina.exemplo, EstadoPagina.precoVenda, EstadoPagina.custoProduto, EstadoPagina.cenarios, EstadoPagina.tocados)
- [x] T029 [US1] Implementar `apps/lucromarket/web/src/components/formulario/campo-numerico.tsx` (rótulo, unidade dentro do campo e ajuda por `aria-describedby`, `inputmode="decimal"`, mensagens de contracts/ui.md) e os cartões "Marketplace e preço", "Taxas da venda" e "Custos por unidade" em `apps/lucromarket/web/src/components/formulario/` com o seletor de marketplace e as ajudas de contracts/ui.md ("Campos"; guias `forms`, `validate-input-after-interaction`, `accessible-error-announcement`; `data-model.md` Cenario.marketplace, Cenario.comissao, Cenario.tarifaFixa, Cenario.impostos, Cenario.frete, Cenario.embalagem, Cenario.publicidade, Cenario.outros)
- [x] T030 [US1] Implementar `apps/lucromarket/web/src/components/resultado/painel.tsx` (painel nos três estados com `painel-lucro`, `painel-equilibrio`, `painel-prejuizo`, selo de margem, "por unidade", selo "Exemplo"), `resultado/equilibrio.tsx` (valor ou frase) e `resultado/nota.tsx` (ilustrativos × estimados), com `role="status"` anunciando após 1.000 ms estáveis (research §8; contracts/ui.md, "Resultado: Quanto eu lucro"; `data-model.md` ResultadoLucro.estado, ResultadoLucro.margemDecimos, ResultadoLucro.equilibrio)
- [x] T031 [US1] Compor `apps/lucromarket/web/src/app/page.tsx` com `components/cabecalho.tsx`, abertura, "Dados da venda", "Resultado da venda" e `components/rodape.tsx` (contracts/ui.md, "Calculadora: ordem do documento"); o estado inicial é o exemplo (research §11); rodar T026 e T027 até passarem; lint, typecheck, test, build, `test:e2e`; medir o JS inicial (meta ≤ 200 KB gzip) e registrar em `validation.md`

**Checkpoint**: MVP funcional — lucro de uma venda.

---

## Phase 4: User Story 3 - Entender para onde vai o preço (Priority: P1)

**Goal**: composição por grupos, expansível, com barra e lista; prejuízo representado sem
depender de cor.

**Independent Test**: exemplo inicial contra a referência; Cenário B; teclado e leitor de
tela (spec US3).

- [x] T032 [P] [US3] Escrever `apps/lucromarket/web/e2e/us3-composicao.spec.ts`: cenários 1–5 da US3 (lista com Preço de venda, Custos operacionais − R$ 68,50, Taxas da plataforma − R$ 24,78, Impostos − R$ 7,79, Total de despesas R$ 101,07, Lucro líquido R$ 28,83; soma fecha; grupos expansíveis com os itens; barra `aria-hidden`; no prejuízo, marca do preço, hachura e rótulo "Prejuízo"); axe nos estados lucro e prejuízo
- [x] T033 [US3] Implementar `apps/lucromarket/web/src/components/resultado/composicao.tsx` (barra em CSS e lista com `<details>` não exclusivos por grupo; research §9; contracts/ui.md, lista da composição; `data-model.md` ResultadoLucro.custosOperacionais, ResultadoLucro.taxasPlataforma, ResultadoLucro.impostos, ResultadoLucro.totalDespesas, ResultadoLucro.lucro, ResultadoLucro.itens); rodar T032 até passar e registrar

---

## Phase 5: User Story 2 - Descobrir o preço de venda pela margem desejada (Priority: P1)

**Goal**: modo "Que preço cobrar" e troca de modo preservando valores.

**Independent Test**: Cenários C, C0, D, I e J; trocar de modo e voltar sem perder valores
(spec US2, FR-030).

- [x] T034 [P] [US2] Escrever `apps/lucromarket/web/e2e/us2-preco.spec.ts`: cenários 1–7 da US2 (C: R$ 101,78, lucro R$ 25,45, 25,0%, total R$ 76,33, equilíbrio R$ 70,37; C0 igual ao equilíbrio com o texto de margem 0%; D, I e J com as mensagens de contracts/ui.md; margem vazia → orientação; margem com 2 casas inválida); troca de modo pelas setas no grupo de rádios; valores comuns preservados nas duas direções e o preço sugerido nunca no campo de preço (tabela "Compartilhamento entre modos" da spec)
- [x] T035 [US2] Implementar `apps/lucromarket/web/src/components/modo.tsx` (grupo de rádios estilizado como controle segmentado, estado inicial no HTML, indicador além da cor, rolagem interna se não couber; research §7; `data-model.md` EstadoPagina.modo)
- [x] T036 [US2] Implementar o cartão "Marketplace e margem" em `apps/lucromarket/web/src/components/formulario/` e o resultado do modo em `apps/lucromarket/web/src/components/resultado/painel.tsx` (estados e mensagens de contracts/ui.md, "Resultado: Que preço cobrar"; `data-model.md` EstadoPagina.margem, ResultadoPreco); rodar T034 até passar e registrar

---

## Phase 6: User Story 6 - Começar uma nova simulação (Priority: P1)

**Goal**: "Limpar" esvazia os três modos sem confirmação.

**Independent Test**: preencher os três modos, limpar e conferir campos, cenários, tema e
modo (spec US6).

- [x] T037 [P] [US6] Escrever `apps/lucromarket/web/e2e/us6-limpar.spec.ts`: cenários 1–4 da US6 nos modos "Quanto eu lucro" e "Que preço cobrar" (tudo vazio, marketplace "Não informado", sem resultado; tema e modo mantidos; foco no primeiro campo do modo; "Simulação limpa" anunciado; exemplo não volta; sem diálogo)
- [x] T038 [US6] Implementar o botão "Limpar" (secundário, ao lado de "Dados da venda", ícone + texto) e a transição `limpar` em `apps/lucromarket/web/src/components/calculadora.tsx` (`data-model.md` EstadoPagina.terceiroAtivo, EstadoPagina.tocados, EstadoPagina.exemplo); rodar T037 até passar e registrar

---

## Phase 7: User Story 8 - Usar no celular e no computador (Priority: P1)

**Goal**: 320 px a computador, teclado e leitor de tela, nos dois modos já existentes.

**Independent Test**: "Quanto eu lucro" e "Que preço cobrar" em 320, 390 e 1440 px, só
teclado (spec US8).

- [x] T039 [P] [US8] Escrever `apps/lucromarket/web/e2e/us8-dispositivos.spec.ts`: sem rolagem horizontal da página em 320 px nos modos e estados; uma coluna no celular com o resultado depois do formulário; duas colunas a partir de 1024 px com resultado `sticky`; ordem de foco igual à visual; foco visível; alvos ≥ 44 px no celular; `<noscript>` presente
- [x] T040 [US8] Ajustar o layout em `apps/lucromarket/web/src/app/page.tsx`, `globals.css` e cartões do formulário (grades de campos de research §16, largura máxima, `sticky`) até T039 passar; conferir contra `referencia-visual.png` em 1440 px e registrar capturas em `validation.md`

**Checkpoint**: todas as histórias P1 prontas (exceto o modo de comparação, P2).

---

## Phase 8: User Story 4 - Comparar marketplaces (Priority: P2)

**Goal**: 2 ou 3 cenários com preço e custo comuns e classificação.

**Independent Test**: Cenários E, E2 e E3; acrescentar e remover o 3º; cenário inválido
(spec US4).

- [x] T041 [P] [US4] Escrever `apps/lucromarket/web/e2e/us4-comparar.spec.ts`: cenários 1–7 da US4 (E: "Maior lucro: Cenário 1 (Mercado Livre)" com lucros R$ 40,00 e R$ 38,00; E2: empate; E3: "Menor prejuízo: Cenário 2"; cenário inválido identificado, válidos com resultado, sem classificação; acrescentar e remover o 3º com o foco de research §10; marketplace repetido); Cenário 1 com os mesmos valores de "Quanto eu lucro"; "Limpar" na comparação: 3º cenário removido, 2 cenários vazios, preço e custo vazios, sem classificação (US6, cenário 1); sem rolagem horizontal em 320 px; axe
- [x] T042 [US4] Implementar `apps/lucromarket/web/src/components/formulario/cenario.tsx` (`<article>`, `<h3>`, campos com rótulo acessível incluindo o número, resultado no pé, `container-type: inline-size`; guia `card`), o cartão "Produto" e `apps/lucromarket/web/src/components/resultado/comparacao.tsx` (linha de classificação com `role="status"`, destaque por texto) com as transições `acrescentarCenario` e `removerCenario` (research §10; contracts/ui.md, "Resultado: Comparar marketplaces"; `data-model.md` EstadoPagina.cenarios, EstadoPagina.terceiroAtivo, Comparacao); rodar T041 até passar e registrar

---

## Phase 9: User Story 5 - Copiar o resultado (Priority: P2)

**Goal**: texto copiado por modo, com retorno acessível e alternativa na falha.

**Independent Test**: copiar em cada modo e colar; simular falha (spec US5).

- [x] T043 [P] [US5] Escrever `apps/lucromarket/web/e2e/us5-copiar.spec.ts`: cenários 1–8 da US5 (texto de cada modo igual ao de contracts/ui.md com permissão concedida; "Resultado copiado" no `role="status"`; falha com `writeText` rejeitando → mensagem e `<textarea readonly>` selecionado e focado; botão ausente sem resultado válido; exemplo com "Valores ilustrativos")
- [x] T044 [US5] Implementar `apps/lucromarket/web/src/lib/copiar.ts` e `apps/lucromarket/web/src/components/resultado/copiar.tsx` (guia `copy-button`; research §12) usando `textoResumo`; rodar T043 até passar e registrar

---

## Phase 10: User Story 7 - Entender os termos financeiros (Priority: P3)

**Goal**: ajudas junto aos campos e página de Perguntas frequentes.

**Independent Test**: ajudas acessíveis; Perguntas frequentes pelo rodapé com os temas
obrigatórios (spec US7).

- [x] T045 [P] [US7] Escrever `apps/lucromarket/web/e2e/paginas.spec.ts`: rodapé com Perguntas frequentes, Privacidade, Termos e NativCode em todas as páginas, `aria-current` na atual; cada página com seu `<h1>`, um único `<h1>`, metadados próprios, axe; Perguntas frequentes cobre os quatro temas da US7, cenário 2, e a explicação do centavo (spec, "Conflitos", item 4); ajudas dos campos presentes e ligadas por `aria-describedby`
- [x] T046 [US7] Escrever os textos de Perguntas frequentes, Privacidade (FR-052) e Termos (FR-053) em `apps/lucromarket/web/src/content/paginas.ts` e as páginas `src/app/perguntas-frequentes/page.tsx`, `src/app/privacidade/page.tsx`, `src/app/termos/page.tsx` com `components/pagina-de-texto.tsx`; rodar T045 até passar
- [x] T047 **(responsável)** Aprovar os textos das três páginas e das ajudas dos campos; registrar a aprovação em `validation.md`

---

## Phase 11: Tema, sinal, SEO e marca

**Purpose**: FR-006, FR-057, NFR-011 e identidade (UX-001).

- [x] T048 [P] Escrever `apps/lucromarket/web/e2e/tema.spec.ts`: claro sem escolha (mesmo com o sistema escuro), escuro guardado e mantido ao recarregar sem piscar, voltar ao claro remove a chave, armazenamento bloqueado sem erro, axe nos dois temas
- [x] T049 Implementar `apps/lucromarket/web/src/components/theme-script.ts`, `theme-toggle.tsx` e `src/lib/tema.ts` (research §13; guia `dark-mode-toggle`) até T048 passar
- [x] T050 [P] Escrever `apps/lucromarket/web/e2e/privacidade.spec.ts`: requisições do fluxo completo (três modos, limpar, copiar, tema) — só `/uso/calculo`, uma vez, sem consulta nem corpo, nunca com o exemplo; `localStorage`, `sessionStorage`, IndexedDB e cookies só com `lucromarket-tema`; nada no endereço
- [x] T051 Implementar `apps/lucromarket/web/src/lib/sinal.ts` e o disparo em `calculadora.tsx` (research §17; `data-model.md` EstadoPagina.sinalEnviado) até T050 passar
- [x] T052 [P] Escrever `apps/lucromarket/web/e2e/csp.spec.ts`: nenhuma violação de CSP nas quatro páginas e na 404; texto com `<script>` digitado em campos não executa
- [x] T053 [P] Metadados e SEO: `src/app/metadados.ts`, `robots.ts`, `sitemap.ts` (quatro páginas), dados estruturados `WebApplication`, `icon.svg`, `apple-icon.png`, `opengraph-image.png` e `.alt.txt` derivados da marca (research §14, §21); `not-found.tsx`
- [x] T054 [P] Escrever `apps/lucromarket/web/e2e/desempenho.spec.ts`: atualização ≤ 100 ms com CPU 4× (digitar → texto do lucro), também no pior caso da busca (comissão + impostos = 99,99%); soma do JS inicial ≤ 200 KB gzip
- [x] T055 Revisão visual completa contra `referencia-visual.png` e as "Diferenças deliberadas" (estados vazio, exemplo, preenchido, erro, prejuízo, equilíbrio, preço, comparação, copiado), nos dois temas, em 320, 390 e 1440 px, pelo MCP `chrome-devtools` sobre o build estático; registrar como pré-verificação em `validation.md`
- [x] T056 **(responsável)** Aprovar a revisão visual da T055 (identidade, marca e telas); registrar em `validation.md`

---

## Phase 12: Publicação (unidade `lucromarket`)

**Purpose**: sétima unidade da spec 005, métricas sem IP, rollback (FR-055 a FR-057).
Seguir a skill `nova-unidade-estatica`.

### Testes primeiro

- [x] T057 [P] Acrescentar casos da unidade `lucromarket` em `infra/ci/precisa-publicar.test.mjs`, `infra/ci/empacotar.test.mjs` (cinco arquivos obrigatórios), `infra/ci/smoke.test.mjs` (páginas, `/uso/calculo` 204, `POST` 405), `infra/ci/apps-e2e.test.mjs`, `infra/ci/workflow.test.mjs` e `infra/servidor/publicar.test.mjs` (contracts/publicacao.md)
- [x] T058 [P] Acrescentar em `infra/servidor/visitas.test.mjs` os casos de `lucromarket` (três colunas, `GET /uso/calculo 204` contado, robôs fora, saída das outras unidades inalterada) e o teste estático de `infra/nginx/lucromarket.nativcode.com.br.conf` (formato de log sem IP, referer, consulta nem user agent fora do `map`; `location = /uso/calculo` sem `deny` nem `limit_req`)

### Implementação

- [x] T059 Acrescentar `lucromarket` em `infra/ci/precisa-publicar.mjs`, `infra/ci/empacotar.mjs`, `infra/ci/smoke.mjs`, `infra/ci/apps-e2e.mjs` e `infra/servidor/publicar.mjs` até T057 passar
- [x] T060 Acrescentar `lucromarket` em `infra/servidor/visitas.sh` até T058 passar; `shellcheck` sem avisos
- [x] T061 [P] Criar `infra/nginx/lucromarket.nativcode.com.br.conf` (cópia autocontida do arquivo do PrintCost com o nome trocado) e `infra/servidor/logrotate-lucromarket`
- [x] T062 Atualizar `.github/workflows/principal.yml` (E2E por app, pacote e artefato `pacote-lucromarket`, job `publicar-lucromarket` com grupo `producao-lucromarket`, opções no `workflow_dispatch` e no `reverter`) com as actions fixadas pelo SHA (ADR 0003); `node --test "infra/**/*.test.mjs"` verde
- [x] T063 Atualizar `infra/README.md` (seção do LucroMarket com os 12 passos, cada um com fazer, conferir e desfazer; `visitas.sh lucromarket`); registrar em `validation.md`
- [x] T064 **(responsável)** Preparar o servidor: passos 1–9 de contracts/publicacao.md (levantamento, DNS `A lucromarket` sem `AAAA`, pasta, `publicar.mjs` novo com SHA-256 antes do merge, certificado, pasta de registros, snapshot autorizado e Nginx com `nginx -t`, logrotate, `visitas.sh`); colar as saídas e registrá-las em `validation.md`
- [x] T065 **(responsável)** Abrir o PR, conferir o `verificar` verde, fazer o merge e a primeira publicação (`workflow_dispatch` com `lucromarket`); conferir `/uso/calculo` → 204 e a linha no registro sem IP; registrar o job e o smoke em `validation.md` (SC-013)
- [x] T066 **(responsável)** Rollback de verificação (`reverter lucromarket`, depois `publicar lucromarket`), conferindo que as outras unidades não mudaram; `sudo bash visitas.sh lucromarket 7` sem IP nem valores; levantamento depois; registrar em `validation.md` (SC-013, SC-014)

---

## Phase 13: Site institucional

**Purpose**: o LucroMarket no portfólio, só depois da verificação em produção (FR-058).

- [x] T067 Depois de T065 e T066 registrados: acrescentar a entrada `lucromarket` em `apps/site/web/src/content/produtos.ts` (research §23), o ícone novo em `IconeProduto` e no componente de ícones do site, e atualizar os testes do site para cinco produtos (carrossel incluído); rodar lint, typecheck, test, build e `test:e2e` do site; registrar em `validation.md`
- [x] T068 **(responsável)** Aprovar descrição e benefício do card; fazer o merge; conferir a publicação do `site` (smoke ok, demais unidades "sem mudança") e o link do card em produção; registrar em `validation.md` (SC-015)

---

## Final Phase: Polish & Cross-Cutting Concerns

- [x] T069 [P] Atualizar `README.md` da raiz (tabela de aplicações, estrutura com `apps/lucromarket/web`, sétima unidade), `CLAUDE.md` (estrutura, comandos do LucroMarket, porta 4178, `visitas.sh lucromarket`) e `apps/lucromarket/web/README.md` (comandos, um teste isolado, limitações)
- [x] T070 [P] Acrescentar evidências da implementação no fim de `docs/adr/0013-lucromarket-architecture.md`
- [x] T071 Rodar `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, `pnpm format:check`, os E2E de todos os apps e `pnpm audit --prod --audit-level high`; registrar também `pnpm exec turbo run build --filter=@nativcode/lucromarket-web` mostrando só o pacote e suas dependências `workspace:`; medir LCP, CLS, INP e JS nos quatro perfis de `CLAUDE.md` (pré-verificação, servidor local sem compressão); registrar em `validation.md` (SC-009, NFR-016)
- [x] T072 **(responsável)** Verificações manuais: leitor de tela, Safari e Firefox, Android e iOS (teclado decimal, copiar, tema, comparação), usabilidade com pessoas reais depois da publicação (SC-002, SC-008); registrar em `validation.md`
- [x] T073 Revisar a cobertura da spec em `validation.md`: cada FR, NFR, RN, UX e SC com teste ou evidência, ou pendente com o motivo; conferir item a item "Fora do escopo" contra a página e o código (SC-016)
- [x] T074 **(responsável)** Conferir a Definition of Done da Constitution e registrar o resultado em `validation.md`

---

## Dependencies & Execution Order

### Phases

- **Setup (1)** → **Foundational (2)** → histórias.
- **US1 (3)** é o MVP e a base das demais (estado, campos, painel, exemplo).
- **US3 (4)** depende de US1 (painel). **US2 (5)** depende de US1 e US3 (mesmos cartões de
  resultado). **US6 (6)** depende de US2 (limpa os modos existentes; o teste da comparação
  entra na US4). **US8 (7)** depende de US1–US3.
- **US4 (8)** depende de US2 (troca de modo) e reaproveita os campos de US1; **US5 (9)**
  depende de US2 e, para o texto da comparação, de US4. **US7 (10)** depende de US1
  (ajudas) e do rodapé.
- **Phase 11**: tema a qualquer momento depois de T023; sinal depois de US4 (regra de
  "resultado válido" nos três modos); T055 depois de todas as histórias.
- **Publicação (12)**: código (T057–T063) pode correr em paralelo às histórias; T064–T066
  só depois de T047 e T056 (aprovações). **Site (13)** só depois de T066. **Final** por
  último.

### Within each story

Testes escritos e vistos falhando → implementação → teste verde → registro em
`validation.md`.

### Parallel opportunities

- Phase 1: T005 e T006 juntos.
- Phase 2: T008–T014 (testes) juntos; depois T017, T018 e T022 juntos (após T015 e T016);
  T023 e T024 a qualquer momento da fase.
- Testes E2E marcados [P] de cada história podem ser escritos em paralelo.
- US5 (T043–T044) e US7 (T045–T046) podem seguir em paralelo depois de US4.
- Phase 11: T048, T050, T052, T053, T054 juntos.
- Phase 12: T057, T058, T061 juntos, em paralelo às histórias.

## Parallel Example: Foundational

```text
T008 inteiros.test.ts   T009 entrada.test.ts   T010 calcular.test.ts   T011 comparar.test.ts
T012 formatar.test.ts   T013 resumo.test.ts    T014 sinal/exemplo.test.ts
→ T015 tipos → T016 inteiros → T017 entrada  T018 formatar  T022 sinal/exemplo
→ T019 calcular → T020 comparar → T021 resumo
```

## Parallel Example: US1

```text
T026 us1-lucro.spec.ts   T027 inicial.spec.ts
→ T028 calculadora.tsx → T029 formulario/ → T030 resultado/ → T031 page.tsx
```

## Implementation Strategy

### MVP first

1. Phases 1 e 2 (app e domínio completos, com os 31 cenários verdes).
2. Phase 3 (US1): lucro de uma venda com o exemplo inicial. **Parar e validar**: Cenários
   A, B, F, G, H na tela.
3. Phases 4–7 (US3, US2, US6, US8): todas as histórias P1.

### Incremental delivery

4. US4 (comparação) e US5 (copiar), P2.
5. US7 (páginas e ajudas), P3, com os textos aprovados.
6. Tema, sinal, SEO, marca e revisão visual aprovada.
7. Publicação, site e fechamento.

Cada fase termina com lint, typecheck, testes, build e E2E do app verdes e registrados.
