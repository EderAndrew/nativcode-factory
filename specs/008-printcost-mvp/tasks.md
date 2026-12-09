---
description: "Tasks — 008 PrintCost MVP"
---

# Tasks: PrintCost MVP

**Input**: `specs/008-printcost-mvp/` (spec.md, plan.md, research.md, data-model.md,
contracts/ui.md, contracts/dominio.md, contracts/publicacao.md, quickstart.md)

**Prerequisites**: spec e plan.md; **ADR 0011 aceito pelo responsável** (T001). Branch
`008-printcost-mvp`.

**Tests**: pedidos pela spec (NFR-004, SC-003, SC-004, SC-007, SC-011, SC-012, SC-015) e
pela Constitution VII. Testes (Vitest, `node:test`, Playwright + axe) são escritos
**antes** da implementação correspondente e vistos falhando.

**Evidência**: toda saída de comando vai para `specs/008-printcost-mvp/validation.md`
(T002). Nenhuma tarefa é marcada `[x]` sem evidência registrada (saída real).

**Interface**: antes de cada tarefa de tela, consultar a skill `modern-web-guidance`
(CLAUDE.md, "Interface web") com os guias de research §24 e registrar a versão.

**Servidor e GitHub**: tarefas **(responsável)** são feitas pelo responsável seguindo
`infra/README.md`; o agente escreve código, modelos e documentação e confere as saídas
coladas por ele. Nunca registrar IP do servidor, chaves ou segredos. Tarefa manual ou de
aprovação só é marcada com a evidência da execução.

**Turborepo** (AGENTS.md): antes de mexer em `turbo.json`, ler `docs/` do pacote
instalado.

**Citações**: limites e casas por campo em research §4; restrições de campo em
`data-model.md` (`EstadoCalculadora.<campo>`, `Campo.<atributo>`, `Componente.<atributo>`,
`Resultado.<atributo>`, `Configuracoes.<atributo>`, `PreferenciaTema`, `SinalCalculo`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: User Story da spec.md (US1–US7)

---

## Phase 1: Setup

**Purpose**: aprovação estrutural e app criado e verificável.

- [x] T001 Escrever `docs/adr/0011-printcost-architecture.md` (estado "Proposto"; conteúdo de plan.md "ADRs planejados" e research §3, §11, §13, §17, §18, §19, §22: nível A com frações exatas, preferências locais por opção explícita, sinal anônimo `GET /uso/calculo` com limites de privacidade e verificação, exceção do script de tema, emenda à lista de unidades do ADR 0008, `visitas.sh` com três colunas para `printcost`, validação só no cliente) e a linha no índice `docs/adr/README.md`; obter a aceitação do responsável e mudar o estado para "Aceito (data)"; sem aceitação, parar aqui
- [x] T002 Criar `specs/008-printcost-mvp/validation.md` (cabeçalho, ambiente: Node, pnpm, turbo, commit base, versão do modern-web-guidance) no formato de `specs/007-orcapro-mvp/validation.md`
- [x] T003 Criar `apps/printcost/web` espelhando a configuração de `apps/orcapro/web` (sem importar código dele): `package.json` (`@nativcode/printcost-web`, scripts `dev`, `build` = `next build && csp-estatica out --form-action none`, `lint`, `typecheck`, `test`, `test:e2e`, `clean`; `engines`), `next.config.ts` (`output: "export"`, `trailingSlash` como no OrçaPro), `tsconfig.json`, `eslint.config.mjs` (`no-console` como erro, `no-restricted-syntax` para `dangerouslySetInnerHTML`), `postcss.config.mjs`, `vitest.config.ts`, `turbo.json` (outputs `.next/**`, `out/**`, tarefa `test:e2e`), `README.md` inicial (research §1)
- [x] T004 Declarar em `apps/printcost/web/package.json` as dependências da tabela de plan.md com as **mesmas versões exatas** do OrçaPro (sem `jspdf` e `pdfjs-dist`); `pnpm install`; conferir no diff do `pnpm-lock.yaml` que só o importer novo mudou (research §2) e registrar o diff resumido e `pnpm audit --prod --audit-level high` em `validation.md`
- [x] T005 [P] Criar `apps/printcost/web/playwright.config.ts` (projetos `celular` 320 × 640, `celular-390` 390 × 844, `computador` 1440 × 900, porta 4177) e `apps/printcost/web/e2e/serve-static.mjs` (servidor do `out/`, tipos e 404 como no OrçaPro; `/uso/calculo` responde 204 para os testes)
- [x] T006 [P] Copiar `InterVariable.woff2` e `OFL.txt` de `apps/orcapro/web/src/app/fonts/` para `apps/printcost/web/src/app/fonts/`; registrar os SHA-256 (iguais aos de origem) em `validation.md` (research §14)
- [x] T007 Página mínima (`src/app/layout.tsx` com `lang="pt-BR"` e Inter via `next/font/local`; `src/app/page.tsx` com o `<h1>` "Quanto custa sua impressão 3D?") e `apps/printcost/web/e2e/inicial.spec.ts` (abre `/`, título visível, axe com `wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`; configuração reutilizada por todos os E2E em `e2e/helpers.ts`); rodar lint, typecheck, test, build (conferir `csp-estatica: … páginas`) e `test:e2e` do app; registrar em `validation.md`

---

## Phase 2: Foundational (domínio e base visual)

**Purpose**: regras puras usadas por todas as histórias e a base de estilo. Nenhuma
história começa antes.

### Testes primeiro

- [x] T008 [P] Escrever `apps/printcost/web/src/domain/fracao.test.ts`: redução e sinal, `somar`, `multiplicar`, `dividir`, `arredondar` meio para cima (0,825 → 0,83; 0,1125 → 0,11; 3,4485 → 3,45), `tetoCentavos` (27,0833… → 27,09; 125 exato não sobe) (contracts/dominio.md, "Frações")
- [x] T009 [P] Escrever `apps/printcost/web/src/domain/entrada.test.ts`: cenários E1–E15 da spec como tabela; cada código de erro na ordem de contracts/dominio.md ("Entrada"); regra e limites de cada campo de research §4 em ±1 unidade da última casa; `1.000` inválido (milhar) nos gramas e válido na tarifa; texto nunca reescrito (`data-model.md` Campo.texto; EstadoCalculadora.precoRolo, EstadoCalculadora.pesoRolo, EstadoCalculadora.consumo, EstadoCalculadora.horas, EstadoCalculadora.minutos, EstadoCalculadora.potencia, EstadoCalculadora.tarifa, EstadoCalculadora.valorImpressora, EstadoCalculadora.vidaUtil, EstadoCalculadora.maoDeObra, EstadoCalculadora.embalagem, EstadoCalculadora.outros, EstadoCalculadora.margem, EstadoCalculadora.taxas)
- [x] T010 [P] Escrever `apps/printcost/web/src/domain/calcular.test.ts`: cenários C1–C13 da spec como tabela (centavos, kWh, preço, taxas, lucro, margem efetiva, estado e motivo de cada componente); garantias 1–11 de contracts/dominio.md ("Cálculo"); prioridade da orientação de FR-018; teste combinatório (vazio, válido, inválido em cada campo; desgaste ligado e desligado) sem `NaN`, infinito ou negativo (`data-model.md` Componente.estado, Componente.motivo, Componente.participacao, Resultado.custo, Resultado.venda, EstadoCalculadora.desgasteAtivo)
- [x] T011 [P] Escrever `apps/printcost/web/src/domain/formatar.test.ts`: `moeda`, `percentual`, `kwh`, `tempo` (`5 h 30 min`, `45 min`, `30 h`), `gramas` (contracts/dominio.md, "Formatação")
- [x] T012 [P] Escrever `apps/printcost/web/src/domain/resumo.test.ts`: texto de contracts/ui.md ("Resumo copiável") para C1, C2 (sem preço), C3 (margem 0%), C4 e C11 (não considerados), sem tempo; `null` sem custo total (`data-model.md` ResumoCopiavel)
- [x] T013 [P] Escrever `apps/printcost/web/src/domain/configuracoes.test.ts`: ida e volta; campo vazio e ausente; descarte com JSON inválido, não objeto, `versao` diferente de 1, `desgaste` não booleano, texto inválido, `__proto__`/`constructor` sem efeito, chaves extras ignoradas, conteúdo > 2 KB (`data-model.md` Configuracoes.versao, Configuracoes.campos, Configuracoes.desgaste)
- [x] T014 [P] Escrever `apps/printcost/web/src/domain/sinal.test.ts`: `deveEnviarSinal` verdadeiro só com custo > 0, sem exemplo e sem envio anterior; falso com custo zero, custo bloqueado, exemplo ativo ou já enviado (`data-model.md` SinalCalculo, EstadoCalculadora.sinalEnviado, EstadoCalculadora.exemplo)

### Implementação

- [x] T015 Implementar `apps/printcost/web/src/domain/tipos.ts` com os tipos de data-model.md (`Fracao`, `Interpretado`, `EstadoCalculadora`, `Componente`, `Resultado`, `Configuracoes`)
- [x] T016 Implementar `apps/printcost/web/src/domain/fracao.ts` até T008 passar (research §3)
- [x] T017 [P] Implementar `apps/printcost/web/src/domain/entrada.ts` (regras por campo de research §4) até T009 passar (`data-model.md` Campo.texto)
- [x] T018 [P] Implementar `apps/printcost/web/src/domain/formatar.ts` até T011 passar
- [x] T019 Implementar `apps/printcost/web/src/domain/calcular.ts` até T010 passar (research §3 e §5; `data-model.md` Componente.estado, Componente.motivo, Componente.participacao, Resultado.custo, Resultado.venda); medir no Node o tempo de 10.000 cálculos e registrar
- [x] T020 Implementar `apps/printcost/web/src/domain/resumo.ts` (usa `formatar` e `calcular`; depois de T018 e T019) até T012 passar (`data-model.md` ResumoCopiavel)
- [x] T021 [P] Implementar `apps/printcost/web/src/domain/configuracoes.ts` (construção campo a campo, sem espalhar o objeto lido) até T013 passar (`data-model.md` Configuracoes.versao, Configuracoes.campos, Configuracoes.desgaste)
- [x] T022 [P] Implementar `apps/printcost/web/src/domain/sinal.ts` até T014 passar
- [x] T023 [P] Tokens em `apps/printcost/web/src/app/globals.css`: tokens semânticos de research §15 com `light-dark()` e fallback, `divisoria`, foco, `accent-color`, `tabular-nums`; recalcular o contraste de cada par usado nos dois temas e registrar a tabela em `validation.md`
- [x] T024 [P] Componentes base em `apps/printcost/web/src/components/ui/` (Button com variantes primária, secundária e fantasma; Input; Label; Checkbox), `apps/printcost/web/src/components/icones.tsx` (SVG inline, origem e licença no topo) e `apps/printcost/web/src/components/marca.tsx` (marca do PrintCost em SVG, research §14)
- [x] T025 Verificação da fase: lint, typecheck, `vitest run` (todos os testes do domínio verdes), build; registrar em `validation.md`

**Checkpoint**: domínio completo e testado; base visual pronta.

---

## Phase 3: User Story 1 - Calcular o custo de produção (Priority: P1) 🎯 MVP

**Goal**: material, tempo e energia geram o custo total com cada componente e os não
considerados identificados, sem margem.

**Independent Test**: preencher material, tempo e energia sem margem e conferir C1, C4,
C5, C8, C10 e C11 (spec US1).

### Testes primeiro

- [x] T026 [P] [US1] Escrever `apps/printcost/web/e2e/us1-custo.spec.ts`: cenários 1–9 da US1 em `celular` e `computador` (sem botão de calcular; energia "não considerada" com o motivo; nunca R$ 0,00 para não considerado; custo sem margem; ajudas do consumo e da potência); estados de contracts/ui.md ("Resultado") para faltam dados, campo inválido e custo zero; mensagem ao sair do campo e após pausa, sumindo quando válido; `aria-invalid` e `aria-describedby`; nenhuma rota de conta

### Implementação

- [x] T027 [US1] Implementar o estado em `apps/printcost/web/src/components/calculadora.tsx` (`useReducer`; `calcular` a cada render; tocados por campo com `blur` e pausa de 1.000 ms; região `aria-live` de erros preenchida 500 ms após o `blur`; research §5; `data-model.md` EstadoCalculadora.precoRolo, EstadoCalculadora.pesoRolo, EstadoCalculadora.consumo, EstadoCalculadora.horas, EstadoCalculadora.minutos, EstadoCalculadora.potencia, EstadoCalculadora.tarifa, Campo.tocado)
- [x] T028 [US1] Implementar `apps/printcost/web/src/components/secoes/campo-numerico.tsx` (rótulo, unidade e ajuda por `aria-describedby`, `inputmode`, mensagem de contracts/ui.md, "Mensagens de campo") e as seções 01 Material e 02 Impressão (`<fieldset>` do tempo) em `apps/printcost/web/src/components/secoes/` (guias `forms`, `validate-input-after-interaction`, `accessible-error-announcement`)
- [x] T029 [US1] Implementar o painel `apps/printcost/web/src/components/resultado/painel.tsx` com custo total em destaque, lista de componentes (valor, kWh, "não considerado: motivo"), estados e orientação de FR-018, indicação "Atualizado" (`aria-hidden`) e `role="status"` com anúncio após 1.000 ms estáveis (research §6; `data-model.md` Componente.estado, Componente.motivo, Resultado.custo)
- [x] T030 [US1] Compor em `apps/printcost/web/src/app/page.tsx` com `apps/printcost/web/src/components/cabecalho.tsx`, abertura e `apps/printcost/web/src/components/rodape.tsx` (contracts/ui.md, "Estrutura e ordem de foco"); rodar T026 até passar; lint, typecheck, test, build, `test:e2e`; medir JS inicial (soma dos scripts de `out/index.html`, meta ≤ 200 KB gzip, revista de 150 KB pelo responsável em 2026-12-08) e registrar em `validation.md`

**Checkpoint**: MVP funcional — custo de produção de uma peça.

---

## Phase 4: User Story 2 - Calcular o preço de venda (Priority: P1)

**Goal**: margem e taxas geram preço, taxas, lucro e margem efetiva.

**Independent Test**: com custo válido, variar margem e taxas e conferir C1–C3, C5–C9
(spec US2).

- [x] T031 [P] [US2] Escrever `apps/printcost/web/e2e/us2-preco.spec.ts`: cenários 1–7 da US2 (C1: R$ 27,09 / R$ 2,71 / R$ 8,13 / 30,01%; nota de margem × acréscimo; margem 0% com aviso; taxas vazias = 0%; soma 100% com mensagem; custo + taxas + lucro = preço na tela; custo, preço e lucro identificados por texto); taxas em `<details>` fechado com resumo "Taxas: x%"; aviso de estimativa (RN-010) e dica "Seu trabalho tem valor" visíveis no painel com preço (FR-019)
- [x] T032 [US2] Implementar a seção 04 Precificação em `apps/printcost/web/src/components/secoes/precificacao.tsx` (margem visível, nota fixa, "Taxas comerciais (opcional)" em `<details>` não exclusivo com resumo, mensagem de soma ≥ 100%; guia `accordion`; `data-model.md` EstadoCalculadora.margem, EstadoCalculadora.taxas)
- [x] T033 [US2] Acrescentar ao painel o bloco de venda (preço em destaque maior, lucro, margem efetiva, taxas estimadas, aviso "sem lucro", estados sem preço de contracts/ui.md, aviso de estimativa "Valores estimados…" e a dica "Seu trabalho tem valor" de contracts/ui.md, FR-019 e RN-010; `data-model.md` Resultado.venda); rodar T031 até passar e registrar

---

## Phase 5: User Story 7 - Usar no celular e no computador (Priority: P1)

**Goal**: 320 px a computador, teclado e leitor de tela.

**Independent Test**: fluxo de US1 e US2 a 320 px, 390 px e 1440 px, só teclado (spec
US7).

- [x] T034 [P] [US7] Escrever `apps/printcost/web/e2e/us7-dispositivos.spec.ts`: sem rolagem horizontal a 320 px com todas as seções abertas e mensagens visíveis; `inputmode` de cada campo; duas colunas e resultado `sticky` a 1440 px; ordem de foco de contracts/ui.md e link "Pular para a calculadora"; foco visível (anel ≥ 3:1); alvos ≥ 44 px; anúncio do resultado sem repetir a cada tecla (conta as mudanças do `role="status"` durante uma digitação)
- [x] T035 [US7] Ajustar o layout em `apps/printcost/web/src/app/globals.css` e nos componentes (grade a partir de 1024 px, `position: sticky` limitado à altura da janela, uma coluna abaixo; research §16) até T034 passar; registrar em `validation.md`

---

## Phase 6: User Story 3 - Considerar custos avançados (Priority: P2)

**Goal**: desgaste opcional, custos adicionais e composição visual.

**Independent Test**: habilitar e desabilitar o desgaste, preencher adicionais e
conferir C1, C6 e C12 (spec US3).

- [x] T036 [P] [US3] Escrever `apps/printcost/web/e2e/us3-avancados.spec.ts`: cenários 1–6 da US3 (seção fechada e desgaste desmarcado na abertura; R$ 2,50; orientação de estimativa; desmarcar mantém os textos e ignora os valores, C12; adicionais R$ 5,00; vida útil 0 inválida); erro dentro de seção fechada abre a seção e o resumo diz "Revise 1 campo"; composição "Para onde vai cada real?" com a lista em texto, participações e não considerados, barra `aria-hidden`, ausente com custo zero
- [x] T037 [US3] Implementar `apps/printcost/web/src/components/secoes/avancados.tsx` (`<details>` "03 Custos avançados" recolhido, checkbox nativo "Incluir desgaste da impressora" com `accent-color`, campos do desgaste só quando marcado, adicionais, resumo do `summary`; research §7 e §8; `data-model.md` EstadoCalculadora.desgasteAtivo, EstadoCalculadora.valorImpressora, EstadoCalculadora.vidaUtil, EstadoCalculadora.maoDeObra, EstadoCalculadora.embalagem, EstadoCalculadora.outros)
- [x] T038 [US3] Implementar `apps/printcost/web/src/components/resultado/composicao.tsx` (barra CSS com segmentos e espaço de 2 px, `aria-hidden`; lista `<ul>` com marcador, nome, porcentagem e valor; research §9; `data-model.md` Componente.participacao); rodar T036 até passar e registrar

---

## Phase 7: User Story 4 - Reutilizar as configurações (Priority: P2)

**Goal**: lembrar configurações por opção, nova impressão e restaurar tudo.

**Independent Test**: ativar, preencher, recarregar, nova impressão, desmarcar; repetir
com armazenamento bloqueado e corrompido (spec US4).

- [x] T039 [P] [US4] Escrever `apps/printcost/web/e2e/us4-configuracoes.spec.ts`: cenários 1–6 da US4 (nada gravado sem a opção; recarregar repõe as sete configurações e não os dados da peça; "Nova impressão" limpa só a peça e foca "Material consumido"; desmarcar e "Restaurar tudo" apagam a chave; `localStorage` lançando: opção desabilitada com o texto de contracts/ui.md e cálculo funcionando; conteúdo corrompido descartado sem erro); diálogo "Restaurar tudo" (foco inicial em "Cancelar", Esc cancela, confirmar esvazia e não muda o tema); ao repor as configurações: sem deslocamento de layout (CLS medido, altura reservada no painel), nenhum anúncio no `role="status"` e nenhuma mensagem de campo (research §11)
- [x] T040 [US4] Implementar `apps/printcost/web/src/lib/armazenamento.ts` (leitura, gravação e remoção com `try`/`catch`; detecção de indisponibilidade) e, em `calculadora.tsx`, a leitura em `useLayoutEffect`, a gravação a cada alteração válida de configuração com a opção marcada e fora do exemplo, e a remoção ao desmarcar (research §11; `data-model.md` Configuracoes.versao, Configuracoes.campos, Configuracoes.desgaste, EstadoCalculadora.lembrar, EstadoCalculadora.armazenamentoDisponivel)
- [x] T041 [US4] Implementar `apps/printcost/web/src/components/acoes.tsx` ("Nova impressão", "Restaurar tudo", checkbox "Lembrar configurações neste dispositivo" com a ajuda de contracts/ui.md) e `apps/printcost/web/src/components/confirmar.tsx` (`<dialog>` + `showModal()`, `<form method="dialog">`, guia `dialog`; research §12); rodar T039 até passar e registrar

---

## Phase 8: User Story 5 - Copiar o resultado (Priority: P2)

**Goal**: copiar o resumo com confirmação e cópia manual na falha.

**Independent Test**: copiar e colar; repetir sem preço, com não considerados e com a
cópia recusada (spec US5).

- [x] T042 [P] [US5] Escrever `apps/printcost/web/e2e/us5-copiar.spec.ts`: cenários 1–6 da US5 (permissão de área de transferência concedida no Chromium; texto igual a contracts/ui.md; sem preço; não considerados; "Resultado copiado" visível e no `role="status"`; `writeText` rejeitando → mensagem e `<textarea readonly>` selecionado e focado; ação indisponível sem custo); cliques repetidos reiniciam a mensagem sem desabilitar o botão
- [x] T043 [US5] Implementar `apps/printcost/web/src/lib/copiar.ts` e `apps/printcost/web/src/components/resultado/copiar.tsx` (guia `copy-button`: status fora do botão, limpeza após 3 s, espaço sem quebra em mensagem repetida, troca de ícone; research §10; `data-model.md` ResumoCopiavel); rodar T042 até passar e registrar

---

## Phase 9: User Story 6 - Entender a ferramenta com um exemplo (Priority: P3)

**Goal**: exemplo ilustrativo sem gravação.

**Independent Test**: carregar, conferir, modificar e sair do exemplo, com e sem
configurações lembradas (spec US6).

- [x] T044 [P] [US6] Escrever `apps/printcost/web/e2e/us6-exemplo.spec.ts`: cenários 1–5 da US6 (valores do C1 com desgaste marcado e seção aberta; aviso visível; editar mantém o aviso; nenhuma gravação com a opção marcada; "Nova impressão" e "Sair do exemplo" repõem as configurações lembradas ou vazias)
- [x] T045 [US6] Implementar `apps/printcost/web/src/domain/exemplo.ts` (textos do Cenário C1) e `apps/printcost/web/src/components/aviso-exemplo.tsx` (`role="note"`, "Sair do exemplo"), ação "Ver um exemplo" em `acoes.tsx` e as transições de data-model.md (`data-model.md` EstadoCalculadora.exemplo); rodar T044 até passar e registrar

---

## Phase 10: Tema, sinal, conteúdo, SEO e marca

**Purpose**: FR-021, FR-022, FR-025, NFR-006 e a identidade do produto.

- [x] T046 [P] Escrever `apps/printcost/web/e2e/tema.spec.ts`: sistema na primeira visita (`colorScheme` emulado), troca e persistência, nenhum quadro com o outro tema ao recarregar (cor de fundo lida antes do `load`), sincronização entre abas, armazenamento bloqueado sem erro, "Restaurar tudo" não muda o tema, axe no tema escuro (SC-015)
- [x] T047 Implementar `apps/printcost/web/src/components/theme-script.ts` e `apps/printcost/web/src/components/theme-toggle.tsx` (chave `printcost-tema`, `aria-pressed`; research §13; guia `dark-mode-toggle`; `data-model.md` PreferenciaTema); conferir o hash do script no `csp-estatica`; rodar T046 até passar e registrar
- [x] T048 [P] Escrever `apps/printcost/web/e2e/privacidade.spec.ts`: observa todas as requisições do fluxo completo (exemplo, sair do exemplo, cálculo próprio, lembrar, copiar, nova impressão, segundo cálculo) e falha se, depois do carregamento, houver pedido a outra origem, pedido com corpo, cookie ou consulta, ou pedido ao próprio domínio que não seja arquivo estático do build (`/_next/static/`, ícones, fonte) ou o `GET /uso/calculo`, que sai uma única vez; nenhum pedido com o exemplo ativo; nenhum valor digitado em URL ou corpo de pedido; armazenamento só com `printcost-tema` e, com a opção, `printcost-configuracoes` (inspeciona `localStorage`, `sessionStorage`, IndexedDB e cookies); texto com `<script>` digitado não vira HTML (SC-007, SC-011)
- [x] T049 Implementar `apps/printcost/web/src/lib/sinal.ts` (`fetch` de research §17 com `keepalive`, `priority: "low"`, `credentials: "omit"`, `cache: "no-store"`, `referrerPolicy: "no-referrer"`, erro ignorado) e a chamada em `calculadora.tsx` quando `deveEnviarSinal` for verdadeiro (`data-model.md` SinalCalculo, EstadoCalculadora.sinalEnviado); rodar T048 até passar e registrar
- [x] T050 [P] Escrever `apps/printcost/web/src/components/conteudo.tsx` com "Como o cálculo funciona", "Perguntas frequentes" e "Privacidade" de contracts/ui.md ("Conteúdo explicativo"), só com o funcionamento real (FR-021)
- [x] T051 **(responsável)** Revisar e aprovar os textos de `conteudo.tsx`, das ajudas dos campos e os textos provisórios da referência visual; registrar a aprovação (data e ajustes) em `specs/008-printcost-mvp/validation.md`
- [x] T052 [P] Metadados e arquivos em `apps/printcost/web/src/app/` (`metadados.ts` e `layout.tsx` com título, descrição, canônica e Open Graph de research §20; `robots.ts`, `sitemap.ts`, `not-found.tsx`, `icon.svg`, `apple-icon.png`, `opengraph-image.png` derivados da marca; dados estruturados `WebApplication`) e `apps/printcost/web/e2e/paginas.spec.ts` (404, metadados, canônica, um único `<h1>`, axe)
- [x] T053 [P] Escrever `apps/printcost/web/e2e/csp.spec.ts` (nenhuma violação de CSP no fluxo completo) e `apps/printcost/web/e2e/desempenho.spec.ts` (CPU 4×: tempo entre a digitação e o novo custo ≤ 100 ms; SC-006)
- [x] T054 **(responsável)** Revisar a página nos dois temas (1440 e 390 px) contra a referência visual e as "Diferenças deliberadas" da spec; registrar a aprovação ou os ajustes pedidos em `validation.md` antes de qualquer publicação
- [x] T055 Verificação: lint, typecheck, test, build, `test:e2e` completo do app nos três projetos; JS inicial (≤ 200 KB gzip) e LCP pelo Lighthouse em celular simulado (≤ 2,5 s, critério da meta de JS revista; plan.md); registrar em `validation.md`

---

## Phase 10b: Páginas de texto e aproximação da referência visual (pedido do responsável, 2026-12-09)

**Purpose**: Clarifications 2026-12-09 (FR-021, NFR-006, "Estrutura da página e referência
visual"). Vem antes das aprovações T051 e T054, que passam a valer para o resultado desta
fase.

- [x] T074 Páginas `apps/printcost/web/src/app/como-funciona/page.tsx`, `perguntas-frequentes/page.tsx` e `privacidade/page.tsx` com o texto de `conteudo.tsx` (componente de página de texto próprio, como o do OrçaPro, sem importar dele), metadados por rota, `sitemap.ts` com as quatro URLs; `conteudo.tsx` sai da página inicial
- [x] T075 Rodapé com "Feito para quem transforma ideias em peças." e `<nav aria-label="Rodapé">` com os três links; "Pular para a calculadora" só na inicial
- [x] T076 Unidade dentro do campo em `campo-numerico.tsx` ("R$" à esquerda em todos os monetários; as demais à direita), ajuda entre o rótulo e a caixa, grade com `subgrid` nas seções 01–04
- [x] T077 Cartões das seções com selo do número e subtítulo; cabeçalho com o selo "Gratuito. Sem cadastro." com ícone e a troca de tema com os dois ícones (mesmo botão, `aria-pressed`)
- [x] T078 "Seu resultado": título e "Atualizado" fora do cartão escuro; custo na linha do rótulo; lucro, margem e taxas num bloco interno; "Para onde vai cada real?" e "Seu trabalho tem valor." em cartões próprios
- [x] T079 E2E: `paginas.spec.ts` (três páginas, metadados, canônica, sitemap, um `<h1>`, axe nos dois temas, termos da NFR-006 no conjunto das páginas), `csp.spec.ts` nas novas páginas, ajustes nos E2E afetados pela nova estrutura
- [x] T080 Verificação: lint, typecheck, test, build, `test:e2e`; capturas 320/390/1440 nos dois temas; registrar em `validation.md`. Na Phase 11, conferir se a contagem de visitas (T057–T060) deve contar só `/` ou também as páginas de texto
- [x] T081 Tema claro por padrão (Clarifications 2026-12-09): `globals.css` e `<meta name="color-scheme">` com `light`, sem `prefers-color-scheme`; `theme-toggle.tsx` grava só o escuro e apaga a chave ao voltar ao claro; `tema.spec.ts` e o axe de `paginas.spec.ts` com o escuro escolhido; verificação e registro em `validation.md`
- [x] T082 Ajudas em dica e obrigatórios com "_" (Clarifications 2026-12-09): componente `dica.tsx` (botão "?" + `popover`), `campo-numerico.tsx` e o grupo do tempo com a dica ao lado do rótulo, grade de três linhas (rótulo, caixa, erro), "_" nos obrigatórios e "* (obrigatório)" no cartão do material; E2E da dica (mouse, teclado, toque, Esc) e ajustes; verificação e registro em `validation.md`
- [x] T083 Taxas comerciais abertas alinhadas com a margem (pedido de 2026-12-09): em duas colunas, o `<details>` vira `subgrid` de quatro linhas (resumo, rótulo, caixa, erro) e a margem desce uma linha; sem `::details-content`, fica como antes; E2E do alinhamento em `us2-preco.spec.ts`; verificação e registro em `validation.md`

---

## Phase 11: Publicação (unidade `printcost`)

**Purpose**: sexta unidade da spec 005, métricas sem IP, rollback (FR-023 a FR-027,
FR-029).

### Testes primeiro

- [x] T056 [P] Acrescentar casos da unidade `printcost` em `infra/ci/precisa-publicar.test.mjs`, `infra/ci/empacotar.test.mjs`, `infra/ci/smoke.test.mjs` (inclui `/uso/calculo` 204 e `POST` 405), `infra/ci/workflow.test.mjs` e `infra/servidor/publicar.test.mjs` (contracts/publicacao.md)
- [x] T057 [P] Acrescentar em `infra/servidor/visitas.test.mjs` os casos de `printcost` (três colunas, `GET /uso/calculo 204` contado, robôs fora, saída de `reciboja` e `orcapro` inalterada); teste estático de `infra/nginx/printcost.nativcode.com.br.conf` (formato de log sem `$remote_addr`, `$http_referer`, `$args` nem user agent fora do `map`; `location = /uso/calculo` sem `deny` nem `limit_req`)

### Implementação

- [x] T058 Acrescentar `printcost` em `infra/ci/precisa-publicar.mjs`, `infra/ci/empacotar.mjs`, `infra/ci/smoke.mjs` (verificações de contracts/publicacao.md) e `infra/servidor/publicar.mjs` até T056 passar
- [x] T059 Acrescentar `printcost` em `infra/servidor/visitas.sh` (lista fechada; três colunas só para ela) até T057 passar; `shellcheck` sem avisos
- [x] T060 [P] Criar `infra/nginx/printcost.nativcode.com.br.conf` (cópia autocontida do arquivo do OrçaPro, sem a regra das fontes do PDF, com o `location = /uso/calculo` de contracts/publicacao.md) e `infra/servidor/logrotate-printcost`
- [x] T061 Atualizar `.github/workflows/principal.yml` (E2E do PrintCost no `verificar`, pacote e artefato `pacote-printcost`, job `publicar-printcost` com grupo `producao-printcost`, opções no `workflow_dispatch` e no `reverter`) com as actions fixadas pelo SHA (ADR 0003); `node --test "infra/**/*.test.mjs"` verde
- [x] T062 Atualizar `infra/README.md` (seção do PrintCost com os passos 1–12 de contracts/publicacao.md, cada um com fazer, conferir e desfazer; `visitas.sh printcost`); registrar em `validation.md`
- [x] T063 **(responsável)** Preparar o servidor: passos 1–9 de contracts/publicacao.md (levantamento, DNS, pasta, `publicar.mjs` novo com SHA-256, certificado, pasta de registros, Nginx com `nginx -t`, logrotate, `visitas.sh` atualizado); colar as saídas e registrá-las em `validation.md`
- [x] T064 **(responsável)** Abrir o PR, conferir o `verificar` verde, fazer o merge e a primeira publicação (`workflow_dispatch` com `printcost`); conferir `/uso/calculo` → 204 e a linha no registro sem IP; registrar o resultado do job e do smoke em `validation.md`
- [x] T065 **(responsável)** Rollback de verificação (`reverter printcost`, depois `publicar printcost`), confirmando que as outras unidades não mudaram; `sudo bash visitas.sh printcost 7` e conferência de que o registro não tem IP nem valores; levantamento depois; registrar em `validation.md` (SC-016, SC-017)

---

## Phase 12: Site institucional

**Purpose**: o PrintCost no portfólio, só depois da verificação em produção (FR-028).

- [x] T066 Depois de T064 e T065 registrados: acrescentar a entrada `printcost` em `apps/site/web/src/content/produtos.ts` (research §23), o ícone `"impressora-3d"` no tipo `IconeProduto` e no componente de ícones do site, e atualizar os testes do site para quatro produtos; rodar lint, typecheck, test, build e `test:e2e` do site; registrar em `validation.md`
- [x] T066a Emenda de 2026-12-09 (research §23; spec 003 `contracts/ui.md`, "Produtos"): seção de produtos do site em carrossel, 3 cards por vez no computador, com botões anterior/próximo, marcadores por página e status; testes unitários e E2E do carrossel; rodar lint, typecheck, test, build e `test:e2e` do site; registrar em `validation.md`
- [x] T067 **(responsável)** Aprovar descrição e benefício do card; fazer o merge; conferir a publicação do `site` (smoke ok, demais unidades "sem mudança") e o link do card funcionando em produção; registrar em `validation.md` (SC-018)

---

## Final Phase: Polish & Cross-Cutting Concerns

- [x] T068 [P] Atualizar `README.md` da raiz (tabela de aplicações, estrutura com `apps/printcost/web`, sexta unidade), `CLAUDE.md` (estrutura, comandos do PrintCost, porta 4177, `visitas.sh printcost`) e `apps/printcost/web/README.md` (comandos, um teste isolado, limitações)
- [x] T069 [P] Acrescentar evidências da implementação no fim de `docs/adr/0011-printcost-architecture.md`
- [x] T070 Rodar a verificação completa `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, `pnpm format:check`, os E2E dos cinco apps e `pnpm audit --prod --audit-level high`; registrar também a saída de `pnpm exec turbo run build --filter=@nativcode/printcost-web` mostrando só o pacote e suas dependências `workspace:` (SC-013); registrar em `validation.md`
- [x] T071 **(responsável)** Verificações manuais do quickstart §6: leitor de tela, Safari e Firefox, Android e iOS (teclado decimal, copiar, lembrar, tema; limitações registradas), Lighthouse e INP em timespan, atualização ≤ 100 ms no celular de referência, usabilidade com ≥ 5 pessoas (SC-001, SC-008); registrar em `validation.md`
- [x] T072 Revisar a cobertura da spec em `specs/008-printcost-mvp/validation.md`: cada FR, NFR, RN, UX e SC com teste ou evidência, ou marcado como pendente com o motivo; conferir item a item a lista "Fora do escopo" da spec contra a página e o código, sem nenhuma funcionalidade a mais (SC-014)
- [x] T073 **(responsável)** Conferir a Definition of Done da Constitution e registrar o resultado em `specs/008-printcost-mvp/validation.md`

---

## Dependencies & Execution Order

### Phases

- **Setup (1)** → **Foundational (2)** → histórias.
- **US1 (3)** é o MVP e base das demais (estado, campos, painel).
- **US2 (4)** depende de US1 (painel). **US7 (5)** depende de US1 e US2 (layout com as
  quatro seções visíveis).
- **US3 (6)** depende de US1; **US4 (7)** depende de US1 (configurações de 01 e 02) e
  usa os campos de US3 para valor da impressora e vida útil (rodar T039 inteiro depois de
  T037); **US5 (8)** depende de US2 (resumo com preço); **US6 (9)** depende de US3 e US4
  (exemplo com desgaste e regra de gravação).
- **Phase 10**: tema a qualquer momento depois de T023; sinal (T048–T049) depois de US6
  (regra do exemplo); conteúdo e SEO depois de US1; T054 depois de todas as histórias.
- **Publicação (11)**: código (T056–T062) pode correr em paralelo às histórias; T063–T065
  só depois de T051 e T054 (aprovações). **Site (12)** só depois de T065. **Final** por
  último.

### Within each story

Testes escritos e vistos falhando → implementação → teste verde → registro em
`validation.md`.

### Parallel opportunities

- Phase 1: T005 e T006 juntos.
- Phase 2: T008–T014 (testes) juntos; depois T017, T018, T021, T022 juntos (após
  T015 e T016); T023 e T024 a qualquer momento da fase.
- Testes E2E marcados [P] de cada história podem ser escritos em paralelo.
- US3 (T036–T038) e US5 (T042–T043) podem seguir em paralelo depois de US2, com cuidado
  nas ações do reducer em `calculadora.tsx`.
- Phase 10: T046, T048, T050, T052, T053 juntos.
- Phase 11: T056, T057, T060 juntos.

## Parallel Example: Foundational

```text
T008 fracao.test.ts   T009 entrada.test.ts   T010 calcular.test.ts   T011 formatar.test.ts
T012 resumo.test.ts   T013 configuracoes.test.ts   T014 sinal.test.ts
→ T015 tipos → T016 fracao → T017 entrada  T018 formatar  T021 configuracoes  T022 sinal
→ T019 calcular (depois de T016 e T017) → T020 resumo
```

## Parallel Example: US3 + US5 (depois de US2)

```text
T036 us3-avancados.spec.ts   T042 us5-copiar.spec.ts
T037 avancados.tsx → T038 composicao.tsx   T043 copiar.ts + copiar.tsx
```

## Implementation Strategy

### MVP first

1. Phase 1 e Phase 2.
2. Phase 3 (US1): custo de produção. **Parar e validar** (T030).

### Incremental delivery

3. US2 → US7 (P1): custo, preço e uso em qualquer tela.
4. US3 → US4 → US5 (P2) → US6 (P3).
5. Tema, sinal, conteúdo e SEO → aprovações → publicação → site → final.

Cada história termina com seus testes verdes e o registro em `validation.md`; a
publicação só acontece com todas as histórias prontas e os textos e o visual aprovados.
