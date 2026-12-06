---
description: "Tasks — 006 ReciboJá MVP"
---

# Tasks: ReciboJá MVP

**Input**: `specs/006-reciboja-mvp/` (spec.md, plan.md, research.md, data-model.md,
contracts/ui.md, contracts/documento.md, contracts/dominio.md, contracts/publicacao.md,
quickstart.md)

**Prerequisites**: spec e plan.md; **ADR 0009 aceito pelo responsável** (T001). Branch
`006-reciboja-mvp`.

**Tests**: pedidos pela spec (seção de testes da descrição, SC-003, SC-004, SC-006,
SC-007, SC-016). Testes (Vitest, `node:test`, Playwright + axe) são escritos **antes**
da implementação correspondente e vistos falhando.

**Evidência**: toda saída de comando vai para `specs/006-reciboja-mvp/validation.md`
(T002). Nenhuma tarefa é marcada `[x]` sem evidência registrada.

**Interface**: antes de cada tarefa de tela, consultar a skill `modern-web-guidance`
(CLAUDE.md) com os guias citados em contracts/ui.md.

**Servidor e GitHub**: tarefas **(responsável)** são feitas pelo responsável seguindo
`infra/README.md`; o agente escreve código, modelos e documentação e confere saídas
coladas por ele. Nunca registrar IP do servidor, chaves ou segredos.

**Turborepo** (AGENTS.md): antes de mexer em `turbo.json`, ler `docs/` do pacote
instalado.

**Dependências**: regra das 24 h (ADR 0003) reconferida na instalação; versões em
plan.md.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: User Story da spec.md (US1–US10)

## Phase 1: Setup

**Purpose**: aprovação estrutural, app criado e verificável.

- [x] T001 Obter a aceitação do responsável para o ADR 0009 e atualizar o status para "Aceito (data)" em `docs/adr/0009-reciboja-architecture.md` e no índice `docs/adr/README.md`; sem aceitação, parar aqui
- [x] T002 Criar `specs/006-reciboja-mvp/validation.md` (cabeçalho, ambiente: Node, pnpm, turbo, commit base) no formato de `specs/005-production-deploy/validation.md`
- [x] T003 Criar `apps/reciboja/web` espelhando a configuração de `apps/precifica/web`: `package.json` (`@nativcode/reciboja-web`, scripts `dev`, `build` = `next build && csp-estatica out --form-action none`, `lint`, `typecheck`, `test`, `test:e2e`, `clean`; `engines`), `next.config.ts` (`output: "export"`), `tsconfig.json`, `eslint.config.mjs` (com `no-console` como erro e `no-restricted-syntax` proibindo o atributo JSX `dangerouslySetInnerHTML`, sem dependência nova), `postcss.config.mjs`, `vitest.config.ts`, `turbo.json` (outputs `.next/**`, `out/**`, tarefa `test:e2e`), `README.md` inicial (research §1)
- [x] T004 Instalar as dependências da tabela de plan.md (versões fixas, regra das 24 h) em `apps/reciboja/web/package.json`; acrescentar `ignoredOptionalDependencies` (`html2canvas`, `dompurify`, `canvg`, `core-js`) em `pnpm-workspace.yaml`; `pnpm install`; conferir com `pnpm why` que as opcionais do jsPDF não foram instaladas e registrar `pnpm audit --prod --audit-level high` em `validation.md` (research §2, §15)
- [x] T005 [P] Criar `apps/reciboja/web/playwright.config.ts` (projetos `celular` 320 × 640 e `computador` 1280 × 800, porta 4175) e `apps/reciboja/web/e2e/serve-static.mjs` (servidor do `out/` com os mesmos tipos e 404 do Precifica)
- [x] T006 [P] Copiar `apps/site/web/src/app/fonts/InterVariable.woff2` e `OFL.txt` para `apps/reciboja/web/src/app/fonts/` (research §3)
- [x] T007 [P] Gerar as fontes do PDF: baixar Inter v4.1 do release oficial `rsms/inter`, conferir o SHA-256 do arquivo, gerar com `pyftsubset` os subconjuntos de `Inter-Regular.ttf` e `Inter-SemiBold.ttf` (faixas de research §3) em `apps/reciboja/web/public/fontes/` com `OFL.txt`; registrar origem, SHA-256 original e final, comando e tamanhos em `validation.md`; escrever em `apps/reciboja/web/src/domain/caracteres.ts` a lista de caracteres suportados derivada do subconjunto
- [x] T008 Página mínima (`src/app/layout.tsx` com `lang="pt-BR"` e Inter via `next/font/local`, `src/app/page.tsx` com o `<h1>`), e `e2e/inicial.spec.ts` (abre `/`, título visível, axe sem violações com as tags `wcag2a`, `wcag2aa`, `wcag21aa` e `wcag22aa`, incluindo `target-size`, configuração reutilizada por todos os E2E de acessibilidade, NFR-010); rodar lint, typecheck, test, build (conferir `csp-estatica: … páginas`) e `test:e2e` do app; registrar em `validation.md`

---

## Phase 2: Foundational (domínio e base visual)

**Purpose**: regras puras usadas por todas as histórias e a base de estilo. Nenhuma
história começa antes.

### Testes primeiro

- [x] T009 [P] Escrever `apps/reciboja/web/src/domain/valor.test.ts`: aceitos, recusados e limites de spec "Regras de entrada monetária" e E1–E6 (`data-model.md` EstadoFormulario.valor e Valor), cada recusa com o `TipoErro` de `data-model.md`; `formatarValor` em pt-BR
- [x] T010 [P] Escrever `apps/reciboja/web/src/domain/extenso.test.ts`: tabela "Cenários do valor por extenso" da spec, 11–19, centenas irregulares, "cem"/"cento", "e" depois de "mil", milhões com e sem "de", o máximo R$ 999.999.999,99 (research §5)
- [x] T011 [P] Escrever `apps/reciboja/web/src/domain/documento.test.ts`: CPF válido/inválido/sequência igual; CNPJ numérico e alfanumérico válidos e inválidos; entrada com e sem pontuação e minúsculas; formatação; tamanhos inválidos (`data-model.md` EstadoFormulario.emitenteDocumento, EstadoFormulario.pagadorDocumento e DocumentoPessoa; research §7; E7, E8, E8a)
- [x] T012 [P] Escrever `apps/reciboja/web/src/domain/texto.test.ts`: espaços nas pontas, só espaços = vazio, caracteres de controle, quebra de linha só onde permitida, limite de caracteres e de linhas, caractere fora de `caracteres.ts` (`data-model.md` EstadoFormulario.emitenteNome, EstadoFormulario.pagadorNome, EstadoFormulario.descricao, EstadoFormulario.cidade, EstadoFormulario.numero, EstadoFormulario.formaOutros; research §8; E9, E11, E12, E16, E20)
- [x] T013 [P] Escrever `apps/reciboja/web/src/domain/data.test.ts`: `hojeLocal` com componentes locais (perto da meia-noite e com fuso injetado), `interpretarData` (inexistente, futura, anterior a 1900, 29/02 bissexto) e `dataPorExtenso` sem deslocamento (`data-model.md` EstadoFormulario.data; research §9; E14, E15)
- [x] T014 [P] Escrever `apps/reciboja/web/src/domain/recibo.test.ts`: `validarRecibo` (todos os erros de cada campo, "Outros" sem descrição, `data-model.md` EstadoFormulario.formaPagamento, EstadoFormulario.formaOutros e EstadoFormulario.uf), `montarRecibo` (exemplos por bloco e `exemplo`, omissão dos opcionais, declaração, data e local por extenso, documento com prefixo CPF/CNPJ, nenhum `undefined`/`null`/`NaN` no texto) e `nomeDoArquivo` (contracts/dominio.md, contracts/documento.md, `data-model.md` ReciboDocumento)

### Implementação

- [x] T015 [P] Implementar `apps/reciboja/web/src/domain/tipos.ts` com os tipos de data-model.md (`EstadoFormulario`, `Campo<T>`, `TipoErro`, `Centavos`, `DocumentoPessoa`, `FormaPagamento` com rótulos, `UF` com nomes, `Logotipo`, `Recibo`, `ReciboDocumento`, `EstadoGeracao`)
- [x] T016 Implementar `apps/reciboja/web/src/domain/valor.ts` e `apps/reciboja/web/src/domain/extenso.ts` até T009 e T010 passarem
- [x] T017 [P] Implementar `apps/reciboja/web/src/domain/documento.ts` até T011 passar
- [x] T018 [P] Implementar `apps/reciboja/web/src/domain/texto.ts` e `apps/reciboja/web/src/domain/data.ts` até T012 e T013 passarem
- [x] T019 Implementar `apps/reciboja/web/src/domain/recibo.ts` (`validarRecibo`, `montarRecibo`, `nomeDoArquivo`; exemplos de contracts/documento.md) até T014 passar
- [x] T020 [P] Escrever `apps/reciboja/web/src/app/globals.css` com os tokens da spec ("Identidade visual") em `light-dark()` com fallback (guia `component-specific-light-dark-theme`), atributo `data-color-scheme` no `<html>`, foco visível, `prefers-reduced-motion`; medir o contraste de cada par usado nos dois temas, ajustar os que não atingem NFR-009 e registrar a tabela em `validation.md`
- [x] T021 [P] Criar `apps/reciboja/web/src/components/ui/` (Button, Input, Label, Select, Textarea no padrão shadcn/ui, sem Radix, como `apps/precifica/web/src/components/ui/`) e `apps/reciboja/web/src/components/icones.tsx` (SVG do Lucide da research §13, com a licença ISC no topo)
- [x] T022 Rodar lint, typecheck e test do app; registrar contagens em `validation.md`

**Checkpoint**: domínio completo e testado; base visual pronta.

---

## Phase 3: User Story 1 — Gerar um recibo de pagamento (P1) 🎯 MVP

**Goal**: preencher os obrigatórios e baixar um PDF com os dados, sem cadastro.

**Independent Test**: preencher só os obrigatórios válidos, baixar o PDF e conferir os
dados; com um obrigatório inválido, nada é gerado e o foco vai ao primeiro erro.

### Testes primeiro

- [x] T023 [P] [US1] Escrever `apps/reciboja/web/src/domain/layout-pdf.test.ts`: `layoutPdf` com medidor falso devolve os blocos na ordem de contracts/documento.md, quebra linhas na largura da coluna e altura ≤ 265 mm com todos os campos no limite e logotipo de 48 × 20 mm (research §6, §8)
- [x] T024 [P] [US1] Escrever `apps/reciboja/web/e2e/us1-gerar.spec.ts` (dois projetos): obrigatórios válidos → download `recibo-AAAA-MM-DD.pdf` começando com `%PDF`; obrigatório vazio ou inválido → sem download, mensagens junto aos campos (contracts/ui.md "Erros e mensagens"), `aria-invalid`, foco no primeiro inválido, anúncio "Corrija N campos…"; erro aparece ao sair do campo editado e some ao corrigir; nenhuma tela de cadastro

### Implementação

- [x] T025 [US1] Implementar `apps/reciboja/web/src/domain/layout-pdf.ts` até T023 passar
- [x] T026 [US1] Implementar `apps/reciboja/web/src/lib/pdf.ts`: `import()` de `jspdf` e `fetch` das fontes de `/fontes/` sob demanda (cache em memória), registrar Inter Regular/SemiBold, desenhar `layoutPdf` com as medidas de contracts/documento.md, metadados sem dados pessoais, devolver `Blob`; e `apps/reciboja/web/src/lib/baixar.ts` (link temporário com `download`, `URL.revokeObjectURL` depois)
- [x] T027 [US1] Implementar `apps/reciboja/web/src/components/gerador.tsx` (`useReducer` sobre `data-model.md` EstadoFormulario, com `data-model.md` EstadoFormulario.tocados e EstadoFormulario.tentouGerar; `data` inicial = `hojeLocal` depois da hidratação) e os blocos `apps/reciboja/web/src/components/formulario/partes.tsx` (01) e `apps/reciboja/web/src/components/formulario/pagamento.tsx` (02, sem o extenso) e `apps/reciboja/web/src/components/formulario/personalizacao.tsx` (03, só o número) com os elementos e atributos de contracts/ui.md "Campos" para `data-model.md` EstadoFormulario.emitenteNome, EstadoFormulario.emitenteDocumento, EstadoFormulario.pagadorNome, EstadoFormulario.pagadorDocumento, EstadoFormulario.valor, EstadoFormulario.formaPagamento, EstadoFormulario.formaOutros, EstadoFormulario.descricao, EstadoFormulario.data, EstadoFormulario.cidade, EstadoFormulario.uf e EstadoFormulario.numero; documentos exibidos formatados ao sair do campo (FR-003)
- [x] T028 [US1] Implementar mensagens de erro com `aria-describedby`/`aria-invalid` e o timing de research §10 (guias `forms`, `accessible-error-announcement`) em `apps/reciboja/web/src/components/formulario/campo.tsx`, e a região `role=status` do resumo
- [x] T029 [US1] Implementar `apps/reciboja/web/src/components/acoes.tsx` com "Baixar PDF": valida (`validarRecibo`), foca o primeiro inválido ou gera e baixa (`montarRecibo` → `gerarPdf` → `baixar`) com o nome de `nomeDoArquivo`; montar `page.tsx` com cabeçalho, apresentação e colunas de contracts/ui.md; até T024 passar
- [x] T030 [US1] Rodar lint, typecheck, test, build e `test:e2e` do app; registrar em `validation.md`

**Checkpoint**: MVP funcional — recibo gerado em PDF a partir do formulário.

---

## Phase 4: User Story 2 — Visualizar o recibo (P1)

**Goal**: prévia ao vivo, com exemplos identificados, igual ao PDF.

**Independent Test**: alterar campos e ver a prévia mudar; página nova com "Dados de
exemplo"; PDF com o mesmo texto da prévia.

- [x] T031 [P] [US2] Escrever `apps/reciboja/web/e2e/us2-previa.spec.ts`: página nova com selo "Dados de exemplo" e exemplos de contracts/documento.md; cada campo preenchido substitui o exemplo na hora; opcionais vazios sem rótulo; selo some com todos os obrigatórios válidos; texto da prévia contém os mesmos blocos e textos do PDF baixado (extraído com `pdfjs-dist`)
- [x] T032 [US2] Implementar `apps/reciboja/web/src/components/previa/documento.tsx` renderizando `ReciboDocumento` com as medidas de contracts/documento.md em `cqi` (contêiner `container-type: inline-size`, proporção A4), `color-scheme: only light`, exemplos em cor secundária e itálico, e `apps/reciboja/web/src/components/previa/previa.tsx` (título, selo, "1 página · Formato A4", notas de contracts/ui.md); prévia `sticky` no desktop quando couber; até T031 passar
- [x] T033 [US2] Medir o JS inicial (soma gzip dos scripts de `out/index.html`, meta ≤ 200 KB) um Lighthouse preliminar no perfil móvel e o tempo da prévia por alteração com CPU reduzida 4× no DevTools (Performance, meta ≤ 100 ms, NFR-003); registrar em `validation.md` e, se abaixo das metas, corrigir antes de seguir (plan.md, risco 1)

---

## Phase 5: User Story 3 — Converter o valor por extenso (P1)

**Goal**: extenso automático, somente leitura, igual em todos os lugares.

**Independent Test**: digitar os valores da tabela e conferir campo, prévia e PDF.

- [x] T034 [P] [US3] Escrever `apps/reciboja/web/e2e/us3-extenso.spec.ts`: para cada valor da tabela da spec, o `output` "Valor por extenso", a prévia e o PDF mostram o mesmo texto; valor inválido, vazio ou zero deixa o campo vazio e a prévia com o exemplo; o campo não é editável
- [x] T035 [US3] Acrescentar o `output` "Valor por extenso (automático)" em `apps/reciboja/web/src/components/formulario/pagamento.tsx` (contracts/ui.md) até T034 passar

---

## Phase 6: User Story 4 — Baixar o recibo em PDF (P1)

**Goal**: PDF de qualidade, legível, uma página, robusto a falhas e cliques repetidos.

**Independent Test**: PDF com dados longos e acentuados abre em leitores comuns, texto
selecionável, sem cortes, nome correto.

- [x] T036 [P] [US4] Escrever `apps/reciboja/web/src/lib/pdf.test.ts` (Vitest, ambiente que permita jsPDF; fontes lidas de `public/fontes/`): gera o PDF de um recibo mínimo e de um com todos os campos no limite; com `pdfjs-dist`: 1 página, 595 × 842 pt (A4), textos e acentos presentes (`ç`, `ã`, `é`, `º`, `·`), nenhum texto de exemplo, metadados sem nome, documento ou valor
- [x] T037 [P] [US4] Escrever `apps/reciboja/web/e2e/us4-pdf.spec.ts`: botão "Gerando PDF…" com `aria-busy` e anúncio; cliques repetidos geram um único download; falha simulada (fonte indisponível via `page.route`) mostra a mensagem com "Tentar de novo" e mantém os dados; nova tentativa funciona; nenhuma requisição além de `/fontes/` e do chunk do jsPDF durante a geração
- [x] T038 [US4] Implementar em `apps/reciboja/web/src/components/acoes.tsx` e `apps/reciboja/web/src/lib/pdf.ts` os estados de `data-model.md` EstadoGeracao (início no quadro seguinte, pedidos ignorados durante `gerando`, falha recuperável, anúncios) e o pré-carregamento do chunk no primeiro `pointerenter`/`focus` do botão (research §14), até T036 e T037 passarem
- [x] T039 [US4] Conferir no build que nenhum chunk referencia `html2canvas`, `dompurify` ou `canvg` e que o JS inicial não inclui o jsPDF; registrar tamanhos (inicial e chunk do PDF) e tempo de geração em `validation.md`

**Checkpoint**: fluxo principal completo (US1–US4).

---

## Phase 7: User Story 5 — Usar pelo celular (P1)

**Goal**: fluxo completo a partir de 320 px, prévia a uma ação, ações sem cobrir campos.

**Independent Test**: repetir US1 em 320 px.

- [x] T040 [P] [US5] Escrever `apps/reciboja/web/e2e/us5-celular.spec.ts` (projeto `celular`): sem rolagem horizontal em nenhum estado (inclusive com erros e textos longos); "Ver prévia" leva à prévia com foco; barra fixa só enquanto a prévia não está visível e nunca cobre o campo focado nem mensagens; com texto em 200% (como o Precifica), prévia e campos sem rolagem horizontal e documento inteiro visível (FR-044); PDF gerado
- [x] T041 [US5] Implementar o layout de uma coluna, o link "Ver prévia" e a barra fixa com espaço reservado de contracts/ui.md "Layout" em `apps/reciboja/web/src/components/acoes.tsx` e `apps/reciboja/web/src/app/page.tsx`, até T040 passar

---

## Phase 8: User Story 6 — Proteger minhas informações (P1)

**Goal**: nenhum dado sai do dispositivo nem é persistido.

**Independent Test**: fluxo completo com a rede observada; recarregar e conferir.

- [x] T042 [P] [US6] Escrever `apps/reciboja/web/e2e/us6-privacidade.spec.ts`: registrar todas as requisições do fluxo completo (preencher com valores únicos, gerar, imprimir emulado; o logotipo entra na T046) e falhar se alguma URL, cabeçalho ou corpo contiver um desses valores; nenhuma requisição para outra origem; `localStorage`/`sessionStorage`/`IndexedDB`/cookies sem dados do recibo (só `reciboja-tema`); recarregar e reabrir não recupera nada; URL sem parâmetros; texto com `<script>`/`<img onerror>` aparece literal na prévia e no PDF (E11)
- [x] T043 [US6] Corrigir o que T042 apontar; conferir com `grep` que o app não usa `dangerouslySetInnerHTML`, `console.*`, `localStorage` fora do tema nem `sessionStorage`; registrar em `validation.md`

---

## Phase 9: User Story 7 — Personalizar com logotipo (P2)

**Goal**: logotipo válido na prévia e no PDF; inválidos recusados com o motivo.

**Independent Test**: PNG, JPEG e WebP válidos (transparente, largo, alto) e arquivos
inválidos; trocar e remover.

- [x] T044 [P] [US7] Criar fixtures pequenas em `apps/reciboja/web/e2e/fixtures/` (PNG transparente, JPEG, WebP, imagem muito larga, muito alta, SVG, texto renomeado para `.png`, PNG truncado, cabeçalho PNG declarando 7000 px) e um gerador de arquivo de 3 MB no próprio teste
- [x] T045 [P] [US7] Escrever `apps/reciboja/web/src/domain/imagem.test.ts`: `identificarImagem` reconhece os três formatos pela assinatura, lê largura e altura dos cabeçalhos (PNG `IHDR`, JPEG `SOFn`, WebP `VP8`/`VP8L`/`VP8X`), recusa SVG, assinatura desconhecida, dimensões acima dos limites (`data-model.md` Logotipo.largura e Logotipo.altura de origem; research §4)
- [x] T046 [P] [US7] Escrever `apps/reciboja/web/e2e/us7-logotipo.spec.ts`: válidos aparecem na prévia e no PDF (imagem presente no PDF), proporção preservada e contida em 48 × 20 mm; cada inválido mostra a mensagem de contracts/ui.md e mantém o logotipo anterior; trocar e remover atualizam prévia e PDF; estender `apps/reciboja/web/e2e/us6-privacidade.spec.ts` (T042) para carregar um logotipo no fluxo e conferir que os bytes da imagem e o `data:` URL nunca aparecem em requisições (SC-004, NFR-016)
- [x] T047 [US7] Implementar `apps/reciboja/web/src/domain/imagem.ts` até T045 passar
- [x] T048 [US7] Implementar `apps/reciboja/web/src/lib/logotipo.ts` (`processarLogotipo`: limite de 2 MB antes de ler, `identificarImagem` nos primeiros bytes, `createImageBitmap`, canvas com lado maior ≤ 1000 px, PNG como `data:` URL, `close()` do bitmap; produz `data-model.md` Logotipo.dataUrl, Logotipo.largura, Logotipo.altura e Logotipo.nome) e o controle em `apps/reciboja/web/src/components/formulario/logotipo.tsx` (botão de arquivo, miniatura, "Trocar", "Remover", mensagens `role=status`), integrando prévia (`documento.tsx`) e PDF (`pdf.ts`, `layout-pdf.ts`), até T046 passar

---

## Phase 10: User Story 8 — Imprimir o recibo (P2)

**Goal**: imprimir só o documento, em A4, igual ao PDF.

**Independent Test**: impressão emulada mostra só o documento; inválido não abre.

- [x] T049 [P] [US8] Escrever `apps/reciboja/web/e2e/us8-imprimir.spec.ts`: com `page.emulateMedia({ media: "print" })`, só o documento visível, 210 mm de largura, nenhum botão, formulário, cabeçalho, rodapé ou selo; "Imprimir" com inválidos não chama `window.print` (espião via `addInitScript`) e mostra os erros; com válidos chama uma vez; dados intactos depois
- [x] T050 [US8] Implementar `@media print` e `@page { size: A4; margin: 0 }` em `apps/reciboja/web/src/app/globals.css` (contracts/documento.md "Impressão") e o botão "Imprimir" em `apps/reciboja/web/src/components/acoes.tsx`, até T049 passar

---

## Phase 11: User Story 9 — Começar um novo recibo (P2)

**Goal**: limpar com confirmação quando há dados.

**Independent Test**: limpar com e sem dados; cancelar; estado inicial restaurado.

- [x] T051 [P] [US9] Escrever `apps/reciboja/web/e2e/us9-limpar.spec.ts`: com dados, "Limpar" abre o diálogo com foco em "Cancelar"; Cancelar e `Esc` não mudam nada e devolvem o foco; "Limpar dados" restaura o estado inicial de data-model.md (data de hoje, logotipo removido, prévia com exemplos) e foca o primeiro campo; no estado inicial, limpa sem diálogo; axe sem violações com o diálogo aberto
- [x] T052 [US9] Implementar `apps/reciboja/web/src/components/confirmar-limpeza.tsx` (`<dialog>` de contracts/ui.md e research §11, CSS de `overscroll-behavior`) e a ação de limpar no `gerador.tsx` (comparação com o estado inicial de `data-model.md` EstadoFormulario, `data-model.md` EstadoFormulario.logotipo volta a `null` e o anterior é liberado), até T051 passar

---

## Phase 12: User Story 10 — Escolher o tema (P3)

**Goal**: tema do sistema, troca manual lembrada, documento sempre branco.

**Independent Test**: sistema claro/escuro, troca, recarregar, armazenamento bloqueado.

- [ ] T053 [P] [US10] Escrever `apps/reciboja/web/e2e/us10-tema.spec.ts`: `colorScheme` do sistema respeitado na primeira pintura (sem piscar: atributo presente antes da hidratação); troca lembrada após recarregar; com `localStorage` lançando erro (via `addInitScript`), a troca funciona sem erro no console; o documento continua com fundo branco no tema escuro; axe sem violações no tema escuro
- [ ] T054 [US10] Implementar `apps/reciboja/web/src/components/theme-script.ts` (script inline mínimo com `try/catch`, chave `reciboja-tema`, `data-model.md` Preferência de tema), `apps/reciboja/web/src/components/theme-toggle.tsx` (dois estados, texto acessível, evento `storage`) e o script no `<head>` de `layout.tsx`, conferindo o hash na CSP do build; até T053 passar

**Checkpoint**: todas as histórias entregues localmente.

---

## Phase 13: Institucional, textos legais e SEO

**Purpose**: FR-075–FR-080 e FR-090.

- [ ] T055 [P] Escrever `apps/reciboja/web/e2e/paginas.spec.ts`: rodapé com "Desenvolvido por NativCode" e link `https://nativcode.com.br`, links de Privacidade e Termos de uso abrem páginas 200 com o mesmo cabeçalho; aviso de nota fiscal presente; 404 do app; todos os links internos respondem 200 (FR-080); `<title>`, `description`, canônica, Open Graph, JSON-LD `WebApplication`, `lang="pt-BR"`, `robots.txt` e `sitemap.xml` com as três páginas; CSP sem violações em todas as páginas (`securitypolicyviolation`); axe sem violações
- [ ] T056 Redigir `apps/reciboja/web/src/app/privacidade/page.tsx` e `apps/reciboja/web/src/app/termos/page.tsx` com o conteúdo factual de research §19 e o aviso de nota fiscal de FR-079; **(responsável)** revisar e aprovar os textos; registrar a aprovação em `validation.md`
- [ ] T057 Implementar rodapé, `not-found.tsx`, `robots.ts`, `sitemap.ts`, metadados e JSON-LD de contracts/ui.md "SEO", `icon.svg`, `apple-icon.png` e `opengraph-image.png` (1200 × 630, estática, gerada uma vez e versionada) em `apps/reciboja/web/src/app/`, até T055 passar

---

## Phase 14: Publicação (FR-091, FR-093, FR-095)

**Purpose**: unidade `reciboja` na CI e no servidor, com métrica sem IP.

### Testes primeiro

- [ ] T058 [P] Acrescentar casos `reciboja` em `infra/ci/precisa-publicar.test.mjs` (pasta da unidade, dependências `workspace:`, sem mudança) e `infra/ci/empacotar.test.mjs` (arquivos obrigatórios de contracts/publicacao.md)
- [ ] T059 [P] Acrescentar casos `reciboja` em `infra/ci/smoke.test.mjs` (endereços de contracts/publicacao.md, inclusive `/fontes/Inter-Regular.ttf` e o 301) e o cabeçalho `User-Agent: nativcode-smoke/1` em todas as requisições do smoke
- [ ] T060 [P] Acrescentar casos `reciboja` em `infra/servidor/publicar.test.mjs` (unidade aceita, conteúdo mínimo, sem pm2) e em `infra/ci/workflow.test.mjs` (job `publicar-reciboja` com `environment: production`, opção no `workflow_dispatch` e no `reverter`, E2E e pacote do novo app no `verificar`)
- [ ] T061 [P] Escrever `infra/servidor/visitas-reciboja.test.mjs`: o script só lê (mesmas verificações estáticas de `levantamento.test.mjs`), conta `GET /` 200 com robô `0` por data em logs de exemplo (inclusive `.gz`); o arquivo do Nginx não usa `$remote_addr`, `$http_referer`, `$args` nem `$http_user_agent` fora do `map` em `log_format` (contracts/publicacao.md)

### Implementação

- [ ] T062 Implementar a unidade `reciboja` em `infra/ci/precisa-publicar.mjs`, `infra/ci/empacotar.mjs`, `infra/ci/smoke.mjs` e `infra/servidor/publicar.mjs` até T058–T060 (parte de `infra/`) passarem
- [ ] T063 Escrever `infra/nginx/reciboja.nativcode.com.br.conf` e `infra/servidor/logrotate-reciboja` (contracts/publicacao.md, research §17) e `infra/servidor/visitas-reciboja.sh` até T061 passar; `shellcheck` sem avisos
- [ ] T064 Atualizar `.github/workflows/principal.yml` (E2E com `--filter=@nativcode/reciboja-web`, `shellcheck` do novo script, pacote e artefato `pacote-reciboja`, job `publicar-reciboja` com grupo `producao-reciboja`, opções do `workflow_dispatch` e do `reverter`) até T060 (parte do workflow) passar; `actionlint` sem erros
- [ ] T065 Acrescentar a `infra/README.md` a seção "ReciboJá" com os passos de contracts/publicacao.md "Servidor" (fazer, conferir, desfazer), "Métrica de visitas" e a ordem: `publicar.mjs` novo no servidor **antes** do merge
- [ ] T066 Rodar `pnpm test` (infra incluída), lint, typecheck, build e todos os E2E (`reciboja`, `precifica`, `site`); registrar em `validation.md`
- [ ] T067 **(responsável)** Levantamento "antes"; DNS, pasta, `publicar.mjs` novo (SHA-256 conferido), certificado, Nginx (`nginx -t`, hash do `nginx -T`), logrotate (`logrotate -d`), conforme `infra/README.md`; colar as saídas de conferência (sem IP nem segredos) em `validation.md`
- [ ] T068 **(responsável)** Merge; registrar a run: `publicar-reciboja` publicado com smoke ok, demais unidades "sem mudança"; `reverter reciboja` e `publicar reciboja` pelo `workflow_dispatch` com tempos; rollback automático com `SMOKE_FALHAR=reciboja` uma vez (variável apagada depois, como na T036 da spec 005); smoke contra produção; cenários 2, 9, 12 e 14 do quickstart em produção; `visitas-reciboja.sh` com contagem e 0 IPs no log (SC-017); levantamento "depois" comparado; tudo em `validation.md`

---

## Phase 15: Site institucional (FR-094)

**Purpose**: ReciboJá no portfólio, só depois de verificado em produção (T068).

- [ ] T069 Propor o benefício principal do ReciboJá; **(responsável)** aprovar o texto; registrar em `validation.md`
- [ ] T070 Escrever o teste antes: atualizar os testes do site que dependem do registro (`apps/site/web/src/content/*.test.ts` e E2E de produtos) para esperar dois produtos e o card do ReciboJá com nome, categoria, descrição, link `https://reciboja.nativcode.com.br` e "Acessar ReciboJá"; vê-los falhar
- [ ] T071 Acrescentar o ícone `"recibo"` ao tipo `IconeProduto` e ao componente de ícone do site, e a entrada do ReciboJá em `apps/site/web/src/content/produtos.ts` (FR-094, research §18), até T070 passar; rodar lint, typecheck, test, build e E2E do site; registrar em `validation.md`
- [ ] T072 **(responsável)** Merge; registrar a publicação do `site` (smoke ok, demais "sem mudança") e o card com link funcionando em produção (SC-018)

---

## Final Phase: Polish & Cross-Cutting Concerns

- [ ] T073 [P] Atualizar `README.md` da raiz (tabela de aplicações, estrutura com `apps/reciboja/web`, publicação com a quarta unidade), `CLAUDE.md` (estrutura e comandos do ReciboJá, porta 4175) e `apps/reciboja/web/README.md` (comandos, um teste isolado, limitações)
- [ ] T074 [P] Acrescentar evidências da implementação no fim de `docs/adr/0009-reciboja-architecture.md`
- [ ] T075 Rodar a verificação completa `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, `pnpm format:check` e os E2E dos três apps; registrar em `validation.md`
- [ ] T076 **(responsável)** Verificações manuais do quickstart §2: VoiceOver (15), Safari e Firefox, Android e iOS com download e impressão (14, limitações registradas), Lighthouse (16), INP medido no Lighthouse em modo "intervalo de tempo" (timespan) cobrindo preencher, gerar PDF e limpar, meta ≤ 200 ms (NFR-002), tempo de geração do PDF em celular de referência ≤ 3 s (NFR-004), revisão visual pelo responsável contra a referência aprovada com capturas nos dois temas e nos dois tamanhos (SC-015), teste de usabilidade com ≥ 5 pessoas (17, SC-001); registrar em `validation.md`
- [ ] T077 Revisar a cobertura da spec em `validation.md`: cada FR, NFR e SC com tarefa e evidência; pendências explícitas
- [ ] T078 **(responsável)** Conferir a Definition of Done da Constitution e registrar o resultado em `validation.md`

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2 → US1 (Phase 3)**. T001 bloqueia tudo.
- **US2–US4** dependem de US1 (formulário, `acoes.tsx`, PDF). US3 depende só do
  formulário de US1; US2 e US4 podem correr em paralelo depois de US1.
- **US5, US6** dependem de US1–US4 (layout e fluxo completos); a T046 (US7) estende o
  teste de privacidade da T042 com o logotipo.
- **US7, US8, US9** dependem de US2 (prévia) e US4 (PDF); são independentes entre si,
  exceto por arquivos compartilhados (`acoes.tsx`, `gerador.tsx`): fazer em sequência
  quando tocarem o mesmo arquivo.
- **US10** depende só da Phase 2 (tokens) e do `layout.tsx`.
- **Phase 13** depende de US1 (página montada).
- **Phase 14**: T058–T066 podem começar depois da Phase 1; T067 antes do merge; T068
  depois de todas as histórias e da Phase 13.
- **Phase 15** só depois de T068.
- **Final** depois de tudo.

### Parallel Opportunities

- Phase 1: T005 ‖ T006 ‖ T007.
- Phase 2: T009 ‖ T010 ‖ T011 ‖ T012 ‖ T013 ‖ T014; depois T015, T017 ‖ T018, T020 ‖ T021.
- US1: T023 ‖ T024.
- Depois de US1: US2 ‖ US3 ‖ US4 (testes T031 ‖ T034 ‖ T036 ‖ T037).
- US7: T044 ‖ T045 ‖ T046.
- US10 e Phase 14 (T058–T061) em paralelo com as histórias P2.
- Final: T073 ‖ T074.

```text
# Exemplo (Phase 2, testes primeiro):
T009 valor.test.ts | T010 extenso.test.ts | T011 documento.test.ts | T012 texto.test.ts | T013 data.test.ts | T014 recibo.test.ts
# Exemplo (publicação, testes primeiro):
T058 precisa-publicar/empacotar | T059 smoke | T060 publicar/workflow | T061 visitas-reciboja
```

## Implementation Strategy

- **MVP**: Phases 1–3 (US1): recibo em PDF a partir do formulário, local.
- **Incremental**: US2 (prévia) → US3 (extenso na tela) → US4 (qualidade do PDF) →
  US5/US6 (celular e privacidade) → US7–US9 (P2) → US10 (P3) → páginas e SEO →
  publicação → site → final, com commit por fase quando o responsável pedir.
- Medir desempenho cedo (T033) e corrigir antes de seguir.
- Cada fase termina com lint, typecheck, testes e build do que mudou, saída real em
  `validation.md`. Nada no servidor nem no GitHub sem o responsável.
