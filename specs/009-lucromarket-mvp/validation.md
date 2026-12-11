# Validação — 009 LucroMarket MVP

Registro da saída real de cada verificação de `tasks.md`. Caminhos absolutos da máquina
local foram substituídos por caminhos relativos à raiz do repositório. Nenhum segredo,
endereço do servidor, chave ou dado pessoal é registrado; os testes usam só dados
fictícios.

- **Data de início**: 2026-12-10
- **Branch**: `009-lucromarket-mvp`
- **Commit base**: `918e148` (merge do PR #36 na `main`); `755a436` (spec, plano, tarefas
  e hipótese de monetização confirmada) é o HEAD no início da implementação.
- **Executor**: agente (Claude Code)
- **modern-web-guidance**: guias na versão `2026_11_26-0b45137d` (research §24), CLI
  `1.0.4`; reconsultada nas tarefas de tela, com a versão registrada se mudar.

```text
$ nvm use
$ node -v
v24.23.0
$ pnpm -v
11.25.0
$ node -p "require('./node_modules/turbo/package.json').version"
2.11.13
```

## Phase 1: Setup

### T001 — ADR 0013 aceito

`docs/adr/0013-lucromarket-architecture.md` escrito com as nove decisões de plan.md ("ADRs
planejados") e a linha no índice `docs/adr/README.md`. O responsável aceitou o ADR em
2026-12-10, durante o plano ("ADR 0013 aceito, pode seguir com /speckit-tasks"); o estado
passou a "Aceito (2026-12-10, …)" no ADR, no índice e no plano. Publicado no commit
`4f51d39`.

### T002 — Este arquivo

Criado no formato de `specs/008-printcost-mvp/validation.md`.

### T003 — App criado

`apps/lucromarket/web` espelha a configuração de `apps/printcost/web`, sem importar código
dele. `tsconfig.json`, `postcss.config.mjs`, `vitest.config.ts` e `turbo.json` são
cópias idênticas. `package.json` (`@nativcode/lucromarket-web`; o `build` é
`next build && csp-estatica out --form-action none`), `next.config.ts` (`output: "export"`,
`trailingSlash: true`), `eslint.config.mjs` (`no-console` e `no-restricted-syntax` para
`dangerouslySetInnerHTML` como erro) e o `README.md` inicial foram escritos com o nome do
produto. O README é completado na T069.

### T004 — Dependências

As mesmas versões exatas do PrintCost: `next` 16.4.6, `react`/`react-dom` 19.3.1,
`tailwindcss` 4.3.5, `vitest` 5.1.2, `@playwright/test` 1.65.2, `@axe-core/playwright`
4.14.1 etc.

```text
$ pnpm install
Already up to date
Done in 5.7s using pnpm v11.25.0

$ git diff --stat pnpm-lock.yaml
 pnpm-lock.yaml | 66 +++++++++++++++++++++++++++++++++++++++++++++++++++++++++-
 1 file changed, 65 insertions(+), 1 deletion(-)

hunks: importers (+64: apps/lucromarket/web), importers (1 linha: next do
apps/orcapro/web)

$ diff <(git show HEAD:pnpm-lock.yaml | awk '/^packages:/,/^snapshots:/') \
       <(awk '/^packages:/,/^snapshots:/' pnpm-lock.yaml) && echo "packages: section unchanged"
packages: section unchanged
$ diff <(git show HEAD:pnpm-lock.yaml | awk '/^snapshots:/,0') \
       <(awk '/^snapshots:/,0' pnpm-lock.yaml) && echo "snapshots: section unchanged"
snapshots: section unchanged
```

Nenhum pacote novo e nenhuma variante nova de snapshot. A linha a mais é a divergência
já registrada na spec 007 (T004 do OrçaPro). O peer **opcional** `@babel/core` do `next`
tem duas variantes no lockfile, 7.29.16 e 8.0.1. O pnpm deu a 7.29.16 ao primeiro
importer em ordem alfabética (agora `apps/lucromarket/web`), e o `apps/orcapro/web`
passou para a 8.0.1, a mesma de precifica, printcost, reciboja e site:

```text
antes:  apps/orcapro/web    next 16.4.6(@babel/core@7.29.16)…
depois: apps/lucromarket/web next 16.4.6(@babel/core@7.29.16)…
        apps/orcapro/web    next 16.4.6(@babel/core@8.0.1)…
```

O Next compila com SWC e não usa esse peer, então nada muda no que o OrçaPro instala ou
gera. Divergência registrada em relação ao "só o importer novo mudou" da tarefa. A
verificação de todos os apps na T071 confere que nada regrediu.

```text
$ pnpm install --frozen-lockfile
Already up to date
Done in 438ms using pnpm v11.25.0

$ pnpm audit --prod --audit-level high
No known vulnerabilities found
(exit 0)
```

### T005 — Playwright

`playwright.config.ts` e `e2e/serve-static.mjs` são cópias dos arquivos do PrintCost com a
porta trocada para 4178. O comentário do desempenho cita SC-012, a meta desta spec.
Projetos: `celular` 320 × 640, `celular-390` 390 × 844, `computador` 1440 × 900.
`/uso/calculo` responde 204.

### T006 — Fonte

```text
$ shasum -a 256 apps/printcost/web/src/app/fonts/* apps/lucromarket/web/src/app/fonts/*
3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62  apps/printcost/web/src/app/fonts/InterVariable.woff2
3b0a5fca3d17942cde889069889dedbbbd075e9b599968c82a95f4d944e9b345  apps/printcost/web/src/app/fonts/OFL.txt
3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62  apps/lucromarket/web/src/app/fonts/InterVariable.woff2
3b0a5fca3d17942cde889069889dedbbbd075e9b599968c82a95f4d944e9b345  apps/lucromarket/web/src/app/fonts/OFL.txt
```

### T007 — Página mínima

Arquivos da página mínima:

- `src/app/layout.tsx`: `lang="pt-BR"`, Inter via `next/font/local` e o título de
  research §21.
- `src/app/page.tsx`: o `<h1>` "Descubra quanto realmente sobra de cada venda.".
- `src/app/globals.css`: só o Tailwind e a fonte; os tokens entram na T023.
- `e2e/helpers.ts`: configuração única do axe (`wcag2a`, `wcag2aa`, `wcag21a`,
  `wcag21aa`, `wcag22aa`).
- `e2e/inicial.spec.ts`: o teste da página inicial.

```text
$ pnpm exec turbo run lint typecheck build --filter=@nativcode/lucromarket-web
@nativcode/lucromarket-web:lint: $ eslint .
@nativcode/lucromarket-web:typecheck: $ tsc --noEmit
@nativcode/lucromarket-web:build: $ next build && csp-estatica out --form-action none
@nativcode/lucromarket-web:build: Route (app)
@nativcode/lucromarket-web:build: ┌ ○ /
@nativcode/lucromarket-web:build: └ ○ /_not-found
@nativcode/lucromarket-web:build: csp-estatica: 4 páginas, 4 hashes
 Tasks:    3 successful, 3 total

$ pnpm exec turbo run test:e2e --filter=@nativcode/lucromarket-web
  ✓  1 [celular] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade (525ms)
  ✓  3 [celular-390] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade (550ms)
  ✓  2 [computador] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade (546ms)
  ✓  4 [celular] › e2e/inicial.spec.ts:23:1 › o sinal de cálculo responde 204 no servidor dos testes (7ms)
  ✓  6 [computador] › e2e/inicial.spec.ts:23:1 › o sinal de cálculo responde 204 no servidor dos testes (6ms)
  ✓  5 [celular-390] › e2e/inicial.spec.ts:23:1 › o sinal de cálculo responde 204 no servidor dos testes (7ms)
  6 passed (1.4s)

$ node scripts/check-boundaries.mjs
check-boundaries: 10 pacote(s) verificado(s), nenhuma violação.
```

**`test` (Vitest)**: ainda não há arquivo de teste, e o Vitest sai com código 1 ("No test
files found, exiting with code 1"). Como no PrintCost, não foi acrescentado
`passWithNoTests`: uma pasta sem testes deve falhar. Os testes do domínio entram na
Phase 2 (T008–T014), e a partir dela o `test` passa a ser exigido verde.

## Phase 2: Foundational (domínio e base visual)

### T008–T014 — Testes do domínio, escritos antes do código

Arquivos em `apps/lucromarket/web/src/domain/`: `inteiros`, `entrada`, `calcular`,
`comparar`, `formatar`, `resumo`, `sinal` e `exemplo` (`.test.ts`). Antes da implementação,
os oito arquivos falhavam porque os módulos não existiam:

```text
$ pnpm --filter @nativcode/lucromarket-web exec vitest run
 FAIL  src/domain/calcular.test.ts [ src/domain/calcular.test.ts ]
 … (os oito arquivos)
 Test Files  8 failed (8)
      Tests  no tests
```

O que cobrem:

- **Entrada**: os 16 Cenários de entrada da spec como tabela; cada código de erro na ordem
  do contrato; limites em ±1 na última casa (R$ 1.000.000,00 e 1.000.000,01; 99,99% e
  100%; margem 99,9 e 99,95); o texto do cenário não é alterado ao interpretar.
- **Cálculo**: os 12 cenários de lucro e preço (REF, A, B, F, G, G2, H, C, C0, D, I, J)
  valor a valor, e as garantias 2 a 6 do contrato:
  - a composição fecha ao centavo em 10.000 entradas;
  - o equilíbrio e o preço sugerido batem com a força bruta "menor P a partir do qual"
    numa janela de ±30.000 centavos, em 10.000 entradas cada, com semente fixa;
  - a margem exibida é ≥ a desejada;
  - com margem 0%, o preço sugerido é igual ao equilíbrio;
  - nenhum valor inseguro nas 1.024 combinações dos limites de cada campo;
  - todos os campos no máximo.
- **Comparação** (garantia 7): os Cenários E, E2 e E3, o empate dos três, o empate no
  menor prejuízo, lucro zero contra prejuízo, cenário inválido (`pendente`), campos comuns
  vazios ou inválidos e marketplace repetido.
- **Formatação**: milhar com ponto, sinal de menos U+2212, `−79.930,0%`.
- **Resumo**: os textos de REF (exemplo), A, B, F, H, G, G2, C, E e E3; `null` sem
  resultado válido; um campo inválido de outro modo não bloqueia o resumo.
- **Sinal e exemplo**: `deveEnviarSinal` só com resultado válido, fora do exemplo e sem
  envio anterior; "resultado válido" por modo; o estado inicial reproduz o Cenário REF.

A força bruta começou levando cerca de 9 s por teste (`%` de ponto flutuante em
3 × 10⁸ iterações) e estourava o limite de 5 s do Vitest. Ela passou a atualizar o
quociente e o resto a cada centavo, sem `%`, e caiu para cerca de 0,6 s. É a mesma
verificação, só mais rápida.

### T015–T022 — Implementação

`tipos.ts`, `inteiros.ts` (quociente e resto; recusa argumento não inteiro ou inseguro),
`entrada.ts`, `formatar.ts` (sem `Intl`), `calcular.ts` (busca "a partir do qual" com a
cota inferior antes da busca), `comparar.ts`, `resumo.ts`, `sinal.ts` e `exemplo.ts`.

Diferenças de assinatura em relação ao plano. `contracts/dominio.md`, `data-model.md` e
research §12 foram atualizados para refletir o código:

- `calcularPreco(despesas, margem)` e `equilibrio(despesas)` recebem o custo do produto
  dentro de `Despesas`.
- `simularLucro`, `simularPreco` e `simularComparacao` leem o estado e usam só os campos
  do modo (research §6). Ficam em `calcular.ts` e `comparar.ts`.
- `textoResumo(estado)` calcula o próprio resultado.
- `textoClassificacao` e `fraseSemEquilibrio` são reaproveitados pela tela.
- A classificação ganhou `{ tipo: "comuns", estado: "vazio" | "invalido" }`, para a tela
  distinguir "Informe o preço de venda e o custo do produto" de um campo comum inválido.
- `formatar.ts` ganhou `taxa(pontosBase)` ("16,00%"), usada no resumo.

Decisões de texto onde o contrato não detalhava:

- No resumo, sem preço de equilíbrio, a frase do cartão ocupa a linha inteira.
- Na comparação, cada bloco traz "Total de taxas", e uma linha em branco separa os
  blocos.
- `pendente` com mais de um cenário: "Corrija ou complete os Cenários 1 e 3 para
  comparar.".
- O marketplace aparece entre parênteses também no empate.

```text
$ pnpm --filter @nativcode/lucromarket-web exec vitest run
 Test Files  8 passed (8)
      Tests  177 passed (177)
   Duration  1.79s

testes por arquivo: calcular 18, comparar 13, entrada 55, exemplo 3, formatar 27,
inteiros 37, resumo 16, sinal 8
```

**Tempo da busca no Node (T019)**, Node v24.23.0, máquina local, `performance.now()`:

| Medida                                                                                          | Tempo   |
| ----------------------------------------------------------------------------------------------- | ------- |
| Equilíbrio no pior caso (comissão 99,99%, custo R$ 100,00 → PE R$ 999.950,01), primeira chamada | 3,85 ms |
| O mesmo, média de 100 chamadas depois do aquecimento                                            | 0,87 ms |
| 10.000 cálculos de lucro (`calcularLucro`, dados do REF, preços variando)                       | 3,71 ms |

O pior caso fica bem abaixo da meta de atualização (≤ 100 ms com CPU 4×). A medição no
navegador entra na T054.

### T023 — Tokens

`src/app/globals.css` define:

- os tokens de research §15 com `light-dark()` e o fallback por `data-color-scheme`;
- `color-scheme` na raiz, claro por padrão, e `accent-color` na marca;
- foco com anel de 2 px na marca, claro sobre os painéis;
- `tabular-nums` nos campos e valores;
- a escala do corpo em três tamanhos (`text-base`, `text-sm`, `text-nota` de 13 px) e,
  fora da conta, `text-titulo` (`clamp(2.25rem, 6vw, 3.75rem)`, peso 800, −0,03 em) e
  `text-valor`;
- a classe `.transicao` (160 ms, `cubic-bezier(0.22, 1, 0.36, 1)`), desligada com
  `prefers-reduced-motion: reduce`.

Guias consultados na modern-web-guidance (versão `2026_11_26-0b45137d`): `dark-mode`,
`branded-select-styling`, `forms` e `icons`. Por isso o `<select>` ficou nativo:
`appearance: base-select` seria só um aprimoramento, e a lista do sistema basta para
seis opções.

Token novo em relação a research §15: `realce` (`#EEF6F1` / `#1D2A25`), o fundo de hover
dos botões secundário e fantasma. O texto do painel no escuro é `#F2FBF6` também no
painel de equilíbrio (10,35:1 → 9,81:1).

Contraste WCAG 2.x recalculado para cada par usado, com um script local (fora do
repositório) que aplica a fórmula de luminância relativa da WCAG:

| Par                                            | Mínimo | Claro | Escuro |
| ---------------------------------------------- | ------ | ----- | ------ |
| texto sobre cartão                             | 4,5:1  | 17,85 | 14,60  |
| texto sobre fundo                              | 4,5:1  | 16,76 | 15,69  |
| texto sobre realce (hover)                     | 4,5:1  | 16,23 | 12,53  |
| texto-suave sobre cartão                       | 4,5:1  | 7,58  | 7,21   |
| texto-suave sobre fundo                        | 4,5:1  | 7,11  | 7,74   |
| marca sobre cartão (links, ícones)             | 4,5:1  | 5,20  | 8,79   |
| marca sobre fundo                              | 4,5:1  | 4,88  | 9,44   |
| marca sobre realce                             | 4,5:1  | 4,72  | 7,54   |
| marca-texto sobre marca (botão primário)       | 4,5:1  | 5,20  | 8,15   |
| borda de campo sobre cartão                    | 3:1    | 4,76  | 3,85   |
| prejuízo (texto) sobre cartão                  | 4,5:1  | 6,57  | 6,23   |
| texto do painel sobre painel-lucro             | 4,5:1  | 8,37  | 9,57   |
| texto do painel sobre painel-prejuízo          | 4,5:1  | 8,19  | 10,07  |
| texto do painel sobre painel-equilíbrio        | 4,5:1  | 10,35 | 9,81   |
| selo: texto sobre fundo do selo                | 4,5:1  | 7,10  | 10,54  |
| selo (fundo) sobre painel-lucro                | 3:1    | 7,32  | 6,61   |
| selo (fundo) sobre painel-prejuízo             | 3:1    | 7,17  | 6,96   |
| selo (fundo) sobre painel-equilíbrio           | 3:1    | 9,06  | 6,78   |
| anel de foco (marca) sobre cartão              | 3:1    | 5,20  | 8,79   |
| anel de foco (painel-texto) sobre painel-lucro | 3:1    | 8,37  | 9,57   |
| segmento operacionais sobre cartão             | 3:1    | 7,58  | 6,77   |
| segmento plataforma sobre cartão               | 3:1    | 3,44  | 4,32   |
| segmento impostos sobre cartão                 | 3:1    | 4,91  | 7,95   |
| segmento lucro sobre cartão                    | 3:1    | 5,20  | 8,79   |

Nenhum par abaixo do mínimo. O axe confere de novo nos dois temas a partir da US1.

### T024 — Componentes base

- `src/components/ui/`, no padrão shadcn/ui e sem Radix:
  - `button.tsx`, com as variantes primária, secundária e fantasma e o tamanho ícone, em
    44 px;
  - `input.tsx`, campo de texto com `inputmode="decimal"`, a unidade "R$" ou "%" dentro
    do campo e um `id` para o `aria-describedby`;
  - `label.tsx`;
  - `select.tsx`, nativo, com a seta desenhada por cima.
- `src/lib/utils.ts` (`cn`).
- `src/components/icones.tsx`: loja, recibo, caixa, tendência, alvo, desfazer,
  informação, copiar e a seta do seletor, com a licença ISC do Lucide no topo.
- `src/components/marca.tsx`: quadrado verde arredondado com a linha de tendência,
  nas cores dos tokens.

Os componentes ainda não são usados pela página; entram na US1 (T028–T031).

### T025 — Verificação da fase

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/lucromarket-web
@nativcode/lucromarket-web:test:  Test Files  8 passed (8)
@nativcode/lucromarket-web:build: $ next build && csp-estatica out --form-action none
@nativcode/lucromarket-web:build: csp-estatica: 4 páginas, 4 hashes
 Tasks:    4 successful, 4 total

$ node scripts/check-boundaries.mjs
check-boundaries: 10 pacote(s) verificado(s), nenhuma violação.
```

A partir daqui o `test` do app é exigido verde. A nota da T007 sobre o Vitest sem testes
deixou de valer.

## Phase 3: User Story 1 - Calcular o lucro de uma venda

Guias consultados antes das telas (2026-12-10): modern-web-guidance
`2026_11_26-0b45137d` (`forms`, `validate-input-after-interaction`,
`accessible-error-announcement`) e `gemini-frontend-design`. Recomendações da
`gemini-frontend-design` não seguidas por decisão registrada (research §11, §24):
sobretítulo "— Calculadora de marketplace" e selos "Grátis · sem cadastro", "Exemplo" e de
margem, que estão na referência aprovada.

### T026–T027 — Testes primeiro

`e2e/us1-lucro.spec.ts` (cenários 1–7 da US1, FR-011, mensagens, `aria-invalid`,
`aria-describedby`, anúncio, sem rotas de conta; projetos `celular` e `computador`) e
`e2e/inicial.spec.ts` ampliado (exemplo no HTML sem JavaScript; selo e nota mudam ao
editar). `e2e/helpers.ts` ganhou `preencherLucro`, `campo` e `areaResultado`. Vistos
falhando contra a página mínima da T007:

```text
$ pnpm exec playwright test e2e/us1-lucro.spec.ts e2e/inicial.spec.ts --project=computador
  ✘ … 11 testes da US1 e do exemplo
  ✓ página inicial abre com o título … / o sinal … responde 204 / nenhuma rota de conta
  11 failed
  3 passed (1.3m)
```

Correção do próprio teste durante a implementação: o cenário "obrigatório vazio" passava
pelo preço com `fill` e saía dele (o que já é interação, logo a mensagem aparecia com
razão). Reescrito para esvaziar o preço sem sair do campo e conferir a mensagem só depois
do `blur`.

### T028–T030 — Implementação

- `src/components/calculadora.tsx`: `useReducer` sobre `EstadoPagina` (transições
  `editar`, `sair`, `trocarModo`); resultados derivados a cada render por `simularLucro`;
  "tocado" no `blur` ou após 1.000 ms sem digitar; ao editar, a mensagem só continua se já
  estava visível e o texto segue inválido; região `aria-live="polite"` para os erros;
  `<form novalidate>` que não envia; `<noscript>`.
- `src/components/formulario/`: `campos.ts` (rótulos, unidades e ajudas de
  contracts/ui.md), `mensagens.ts` (+ `mensagens.test.ts`, 16 casos), `campo-numerico.tsx`
  (subgrid rótulo/caixa/ajuda/erro), `cartao.tsx` e `cartoes.tsx` ("Marketplace e preço",
  "Taxas da venda", "Custos por unidade"; seletor nativo).
- `src/components/resultado/`: `painel.tsx` (painéis `painel-lucro`,
  `painel-equilibrio`, `painel-prejuizo`; orientação e "Corrija…"; `role="status"`
  `#anuncio-resultado` depois de 1.000 ms estáveis, sem anunciar o exemplo do
  carregamento), `equilibrio.tsx`, `nota.tsx` e `composicao.tsx` **só com a lista**
  (Preço, três grupos, Total de despesas, Lucro líquido ou Prejuízo), porque a US1 exige o
  total de despesas na tela; a barra e os grupos expansíveis ficam para a T033.
- `src/components/cabecalho.tsx` (sem troca de tema, que é da T049), `rodape.tsx` (links
  para as páginas de texto, criadas na T046) e `icones.tsx` (+ alerta e círculo
  confirmado, do PrintCost).

### T031 — Página e verificação

```text
$ pnpm lint && pnpm typecheck && pnpm test && pnpm build      # apps/lucromarket/web
 Test Files  9 passed (9)
      Tests  193 passed (193)
csp-estatica: 4 páginas, 4 hashes

$ pnpm test:e2e
  10 skipped          # celular-390 na us1-lucro (fica para a US8)
  32 passed (7.9s)    # 14 em celular, 14 em computador, 4 em celular-390

$ node scripts/check-boundaries.mjs
check-boundaries: 10 pacote(s) verificado(s), nenhuma violação.

$ pnpm exec prettier --check "apps/lucromarket/web/**/*.{ts,tsx}" …
All matched files use Prettier code style!
```

JS inicial (scripts de `out/index.html`, `gzip -9`): 7 arquivos, **190.884 bytes
(186 KB)**, dentro da meta de 200 KB (research §20).

**Pré-verificação visual pelo agente** (MCP `chrome-devtools`, build estático, tema claro,
1440 px e janela mínima do Chrome, ~428 px; os 320 px ficam com os E2E): página com o
exemplo como na referência (cabeçalho, abertura, três cartões, painel verde com R$ 28,83 e
"22,2% de margem", composição, equilíbrio R$ 92,95, nota). Ajuste feito: título da
abertura em duas linhas no computador (largura do bloco 46 → 58 rem). Observações para a
T040/T055: (1) campos sem ajuda deixam um espaço vazio abaixo da caixa (linhas vazias do
subgrid); (2) no console, um 404 de recurso ausente (provavelmente o `favicon.ico`, que entra na T053; não conferido); (3) sem o botão
"Calcular lucro" (diferença deliberada).

## Phase 4 — User Story 3: composição (T032–T033)

Guias consultados antes da tela (2026-12-10): modern-web-guidance
`2026_11_26-0b45137d` (`accordion`, `visual-effects`; a ferramenta avisou que existe a
versão `2026_12_03-43a3eefc` da skill, não atualizada aqui) e `gemini-frontend-design`.
Aplicado: `<details>` não exclusivos (sem `name`), marcador do `summary` trocado por
seta que gira (−90° fechado, 0° aberto; transição só em `rotate`, desligada com
`prefers-reduced-motion`), hachura com `repeating-linear-gradient` e `color-mix(in
oklab, …)`, barra `aria-hidden` com a lista como texto. Desvio deliberado da guia
`accordion`: a seta fica **depois** do nome do grupo (a guia prefere antes), para manter
os quadrados coloridos alinhados com "Lucro líquido", como na referência.

### T032 — Testes primeiro

`e2e/us3-composicao.spec.ts`: cenários 1–5 da US3 (lista e soma ao centavo; grupos
expansíveis por clique, Enter e Espaço, vários abertos; barra `aria-hidden` com 4
segmentos proporcionais; prejuízo do Cenário B com marca em 50/55, excedente hachurado e
rótulo "Prejuízo", grupo zero sem segmento, sem rolagem horizontal; equilíbrio sem
segmento de lucro); axe nos estados lucro (com grupos abertos) e prejuízo. Vistos falhando
contra a composição da US1 (só a lista):

```text
$ pnpm exec playwright test e2e/us3-composicao.spec.ts --project=computador
  ✘ cenários 1–5 (element(s) not found: .composicao, .composicao-barra, [data-linha])
  5 failed
```

### T033 — Implementação

`src/components/resultado/composicao.tsx`: barra em CSS (larguras exatas em porcentagem
sobre o preço, ou sobre o total de despesas no prejuízo; espaço de 2 px como borda
transparente, sem alterar a proporção; marca vertical do preço e excedente `.hachura`
posicionados pela mesma porcentagem; "Preço de venda" acima da marca e "Prejuízo" abaixo
do excedente); lista `<ul aria-labelledby>` com "Preço de venda", os três grupos em
`<details>` (itens de contracts/ui.md, zeros como R$ 0,00), "Total de despesas" e "Lucro
líquido" ou "Prejuízo" (marcador hachurado). Alvos de 44 px no celular (`min-h-11`, 32 px
a partir de `lg`). `globals.css`: classe `.hachura`.

```text
$ node -v
v24.23.0          # com Node 22 o pnpm recusa (engines >=24 <25); rodar `nvm use`

$ pnpm exec playwright test e2e/us3-composicao.spec.ts      # apps/lucromarket/web, após build
PASS (10) FAIL (0)    # 5 em celular, 5 em computador; celular-390 pulado (US8)

$ pnpm lint && pnpm typecheck && pnpm test && pnpm build
$ eslint .
$ tsc --noEmit
 Test Files  9 passed (9)
      Tests  193 passed (193)
csp-estatica: 4 páginas, 4 hashes

$ pnpm exec playwright test                                  # todos os E2E
  15 skipped
  42 passed (7.9s)

$ node scripts/check-boundaries.mjs
check-boundaries: 10 pacote(s) verificado(s), nenhuma violação.

$ pnpm exec prettier --check "apps/lucromarket/web/**/*.{ts,tsx,css,md}"
All matched files use Prettier code style!
```

Nota: a primeira checagem do Prettier, pelo filtro `rtk`, resumiu como "formatado" dois
arquivos que tinham avisos; com `rtk proxy` os avisos apareceram, foram corrigidos com
`--write` e a checagem acima é a saída sem filtro.

**Pré-verificação visual pelo agente** (MCP `chrome-devtools`, build estático servido por
`e2e/serve-static.mjs 4178`, tema claro): 1440 px com o exemplo e "Taxas da plataforma"
aberto, conforme a referência (barra com quatro segmentos, lista com os mesmos valores,
itens "Comissão (16,00%) − R$ 20,78" e "Tarifa fixa − R$ 4,00"); 320 px com o Cenário B:
marca do preço perto do fim, excedente hachurado, "Prejuízo" abaixo, linha "Prejuízo
−R$ 5,00" com marcador hachurado, sem rolagem horizontal. Observações: (1) em 320 px
"Custos operacionais" e "Taxas da plataforma" quebram em duas linhas e a seta fica ao
lado da segunda; legível, mas vale olhar na T055; (2) o tema escuro emulado
(`prefers-color-scheme: dark`) não muda a página nesta etapa — a troca de tema é da T049,
então o escuro da composição fica para lá.

## Phase 5 — User Story 2: "Que preço cobrar" (T034–T036)

Guias consultados antes da tela (2026-12-10): modern-web-guidance
`2026_11_26-0b45137d` (`tabs`, estratégia 1 de transbordamento; busca por "segmented
control radio group" apontou também `forms` e `brand-consistent-forms`, já seguidos nas
telas da US1) e `gemini-frontend-design` (controle de seleção não botão para modos;
transições com propriedades explícitas).

**Decisão interina (registrar para a US4):** o grupo "Modo de cálculo" tem por ora só
"Quanto eu lucro" e "Que preço cobrar". "Comparar marketplaces" entra com a tela da
comparação (T041–T042), para não mostrar um modo sem formulário nem resultado. A T042
deve acrescentar a opção em `src/components/modo.tsx` (`MODOS`).

### T034 — Testes primeiro

`e2e/us2-preco.spec.ts`: cenários C (R$ 101,78; lucro R$ 25,45; 25,0%; total R$ 76,33;
equilíbrio R$ 70,37; composição; anúncio "Preço sugerido R$ 101,78."), C0 (R$ 70,37 e o
aviso de margem 0%), D, I e J (mensagens de contracts/ui.md, sem painel), margem vazia
(orientação) e "25,05" (inválida, mensagem após `blur`); troca de modo (legenda, rádio
inicial marcado no HTML exportado, setas, foco no rádio, cartão "Marketplace e margem",
sem campo de preço no modo preço, sem rolagem horizontal, axe); compartilhamento nas duas
direções (custo, taxas e marketplace iguais; preço digitado e margem preservados). Vistos
falhando contra a página da Phase 4:

```text
$ pnpm exec playwright test e2e/us2-preco.spec.ts --project=computador
  ✘ 6 testes (rádios e campo "Margem desejada" ausentes)
  6 failed
```

Correção do próprio teste: a expressão que procurava `checked` no HTML exportado supunha
a ordem `value` → `checked`; o React grava `checked=""` antes do `value`. Reescrita para
achar o `<input>` do rádio e depois o atributo, em qualquer ordem.

### T035–T036 — Implementação

- `src/components/modo.tsx`: `<fieldset>` com `<legend>` "Modo de cálculo" (só leitor de
  tela) e rádios nativos (`name="modo"`, setas nativas); o rádio cobre o segmento e recebe
  clique e foco; o marcado tem fundo de realce, cor da marca e borda inferior de 3 px por
  sombra interna (sem mudar dimensões); rolagem interna se não couber; alvos de 44 px.
- `src/components/formulario/cartoes.tsx`: `CartaoMarketplaceMargem` (Marketplace +
  Margem desejada; mesma nota do cartão).
- `src/components/resultado/painel.tsx`: `ResultadoPrecoArea` e `frasePreco` (orientação,
  "Corrija…", os três motivos sem preço; painel `painel-lucro` "Preço de venda sugerido"
  com o selo da margem efetiva; linha "Lucro líquido estimado"; aviso de margem 0%;
  composição e equilíbrio).
- `src/components/calculadora.tsx`: troca de modo acima das duas colunas; o cartão do
  marketplace muda com o modo; erros da margem; o `role="status"` do resultado subiu para
  a calculadora (antes ficava dentro da área do modo e seria desmontado na troca, sem
  anunciar o novo estado, research §7).

```text
$ pnpm exec playwright test e2e/us2-preco.spec.ts           # após build
  6 skipped          # celular-390 (US8)
  12 passed (4.4s)

$ pnpm lint && pnpm typecheck && pnpm test && pnpm build    # apps/lucromarket/web, Node 24
$ eslint .
$ tsc --noEmit
 Test Files  9 passed (9)
      Tests  193 passed (193)
csp-estatica: 4 páginas, 4 hashes

$ pnpm exec playwright test                                  # todos os E2E
  21 skipped
  54 passed (9.5s)

$ node scripts/check-boundaries.mjs
check-boundaries: 10 pacote(s) verificado(s), nenhuma violação.

$ pnpm exec prettier --check "apps/lucromarket/web/**/*.{ts,tsx,css,md}"   # sem filtro rtk
All matched files use Prettier code style!
```

**Pré-verificação visual pelo agente** (MCP `chrome-devtools`, build estático, tema
claro): 1440 px no modo preço com o exemplo e margem 25% (painel "Preço de venda
sugerido" R$ 136,80, "25,0% de margem", linha de lucro R$ 34,20, composição e equilíbrio
R$ 92,95); o controle de modo fica numa linha acima de "Dados da venda". Em 320 px os
dois segmentos passavam 16 px da largura (302 px de conteúdo em 286 px) e mostravam barra
de rolagem; ajuste: recuo horizontal de 12 px e espaço de 2 px abaixo de 640 px. Depois:
284 px de conteúdo em 284 px, sem rolagem, segmentos com 44 px de altura. Com o terceiro
modo (US4), o grupo vai rolar em 320 px: a T042/T040 deve tratar o indício de rolagem
(guia `tabs`, esmaecimento nas bordas) ou rótulos que caibam.

## Phase 6 — User Story 6: "Limpar" (T037–T038)

Guias consultados antes da tela (2026-12-11): modern-web-guidance
`2026_11_26-0b45137d` (`accessibility`, §5 "Manage focus correctly to and from updated
content" e §8 "Live Regions": uma região `polite`, pequena espera quando o foco está sendo
movido). `gemini-frontend-design` sem recomendação nova: botão secundário já existente
(`buttonVariants` `secundaria`) com o ícone `undo-2`.

### T037 — Testes

`e2e/us6-limpar.spec.ts` (tema escuro emulado; qualquer `dialog` falha o teste):
cenários 1 e 2 em "Quanto eu lucro" (nove campos e margem preenchidos, Shopee; depois de
"Limpar", campos vazios nos dois modos, marketplace "Não informado", sem `.painel`,
orientação; modo e tema iguais; foco no "Marketplace"; `#anuncio-resultado` "Simulação
limpa", que continua depois de 1,5 s, sem a orientação por cima); cenários 1 e 2 em "Que
preço cobrar" (erro de campo visível antes; depois, nenhum `aria-invalid`, `#anuncio-erros`
vazio, modo mantido); cenário 3 (selo "Exemplo" sai, não volta ao trocar de modo nem ao
digitar; recarregar volta ao Cenário REF); cenário 4 (botão `type="button"` dentro da
região "Dados da venda", na linha do título, contorno de campo e sem fundo da marca, ícone
`aria-hidden`, nenhum botão no grupo "Modo de cálculo", axe sem violações).

O teste foi escrito antes da implementação, mas **não** foi executado contra a página da
Phase 5 (não há registro de falha vista); a cobertura vale pela execução abaixo.

### T038 — Implementação

- `src/components/calculadora.tsx`: ação `limpar` no reducer (`ESTADO_LIMPO` com
  `tocados` novo; preserva `modo` e `sinalEnviado`); botão "Limpar" (`Button`
  `secundaria`, `IconeDesfazer` + texto) ao lado do `<h2>` "Dados da venda"; ao limpar,
  zera os erros anunciados (`useAnuncioErros().zerar`), pede o aviso e põe o foco no
  seletor de marketplace (primeiro campo dos dois modos; o modo não muda, então ele já está
  no DOM).
- `src/components/resultado/painel.tsx`: `useAnuncioResultado` devolve `{ texto, avisar }`;
  `avisar("Simulação limpa", fraseSeguinte)` escreve o aviso depois de 500 ms (não fala por
  cima do foco) e dá a frase do estado limpo como já anunciada, para a orientação não
  substituir o aviso após a pausa de 1.000 ms. Esvaziar antes de escrever repete o aviso
  num segundo "Limpar".
- O modo "Comparar marketplaces" ainda não existe (Phase 8): a volta a 2 cenários vazios
  já está no reducer (`terceiroAtivo = false`, cenários vazios) e entra no E2E da US4.

```text
$ pnpm lint && pnpm typecheck && pnpm test     # apps/lucromarket/web, Node 24
ESLint: No issues found
$ tsc --noEmit
 Test Files  9 passed (9)
      Tests  193 passed (193)

$ pnpm exec turbo run build --filter=@nativcode/lucromarket-web
csp-estatica: 4 páginas, 4 hashes
 Tasks:    1 successful, 1 total

$ pnpm exec playwright test e2e/us6-limpar.spec.ts
PASS (8) FAIL (0)          # celular e computador; celular-390 pulado (US8)

$ pnpm exec playwright test                    # todos os E2E do LucroMarket
PASS (62) FAIL (0)

$ pnpm exec prettier --check <arquivos alterados>
All matched files use Prettier code style!
```

## Phase 7 — User Story 8: celular e computador (T039–T040)

Guias consultados antes da tela (2026-12-11): modern-web-guidance
`2026_11_26-0b45137d` (`css-layout`, §3: flexbox para uma coluna simples, `subgrid` só
quando é preciso alinhar irmãos; `accessibility`, §5, já lido na Phase 6).
`gemini-frontend-design`: sem recomendação nova; a referência visual prevalece.

### T039 — Testes

`e2e/us8-dispositivos.spec.ts` (projetos `celular` 320 px, `celular-390` e `computador`
1440 px; modos "Quanto eu lucro" e "Que preço cobrar"):

- cenário 1: sem rolagem horizontal da página com exemplo, vazio e erro de campo;
- cenário 2: celular em uma coluna, resultado abaixo de "Dados da venda", `position:
static`; a partir de 1024 px, duas colunas (proporção entre 0,54 e 0,62, ~ 7/12),
  resultado `sticky` preso a 16 px do topo ao rolar dentro do formulário, conteúdo longe
  das bordas (largura máxima);
- cenário 4: só teclado, desde o início da página (troca de modo por seta): marca, rádio
  marcado, "Limpar", marketplace, campos na ordem visual, links do rodapé; posições de cima
  para baixo (no celular, nunca volta para cima); anel `:focus-visible` em cada parada;
- alvos ≥ 44 × 44 px no celular (`a[href]`, `button`, `input`, `select` visíveis);
- `<noscript>` com "A calculadora precisa de JavaScript ativado." no HTML servido;
- axe sem violações nos dois modos.

Falhas da primeira execução, todas do próprio teste (a página já atendia): o percurso de
teclado começava depois do rádio clicado (agora parte do topo e troca o modo pela seta); o
`sticky` era medido depois do fim da grade, onde ele se solta por definição (agora rola
100 px dentro do formulário); o `javaScriptEnabled: false` do Playwright não liga o modo
"sem scripts" do parser, então o `<noscript>` é conferido no HTML. Cenários 3 (comparação)
e 5 (troca de tema) ficam para a US4 e a US7.

### T040 — Ajustes e conferência

Pré-verificação pelo agente (MCP `chrome-devtools`, build estático servido por
`e2e/serve-static.mjs`, tema claro), contra `referencia-visual.png` em 1440 px:

- Confere: cabeçalho, sobretítulo com travessão, título, subtítulo; "Dados da venda" com
  "Limpar" na linha; três cartões com as grades 2 / 3 / 2 + 3; painel "Lucro líquido
  estimado" R$ 28,83 e 22,2% de margem, "Como o preço se divide", "Preço de equilíbrio"
  R$ 92,95 e a nota; duas colunas (~ 7/12 e 5/12) com largura máxima.
- Diferenças deliberadas da spec vistas: troca de modo, sem "Calcular lucro", explicações
  dos campos, grupos expansíveis na composição, links do rodapé.
- **Corrigido**: "Limpar" tinha contorno (variante `secundaria`); na referência é só ícone
  e texto cinza. Passou para a variante `fantasma` com `text-texto-suave` (hover
  `text-texto`), ainda secundário e com 44 px; o E2E da US6 confere fundo transparente,
  borda 0 e altura ≥ 44 px.
- **Corrigido** (320 px): campos sem ajuda (Marketplace, Embalagem, Outros custos) tinham
  97 px de altura por causa das linhas vazias do `subgrid` com `gap`. No celular o campo
  passa a ser uma pilha flex e as linhas vazias somem (`CLASSE_CAMPO`,
  `CLASSE_LINHA_VAZIA` em `formulario/cartao.tsx`); a partir de `sm` volta o `subgrid`.
  Depois: 70 px em 320 px; em 1440 px as caixas de cada linha continuam com o mesmo topo
  (648 / 909 / 1190 / 1333 px).
- 320 px: uma coluna, `scrollWidth` 320 = largura, resultado depois do formulário.
- Console: só `GET /favicon.ico` 404 (os ícones entram na T053). Sem violação de CSP.
- **Achado (para a US7)**: com o sistema no escuro, a página fica clara: o escuro só entra
  por `data-color-scheme`, que depende da troca de tema (T049). Os dois temas e o
  contraste no escuro ficam para a US7.
- **Nota** (research §16, "limitado à altura da janela"): o resultado tem 773 px em 1440 ×
  900; não foi posto `max-height` com rolagem interna (criaria uma região rolável que
  precisa de foco). Em janelas mais baixas, a parte de baixo do resultado aparece ao
  chegar ao fim do formulário, que é mais alto (974 px). Fica para a revisão visual do
  responsável.

```text
$ pnpm lint && pnpm typecheck && pnpm test     # apps/lucromarket/web, Node 24
ESLint: No issues found
$ tsc --noEmit
 Test Files  9 passed (9)
      Tests  193 passed (193)

$ pnpm exec turbo run build --filter=@nativcode/lucromarket-web
csp-estatica: 4 páginas, 4 hashes

$ pnpm exec playwright test e2e/us8-dispositivos.spec.ts
  17 passed          # 1 pulado: alvos de toque no computador

$ pnpm exec playwright test                    # todos os E2E do LucroMarket
  79 passed, 26 skipped

$ pnpm exec prettier --check "apps/lucromarket/web/**/*.{ts,tsx,css,md}"
All matched files use Prettier code style!
```

## Phase 8 — User Story 4: "Comparar marketplaces" (T041–T042)

Guias consultados antes da tela (2026-12-11): modern-web-guidance
`2026_11_26-0b45137d` (`card`: `<article>` como raiz, `<header>` quando há mais que o
título, `<footer>` no fim, layout pelo espaço do próprio cartão com `container-type:
inline-size`). `gemini-frontend-design`: sem recomendação nova; o texto "Maior lucro" /
"Menor prejuízo" / "Empate" no cartão é estado semântico exigido pela spec (destaque não
só por cor), não selo decorativo.

### T041 — Testes

`e2e/us4-comparar.spec.ts` (projetos `celular` 320 px e `computador`; `celular-390`
pulado; qualquer `dialog` falha o teste): cenário 1 (cartão "Produto" com preço e custo
comuns; dois `<article>` "Cenário N" com rótulos acessíveis "Comissão, Cenário 2" etc.;
Cenário 1 = exemplo de "Quanto eu lucro", ida e volta entre os modos; campos do 2º
cenário fora de "Quanto eu lucro"); cenário 2 (Cenário E: "Maior lucro: Cenário 1 (Mercado
Livre)", pés R$ 40,00 / 40,0% / R$ 20,00 / R$ 60,00 e R$ 38,00 / 38,0% / R$ 22,00 /
R$ 62,00, destaque em texto, anúncio "Maior lucro: Cenário 1 (Mercado Livre)." depois da
pausa); cenário 3 (E2, empate sem vencedor); cenário 4 (cenário inválido identificado,
válido com resultado, sem classificação, erro anunciado como "Comissão, Cenário 2: …";
sem preço e custo, orientação dos comuns); cenário 5 (E3, "Menor prejuízo: Cenário 2");
cenário 6 (acrescentar e remover o 3º, foco de research §10, valores descartados);
cenário 7 (marketplace repetido); "Limpar" na comparação; sem rolagem horizontal com 3
cenários, empilhados no celular e lado a lado no computador; axe.

O teste foi escrito numa sessão anterior, antes da implementação, mas não há registro de
uma execução falhando contra a página da Phase 7; a cobertura vale pela execução abaixo.

### T042 — Implementação

- `formulario/cenario.tsx`: `CartaoProduto` (Preço de venda e Custo do produto) e
  `CartaoCenario` (`<article aria-labelledby>`, `<h3>`, destaque em texto, "Remover
  Cenário 3", marketplace + sete campos em `@container` com duas colunas a partir de
  `@md`, resultado no `<footer>`). `campo-numerico.tsx` e `cartoes.tsx` aceitam
  `complementoRotulo` (", Cenário N" em texto oculto dentro do `<label>`).
- `resultado/comparacao.tsx`: `destaqueDo`, `fraseComparacao`, `PeCenario` (lucro ou
  prejuízo, margem, total de taxas, total de despesas; ou o motivo de não haver
  resultado) e `LinhaClassificacao`.
- `calculadora.tsx`: transições `acrescentarCenario` e `removerCenario` (3º cenário vazio;
  remover também descarta os "tocados" dele); `flushSync` + foco no marketplace do
  Cenário 3 ao acrescentar e em "Acrescentar cenário" ao remover; "Limpar" leva o foco ao
  primeiro campo do modo ("Preço de venda" na comparação); erros anunciados com o número
  do cenário; frase do anúncio por modo (`fraseDo`). `modo.tsx`: o terceiro rádio.
- **Disposição**: na comparação a página tem uma coluna larga: "Dados da venda" (cartão
  "Produto", no `<form>`), depois a região "Comparação" com a linha de classificação, a
  grade `repeat(auto-fit, minmax(min(18rem, 100%), 1fr))` com os cenários, "Acrescentar
  cenário" e a nota. Assim valem ao mesmo tempo a ordem do documento (`<h2>` "Comparação"
  depois do formulário) e "linha de classificação acima dos cenários" (contracts/ui.md).
  Os campos dos cenários ficam fora do `<form>` (o formulário não envia nada; Enter não
  tem efeito em nenhum dos dois casos).
- **Interpretação** (contracts/ui.md, "`role="status"` do modo"; T042, "linha de
  classificação com `role="status"`"): o anúncio é o `#anuncio-resultado` da área, com a
  mesma frase depois de 1.000 ms sem mudança (research §8). A linha visual
  `#classificacao` não é uma segunda região viva: com as duas, o leitor de tela leria a
  frase duas vezes, e a linha mudaria a cada tecla. Se o responsável preferir a linha como
  região viva, a mudança é pequena.
- **Corrigido** (achado da Phase 7, fora da US4): no celular os rótulos dos campos
  ficavam alinhados à direita (`self-end` numa pilha flex). Agora `sm:self-end` (só no
  `subgrid`); novo teste em `us8-dispositivos.spec.ts` confere o rótulo alinhado à
  esquerda do campo nos três modos. Antes: "Marketplace" em x = 203 px em 320 px.
- **Achado (para o responsável)**: com o exemplo inicial, o Cenário 2 vem vazio, e campos
  vazios valem zero (RN da spec); a comparação mostra então "Maior lucro: Cenário 2" com
  R$ 81,90, sem taxas. As regras estão corretas, mas o primeiro contato com o modo pode
  confundir. Opções: preencher o Cenário 2 no exemplo (ex.: Shopee) ou tratar um cenário
  sem nenhum campo como incompleto. Não foi mudado: é decisão de spec.

Pré-verificação pelo agente (Playwright, build estático): em 1440 px, dois cenários lado
a lado (576 px cada; três colunas com o 3º cenário), "Produto" com duas colunas, destaque
no cartão com borda e texto; em 320 px, `scrollWidth` 320, cenários empilhados, foco no
marketplace do Cenário 3 ao acrescentar; o grupo "Modo de cálculo" (472 px) rola dentro de
si (286 px), como em research §7.

```text
$ pnpm lint && pnpm typecheck && pnpm test     # apps/lucromarket/web, Node 24
ESLint: No issues found
$ tsc --noEmit
 Test Files  9 passed (9)
      Tests  193 passed (193)

$ pnpm exec turbo run build --filter=@nativcode/lucromarket-web
csp-estatica: 4 páginas, 4 hashes
 Tasks:    1 successful, 1 total

$ pnpm exec playwright test e2e/us4-comparar.spec.ts
PASS (17) FAIL (1)         # 1ª execução: cenários empilhados no computador
                           # (`lg:col-span-2` da troca de modo criava 2 colunas)
PASS (18) FAIL (0)         # depois da correção

$ pnpm exec playwright test                    # todos os E2E do LucroMarket
PASS (100) FAIL (0)

$ pnpm exec prettier --check "apps/lucromarket/web/**/*.{ts,tsx,css}"
All files formatted correctly
$ node scripts/check-boundaries.mjs
check-boundaries: 10 pacote(s) verificado(s), nenhuma violação.
```

## Phase 9 — User Story 5: "Copiar o resultado" (T043–T044)

Guias consultados antes da tela (2026-12-11): modern-web-guidance
`2026_11_26-0b45137d` (`copy-button`: `type="button"` com o texto visível como nome,
ícone decorativo trocado no sucesso e na falha, `role="status"` fora do botão e igual para
quem vê e para o leitor de tela, limpo depois de um tempo, botão nunca desabilitado,
espaço sem quebra na repetição por causa do VoiceOver, Async Clipboard sem `execCommand`
porque a página é servida em HTTPS). Adaptação: o clique chama a cópia diretamente, sem
Invoker Commands, porque o texto vem do estado (`textoResumo`) e não de um elemento da
página. `gemini-frontend-design`: botão secundário, sem destaque que dispute com o
resultado.

### T043 — Testes primeiro

`e2e/us5-copiar.spec.ts` (projetos `celular` 320 px e `computador`; `celular-390`
pulado; permissões `clipboard-read` e `clipboard-write`): cenários 1, 4 e 8 (exemplo em
"Quanto eu lucro" copia exatamente o texto de contracts/ui.md, com "Valores
ilustrativos"; editado, termina em "Valores estimados"; sem marketplace, a linha sai);
cenário 2 (Cenário C em "Que preço cobrar", texto exato); cenário 3 (Cenário E na
comparação, texto exato); cenário 5 (`#mensagem-copia` com `role="status"` fora do botão,
"Resultado copiado", repetição com espaço sem quebra, botão sempre ativo, mensagem limpa
depois de 3 s, axe); cenário 6 (`writeText` rejeitando: mensagem de falha e `<textarea
readonly>` "Resumo do resultado" com o texto, focado e todo selecionado, axe; sem
`navigator.clipboard`, a mesma falha); cenário 7 (sem botão com resultado inválido ou
incompleto nos três modos: custo inválido, margem vazia, comissão de 60% com margem de 50%,
cenário inválido, preço vazio).

Primeira execução, antes da implementação: `PASS (0) FAIL (12)` (sem o botão).

### T044 — Implementação

- `src/lib/copiar.ts`: `copiarTexto` (Async Clipboard; `false` na recusa ou sem a API)
  e `diferenciarRepeticao`.
- `src/components/resultado/copiar.tsx`: `Copiar` (botão `secundaria` com ícone de
  cópia, que vira confirmação ou alerta; status "Resultado copiado" ou "Não foi possível
  copiar. Selecione o texto abaixo e copie manualmente.", limpo depois de 3 s; na falha,
  `<textarea readonly>` selecionado e focado).
- `calculadora.tsx`: `textoResumo(estado)` uma vez por render; o botão entra depois da
  nota de estimativa nas três áreas de resultado (contracts/ui.md, ordem do documento) e
  sai quando não há resumo.
- **Texto da falha**: research §12 diz "Não foi possível copiar"; a mensagem completa
  acrescenta o que fazer ("Selecione o texto abaixo e copie manualmente."), como no
  PrintCost (spec 008).

Pré-verificação pelo agente (Playwright, build estático): em 1440 px, "Copiar resultado"
abaixo da nota, com "Resultado copiado" ao lado e o ícone de confirmação; em 320 px, com
`navigator.clipboard` ausente, o `<textarea>` recebe o foco e `scrollWidth` continua 320.

```text
$ pnpm lint && pnpm typecheck && pnpm test     # apps/lucromarket/web, Node 24
ESLint: No issues found
$ tsc --noEmit
      Tests  193 passed (193)

$ pnpm exec turbo run build --filter=@nativcode/lucromarket-web
csp-estatica: 4 páginas, 4 hashes
 Tasks:    1 successful, 1 total

$ pnpm exec playwright test e2e/us5-copiar.spec.ts
PASS (0) FAIL (12)         # antes da implementação
PASS (12) FAIL (0)         # depois

$ pnpm exec playwright test                    # todos os E2E do LucroMarket
PASS (112) FAIL (0)

$ pnpm exec prettier --check "apps/lucromarket/web/**/*.{ts,tsx,css}"
All files formatted correctly
```

## Phase 10 — User Story 7: termos financeiros e páginas de texto (T045–T047)

Guias consultados antes da tela (CLAUDE.md, "Interface web"): `modern-web-guidance`
(`navbar`, seção "Indicating the Current Page": `aria-current="page"` como gancho de
estilo e indicação que não depende só da cor) e `gemini-frontend-design` (páginas de
conteúdo abrem direto no `<h1>`, sem sobretítulo; prosa de até 65 caracteres; três tamanhos
de texto no corpo).

### T045 — Testes primeiro

`e2e/paginas.spec.ts` (20 testes × 3 projetos):

- rodapé em `/` e nas três páginas: texto da marca, "Um produto independente da NativCode
  Factory.", os quatro links com seus `href`, `aria-current="page"` só no link da página
  aberta (nenhum em `/`); navegação pelo rodapé da calculadora até cada página;
- cada página: status 200, título "<página> — LucroMarket", `lang="pt-BR"`, um único
  `<h1>`, descrição própria e diferente das outras, marca do cabeçalho levando a `/`,
  "Voltar para a calculadora", axe;
- Perguntas frequentes: uma pergunta `<h2>` por tema da US7, cenário 2 (receita, lucro e
  margem; comissão e tarifa fixa; preço de equilíbrio; taxas informadas pela pessoa e que
  mudam), mais a do centavo ("Conflitos", item 4), cada resposta num `<section>` rotulado
  pela pergunta;
- Privacidade (FR-052) e Termos (FR-053): os trechos obrigatórios;
- ajudas dos campos (US7, cenário 1): as sete ajudas do modo lucro e a da margem desejada
  visíveis e ligadas por `aria-describedby`; embalagem e outros custos só com a unidade;
  a descrição acessível chega com o foco do teclado.

Antes da implementação: 15 passaram (rodapé em `/` e ajudas, já existentes desde as
fases anteriores) e 45 falharam (páginas inexistentes).

### T046 — Implementação

- `src/content/paginas.ts`: textos das três páginas (título, descrição, seções), como
  dados; aguardam a aprovação da T047.
- `src/components/pagina-de-texto.tsx`: cabeçalho, `<main>` com `<article>` de até 65ch,
  `<h1>`, cada seção num `<section aria-labelledby>` com `<h2>`, link de volta e rodapé com
  `atual`; `metadadosDaPagina` dá título e descrição (canônica e Open Graph ficam para a
  T053).
- `src/app/perguntas-frequentes/page.tsx`, `privacidade/page.tsx`, `termos/page.tsx`.
- `src/components/rodape.tsx`: o link atual fica em negrito, na cor do texto e sem
  sublinhado (não só pela cor, WCAG 1.4.1).

Interpretações (para a revisão do responsável na T047):

- **Exemplo numérico**: a resposta sobre margem usa o exemplo inicial (R$ 129,90 → R$ 28,83,
  22,2%), já conferido pelos E2E de `inicial.spec.ts`; a de comissão usa 16% de R$ 100,00.
- **Privacidade antecipa a Phase 11**: o texto descreve o tema escuro guardado e o sinal de
  cálculo como a spec os define (FR-057, research §13 e §17), que só serão implementados
  nas T049 e T051. Se a implementação mudar, o texto muda junto.
- **Termos**: acrescentei dois pontos que a FR-053 não lista, para a pessoa entender o
  limite da estimativa: custos não informados (devoluções, cupons, parcelamento) ficam de
  fora, e os nomes dos marketplaces só identificam o canal, sem vínculo (uso nominativo,
  research §21). Podem sair na aprovação.
- **Sem acordeão**: as respostas ficam sempre visíveis, como decidiu a research §21.

```text
$ pnpm lint && pnpm typecheck                   # apps/lucromarket/web, Node 24
ESLint: No issues found
$ tsc --noEmit

$ pnpm build
csp-estatica: 7 páginas, 7 hashes

$ pnpm exec playwright test e2e/paginas.spec.ts
15 passed (45 falharam)    # antes da implementação
60 passed (5.0s)           # depois

$ pnpm test
      Tests  193 passed (193)

$ pnpm exec playwright test                    # todos os E2E do LucroMarket
PASS (172) FAIL (0)

$ node scripts/check-boundaries.mjs
check-boundaries: 10 pacote(s) verificado(s), nenhuma violação.

$ pnpm format:check                            # raiz
[warn] specs/006-reciboja-mvp/validation.md   # de outro produto, fora desta feature
```

Achado: o `pnpm format:check` da raiz apontava também `calculadora.tsx` e
`e2e/us4-comparar.spec.ts`, commitados nas Phases 8 e 9 sem formatar (a conferência da
Phase 9 usou um glob mais estreito). Foram formatados nesta fase, só espaços e quebras de
linha; lint, typecheck, build e os 172 E2E rodaram de novo depois disso, sem falhas. O aviso do
ReciboJá fica para uma branch `chore/` a partir da `main`.

### T047 — Aprovação dos textos (responsável)

**Aprovada pelo responsável em 2026-12-11**, sem alterações: textos de Perguntas
frequentes, Privacidade e Termos de uso (`src/content/paginas.ts`, commit `5c92811`) e
ajudas dos campos (`src/components/formulario/campos.ts`, contracts/ui.md, "Campos"),
revisados no build estático servido em `http://127.0.0.1:4178/`. A aprovação inclui os dois
pontos acrescentados aos Termos (custos não informados; sem vínculo com os marketplaces) e
o texto de Privacidade que antecipa o tema escuro e o sinal de cálculo (T049, T051).

## Phase 11 — Tema, sinal, SEO e marca (T048–T056)

Guias consultados antes da tela: `modern-web-guidance` `dark-mode-toggle` e
`gemini-frontend-design`. **Divergência registrada**: o guia recomenda seguir o sistema
por padrão e evitar botão fixo no cabeçalho. A spec (FR-006) e a research §13 decidiram o
claro por padrão, sem ler o sistema, e o botão no cabeçalho, como no PrintCost. Segui a
decisão (CLAUDE.md, "Direção visual"). Do guia, foram aplicados: o script inline mínimo
antes da primeira pintura, o `try/catch`, a sincronização pelo evento `storage` e o botão
de dois estados com os dois ícones e o nome acessível fixo.

### Testes primeiro (T048, T050, T052, T054 e metadados da T053)

- `e2e/tema.spec.ts` (22 testes): claro com o sistema claro ou escuro; escuro guardado,
  mantido ao recarregar sem piscar (cor lida no `DOMContentLoaded`) e na primeira pintura
  sem os bundles; voltar ao claro remove a chave; vale nas páginas de texto; armazenamento
  bloqueado sem erro; outra aba (`storage`); "Limpar" não muda o tema; valores `light` e
  desconhecido ignorados; axe nos dois temas nos três modos, com prejuízo, com erro de
  campo e nas três páginas de texto.
- `e2e/privacidade.spec.ts` (5 testes): fluxo completo (três modos com o exemplo, copiar,
  tema, limpar, cálculo próprio, outros modos, segundo cálculo): só arquivos do build e
  `/uso/calculo`, uma vez, `GET` sem corpo, consulta, cookie nem referer, nunca com o
  exemplo; nada no endereço; armazenamento só com `lucromarket-tema`; novo sinal ao
  recarregar; sinal na comparação com o primeiro cenário calculado; falha no sinal sem
  efeito.
- `e2e/csp.spec.ts` (12 testes): `<meta>` de CSP (hashes, sem `unsafe-inline`,
  `connect-src 'self'`, `form-action 'none'`) e nenhuma violação nas quatro páginas e na
  404, nos dois temas; fluxo completo sem violação; `<script>` digitado não executa.
- `e2e/desempenho.spec.ts` (3 testes): CPU 4× pelo CDP, `keydown` → mudança do cartão
  principal; pior caso da busca (comissão 99% + impostos 0,99%); JS inicial com gzip.
- `e2e/paginas.spec.ts` (+9 testes): canônica, Open Graph, Twitter, ícones, JSON-LD
  `WebApplication`, metadados próprios das páginas de texto, 404 (status, `noindex`,
  axe), `robots.txt`, `sitemap.xml` com as quatro páginas e as medidas dos PNG.

Antes da implementação (projeto `computador`): 33 falharam e 37 passaram (desempenho e
os testes de privacidade e CSP que não dependiam do tema nem do sinal).

### Implementação (T049, T051, T053)

- **Tema**: `src/lib/tema.ts` (chave, aplicar, ler, guardar), `components/theme-script.ts`
  (só aceita `dark`; o `light` antigo do PrintCost não existe aqui) e
  `components/theme-toggle.tsx` (botão "Tema escuro" com `aria-pressed`) no cabeçalho;
  realce do ícone ativo em `globals.css` (`.alternar-tema`); ícones sol e lua copiados do
  PrintCost. O script entra no `<head>` do `layout.tsx` (única exceção à regra de lint,
  ADR 0013) e o `csp-estatica` passou de 7 para 8 hashes.
- **Sinal**: `src/lib/sinal.ts` e um efeito em `calculadora.tsx` que usa
  `deveEnviarSinal`/`temResultadoValido` (já testados no domínio) e a ação
  `sinalEnviado`; "Limpar" mantém o sinal do carregamento.
- **SEO e marca**: `src/app/metadados.ts` (título, descrição com os termos de research §21,
  JSON-LD, metadados das páginas de texto com a imagem herdada do layout), `layout.tsx`
  (`metadataBase`, canônica, Open Graph, Twitter), JSON-LD só na calculadora
  (`page.tsx`), `robots.ts`, `sitemap.ts`, `not-found.tsx`, `icon.svg` (a marca com as
  cores do tema claro), `apple-icon.png` (180 × 180, 2.011 bytes) e `opengraph-image.png`
  (1200 × 630, 60.717 bytes), gerados uma vez com o Chromium do Playwright e a Inter do
  app por um script temporário fora do repositório e conferidos visualmente;
  `opengraph-image.alt.txt`.
- **US8**: o teste de ordem do teclado passou a esperar o botão de tema logo depois da
  marca (o contrato já previa a troca de tema no cabeçalho).

### T054 — Números medidos

| Projeto     | Lucro, CPU 4× (ms)      | Pior caso da busca (ms) | JS inicial (gzip)    |
| ----------- | ----------------------- | ----------------------- | -------------------- |
| celular     | 4,8 3,3 3,5 3,8 2,8 2,0 | 5,8 6,4 4,3 5,9 2,9 4,9 | 154,8 KB, 7 arquivos |
| celular-390 | 4,3 2,9 4,0 3,1 3,7 1,4 | 5,4 6,8 3,0 5,6 2,4 5,5 | 154,8 KB, 7 arquivos |
| computador  | 4,9 4,1 3,4 3,5 3,1 2,1 | 6,0 6,8 3,5 6,3 3,4 5,1 | 154,8 KB, 7 arquivos |

Metas: 100 ms (SC-012) e 200 KB. O servidor local não comprime; o gzip é calculado no
teste.

### T055 — Revisão visual: pré-verificação pelo agente

MCP `chrome-devtools`, build estático em `http://127.0.0.1:4178/`, contexto isolado.

- **1440 px, claro, exemplo**: confere com `referencia-visual.png` (cabeçalho, abertura,
  três cartões, painel "R$ 28,83 / 22,2% de margem", composição, preço de equilíbrio
  R$ 92,95, nota, rodapé). Diferenças vistas são as deliberadas: troca de modo, ajudas
  dos campos, botão de tema, "Copiar resultado", links do rodapé, sem "Calcular lucro".
- **1440 px, escuro, comparação**: cartões lado a lado, linha de classificação, destaque
  do vencedor; contraste e foco coerentes; sem rolagem horizontal.
- **320 px, escuro, prejuízo**: painel "Prejuízo estimado −R$ 123,17", barra com hachura e
  rótulo "Prejuízo"; cabeçalho quebra em duas linhas (marca; selo + tema); largura 320.
- **390 px, claro, "Que preço cobrar"**: largura 390; rodapé com os links quebrando em
  duas linhas.
- **390 px, escuro, Perguntas frequentes**: leitura confortável, um `<h1>`, `<h2>` por
  pergunta.
- Console sem mensagens; rede só com o documento, CSS, JS, fonte e `icon.svg` da própria
  origem. Estados de erro, vazio, equilíbrio e copiado ficaram cobertos pelos E2E com axe
  nos dois temas (us1–us8, tema), não por captura.

Achados para o responsável (nada alterado):

1. **Cenário 2 do exemplo** (já registrado na Phase 8): vazio, aparece como "Maior lucro"
   com R$ 81,90.
2. **Ícone do painel de prejuízo**: continua a seta de tendência subindo, a mesma do
   lucro. Um ícone de queda seria mais coerente; é decisão visual.
3. **"Que preço cobrar" com o exemplo**: a margem desejada vem vazia (RN-008: obrigatória
   e explícita), então o modo abre com "Informe o custo do produto e a margem desejada…"
   ao lado do selo "Exemplo". Coerente com a spec, mas pode parecer um exemplo incompleto.

### Verificação

```text
$ pnpm lint && pnpm typecheck && pnpm test      # apps/lucromarket/web, Node 24
ESLint: No issues found
$ tsc --noEmit
      Tests  193 passed (193)

$ pnpm build
csp-estatica: 7 páginas, 8 hashes

$ pnpm exec playwright test                     # todos os E2E do LucroMarket
  41 skipped
  322 passed (42.3s)

$ node scripts/check-boundaries.mjs
check-boundaries: 10 pacote(s) verificado(s), nenhuma violação.

$ pnpm format:check                             # raiz
[warn] specs/006-reciboja-mvp/validation.md    # de outro produto (Phase 10)
```

Os 41 pulados são os `test.skip` por tamanho de tela: as specs das US1 a US6 não rodam
no `celular-390` (já cobertas em 320 e 1440 px) e o teste de alvos de toque só roda no
celular.

### T056 — Aprovação da revisão visual (responsável)

**Aprovada pelo responsável em 2026-12-11**, sem alterações: identidade, marca (ícone,
`apple-icon`, imagem de compartilhamento) e telas, conforme a pré-verificação da T055,
revisadas no build estático servido em `http://127.0.0.1:4178/`. Os achados 1 a 3 ficam
como estão: a aprovação não pediu mudança neles.

## Phase 12 — Publicação (unidade `lucromarket`, T057–T066)

Seguiu a skill `nova-unidade-estatica`, com o PrintCost (spec 008) como modelo. Node 24.23.0.

### T057–T058 — Testes primeiro

Casos da unidade em `infra/ci/precisa-publicar.test.mjs` (lista, `ESTRUTURA` com as mesmas
dependências `workspace:` do `package.json` real, "só `apps/lucromarket/web` → só
`lucromarket`", "sem mudança → não publica" e a unidade em todos os objetos de decisão),
`empacotar.test.mjs` (cinco arquivos obrigatórios, um a um), `smoke.test.mjs` (páginas,
canônica, perguntas frequentes, legais, 404 do app e de outro app, `/uso/calculo` 204 e
`no-store`, `POST` 405, 301, `SMOKE_FALHAR`, `User-Agent`), `apps-e2e.test.mjs`,
`workflow.test.mjs` (job, grupo, `options`, `reverter`, pacote, artefato e o passo
"Desempenho do LucroMarket") e `infra/servidor/publicar.test.mjs` (pacote sem cada arquivo
→ 6; `receber`/`ativar`/`reverter`/`estado` sem pm2 nem saúde, sem tocar as outras; `estado`
inicial). Em `visitas.test.mjs`, a unidade entra em `UNIDADES` com `calculos: true`: rodam
para ela os testes de contagem (três colunas, `GET /uso/calculo 204` contado, robôs fora),
do Nginx (formato de log sem IP, referer, consulta nem user agent fora do `map`;
`location = /uso/calculo` sem `deny` nem `limit_req`; autocontido) e do logrotate; os das
outras unidades seguem iguais.

Vistos falhando antes da implementação:

```text
$ node --test "infra/**/*.test.mjs"
# tests 283
# pass 217
# fail 66
```

(Na primeira rodada, um `ativar site-api: sem 200 no prazo` também falhou, por tempo; não
se repetiu em nenhuma das rodadas seguintes.)

### T059–T062 — Implementação

- `infra/ci/precisa-publicar.mjs`, `empacotar.mjs`, `smoke.mjs`, `apps-e2e.mjs` e
  `infra/servidor/publicar.mjs`: `lucromarket` nas listas (conteúdo mínimo com os cinco
  arquivos; smoke com o texto "Descubra quanto realmente sobra de cada venda.", a canônica,
  as três páginas, a 404 com "LucroMarket" e o sinal).
- `infra/servidor/visitas.sh`: `lucromarket) nome="LucroMarket"` no `case` e a coluna dos
  cálculos, como no PrintCost.
- `infra/nginx/lucromarket.nativcode.com.br.conf` e `infra/servidor/logrotate-lucromarket`:
  cópias dos arquivos do PrintCost; o `diff` com os nomes normalizados mostra só
  comentários (spec, cabeçalho, sinal).
- `.github/workflows/principal.yml`: pacote e artefato `pacote-lucromarket`, passo
  "Desempenho do LucroMarket" (o E2E roda com `E2E_SEM_DESEMPENHO`, como o PrintCost; sem
  esse passo, a `desempenho.spec.ts` da T054 nunca rodaria na CI), job
  `publicar-lucromarket` (grupo `producao-lucromarket`), `options` do `workflow_dispatch` e
  `case` do `reverter`. Nenhuma action nova.

```text
$ node --test "infra/**/*.test.mjs"
# tests 283
# pass 283
# fail 0
$ node --test scripts/check-boundaries.test.mjs
# tests 14
# pass 14
$ shellcheck infra/servidor/levantamento.sh infra/servidor/visitas.sh   # sem avisos
$ actionlint .github/workflows/principal.yml                          # sem avisos
$ pnpm --filter @nativcode/lucromarket-web build
csp-estatica: 7 páginas, 8 hashes
$ node infra/ci/empacotar.mjs lucromarket apps/lucromarket/web/out "$TMPDIR/lucromarket.tar.gz"
empacotar: lucromarket lucromarket.tar.gz 424254 bytes sha256=e0ed404b…
```

Textos do smoke no `out/` (`grep -c`, 1 em cada): "Descubra quanto realmente sobra de cada
venda." e a canônica `https://lucromarket.nativcode.com.br/` em `index.html`; "Perguntas
frequentes", "Privacidade" e "Termos de uso" nas três páginas; "LucroMarket" em `404.html`.

### T063 — `infra/README.md`

Seção "LucroMarket" com os 12 passos (fazer, conferir, desfazer), a ordem obrigatória
(`publicar.mjs` novo antes do merge), o snapshot do VPS antes do Nginx (só com
autorização), a unidade na árvore de arquivos, em "Métrica de visitas" e em "Rollback" →
"Pelo GitHub (manual)". `prettier --check` sem avisos.

### T064 — Passo 2 (DNS), conferido pelo agente

O responsável criou o registro. Consulta pública (`dig +short`, sem gravar o endereço):

```text
$ dig +short lucromarket.nativcode.com.br A      # o mesmo IPv4 de printcost.nativcode.com.br
$ dig +short lucromarket.nativcode.com.br AAAA   # vazio
```

Resultado em 2026-12-11: o `A` é igual ao do PrintCost; `AAAA` vazio.

### T064 — Preparação do servidor (concluída em 2026-12-11)

Servidor: o mesmo VPS da Hostinger (KVM 2) das outras unidades. Passos 1 e 3–9 executados
pelo agente por SSH de administrador, com autorização do responsável nesta sessão, com os
arquivos de `infra/` da working tree da branch `009-lucromarket-mvp` (os mesmos desta
fase) em `/tmp/nativcode-infra`. Sem IP, chave, e-mail nem nomes do outro sistema.

- **Snapshot do VPS (apoio ao desfazer)**: criado pelo MCP `hostinger`
  (`vps_snapshots_create`, autorizado) às 16:12 UTC, antes de qualquer mudança. Não havia
  snapshot anterior (`vps_snapshots_get` → 404; nada foi sobrescrito). Expira em
  2026-12-12 16:12 UTC; restauração ~30 min.
- **Passo 1 (levantamento "antes")**: `# levantamento — 2026-12-11T16:13:19Z`, 9 seções
  (`~/levantamento-antes-lucromarket.txt`).
- **Passo 3 (pasta)**: `nativcode:nativcode 755 /srv/nativcode/lucromarket`.
- **Passo 4 (`publicar.mjs`)**: antes, `23ec9ae4…` (o da spec 008; cópia em
  `/root/publicar.mjs.antes-lucromarket` para o desfazer). Depois,
  `832af5e2a6517096de8e9f29aaf59d941239537d9381fdb0dd03f20a26c39bd4`, igual ao do
  computador. O `estado` ganhou `lucromarket: null` (0 guardadas); as outras seis
  unidades, idênticas ao `estado` anterior: `site=918e148`, `site-api=614386d`,
  `precifica=614386d`, `reciboja=614386d`, `orcapro=614386d`, `printcost=07cd9a8`
  (5 guardadas cada).
- **Passo 5 (certificado)**: `server` temporário da porta 80 com `nginx -t` ok;
  `certbot certonly --webroot` emitiu `lucromarket.nativcode.com.br` (válido até
  2027-03-11, 89 dias). `certbot certificates`: 7 → 8. O aviso "deploy-hook ran with
  error output" é só a linha do `nginx -t` no stderr ("test is successful"). `certbot
renew --dry-run --cert-name lucromarket.nativcode.com.br`: "Congratulations, all
  simulated renewals succeeded" (16:14 UTC).
- **Passo 6 (pasta de registros)**: `root:adm 755 /var/log/nginx/lucromarket`.
- **Passo 7 (Nginx)**: `open_file_cache` inativo; `nginx -t` ok e reload. O hash do
  `nginx -T` mudou (`7976117b…` → `502d7362…`); na lista de arquivos, só saiu o
  `conf.d/nativcode-acme-lucromarket.conf` e entrou o
  `sites-enabled/lucromarket.nativcode.com.br.conf` (o resto só mudou de ordem). De fora:

  ```text
  http://lucromarket.nativcode.com.br/x?y=1  → 301, Location https://lucromarket.nativcode.com.br/x?y=1
  https://lucromarket.nativcode.com.br/      → 404 (antes da primeira publicação), com HSTS e X-Frame-Options DENY
  GET /uso/calculo                           → 204, Cache-Control no-store, X-Frame-Options DENY
  POST /uso/calculo                          → 405
  nativcode.com.br, precifica, reciboja, orcapro, printcost → 200 (como antes)
  os dois domínios do outro sistema          → 307 e 200 (como na spec 008)
  ```

  Registro (`/var/log/nginx/lucromarket/visitas.log`), 17 linhas, resumo por
  "método caminho status robô": `13 GET /404.html 404 0`, `1 HEAD /404.html 404 1`,
  `1 GET /uso/calculo 204 1`, `1 HEAD /uso/calculo 204 1`, `1 POST /uso/calculo 405 1`.
  Nenhum IP (`grep -cE` de IPv4 → 0). As requisições do `curl` ficaram como robô (1); as
  13 `GET /404.html` com robô 0 são de clientes externos que se apresentam como navegador
  (robôs disfarçados entram na conta, como já documentado), e o `$uri` mostra `/404.html`
  por causa do `error_page`. Nenhuma conta como visita (`GET /` com 200).

- **Passo 8 (logrotate)**: `/etc/logrotate.d/nativcode-lucromarket`; `logrotate -d` do
  arquivo sem `error:`; `logrotate -d /etc/logrotate.conf` sem `error:` nem
  `duplicate`.
- **Passo 9 (`visitas.sh`)**: em `/tmp/visitas.sh`. Saída sem a linha do horário igual à
  do `visitas.sh` da `main` para `reciboja`, `orcapro` e `printcost` (7 dias);
  `lucromarket 7` mostra o cabeçalho e `# data visitas calculos`, sem linhas (ainda não
  houve visita); `precifica` → uso e código 2.

Falta, com o responsável: T065 (PR, merge e primeira publicação) e T066 (rollback de
verificação e levantamento "depois", a comparar com `~/levantamento-antes-lucromarket.txt`).

### T065 — PR, merge e primeira publicação (2026-12-11)

Feitos pelo agente com autorização do responsável nesta sessão ("aguarde o CI e faça o
merge").

- PR #37 (`009-lucromarket-mvp` → `main`): `checagens`, `escolher-e2e`, `e2e` dos seis
  apps (inclusive `e2e (lucromarket)`) e `verificar` com sucesso. Merge por squash:
  `537f155`.
- Run 48824768749 (push na `main`): `verificar` com sucesso; no `e2e (lucromarket)`, o
  passo novo "Desempenho do LucroMarket" rodou com sucesso. `publicar-lucromarket`:
  "Precisa publicar?", "Receber e ativar" e "Smoke test" com sucesso (primeira versão,
  `537f155`). `publicar-site`, `site-api` e `printcost` também com sucesso.
- **Achado**: `publicar-precifica`, `publicar-reciboja` e `publicar-orcapro` falharam no
  primeiro passo ("Versão no ar") com `ssh: connect to host *** port 22: Connection
timed out`, mesmo com as 3 tentativas do `ssh`: a conexão não chegou ao VPS (sem fail2ban,
  nenhum `MaxStartups`/descarte no log do `sshd`), e nada foi enviado. As três ficaram na
  versão anterior (`614386d`) até a reexecução. "Re-run failed jobs": `orcapro` passou,
  `precifica` e `reciboja` deram o mesmo timeout; reexecutados um de cada vez, os dois
  passaram. É a perda intermitente na rede até o VPS já vista na spec 008, que aparece
  quando sete jobs abrem conexões ao mesmo tempo.
- `estado` depois: as sete unidades em `537f155`; `lucromarket` com 1 versão guardada.
- De fora, `node infra/ci/smoke.mjs lucromarket`: todas as linhas `ok` (página inicial,
  perguntas frequentes, privacidade, termos, 404 do app, `/uso/calculo` 204 sem corpo com
  `no-store` e `POST` 405, 301, certificado até 2027-03-11), "smoke lucromarket: ok".
- Registro: `… GET /uso/calculo 204 1` (o smoke é robô), sem IP (`grep -cE` de IPv4 → 0)
  e sem consulta (`grep -c '?'` → 0).

### T066 — Rollback de verificação e levantamento "depois" (2026-12-11)

Feito pelo agente com autorização do responsável nesta sessão ("depois faça o teste de
rollback").

- **Segunda versão**: o PR #38 (só documentação, `33657ec`) não republicou nada (as
  unidades responderam "sem mudança"); `workflow_dispatch` `acao=publicar`,
  `unidade=lucromarket` (run 48830571133) publicou `33657ec`, com smoke `success`.
  `estado lucromarket`: no ar `33657ec`, anterior `537f155`, 2 guardadas.
- **Reverter** (run 48832758066, `acao=reverter`, `unidade=lucromarket`, sem versão):
  "Antes" `33657ec…`, "Depois" `537f1558…`; "smoke lucromarket: ok". `estado` das outras seis
  unidades idêntico ao de antes (todas em `537f155`).
- **Publicar de novo** (run 48833223592, `acao=publicar`, `unidade=lucromarket`):
  `33657ec` de volta no ar, anterior `537f155`, smoke `success`; as outras seis, idênticas.
- **Visitas e registro**: `sudo bash visitas.sh lucromarket 7` mostra o cabeçalho e
  `# data visitas calculos`, sem linhas (só robôs até agora). Nos registros
  (`visitas.log*`): IPv4 → 0, `?` → 0 (sem IP, sem valores nem consulta).
- **Levantamento "depois"** comparado com `~/levantamento-antes-lucromarket.txt`: mudaram só
  a data; o hash do `nginx -T` e o `server_name` `lucromarket.nativcode.com.br`; o
  certificado novo; memória; e `nativcode-site-api` com `reinícios=1`, que é o reinício da
  publicação do `site-api` no merge do PR #37 (o merge mudou `infra/` e republicou todas as
  unidades). Nenhuma outra diferença.

**Achado (CI, timeouts de SSH)**: além das falhas do merge do PR #37 (T065), o push do PR
#38 teve `publicar-lucromarket`, `publicar-site-api` e `publicar-reciboja` com o mesmo
`Connection timed out` no passo "Versão no ar" (sem efeito: não havia o que publicar), e
houve um timeout em cada um destes, que passaram ao reexecutar: o primeiro `publicar
lucromarket` e a primeira tentativa do `reverter`. Até um job sozinho falhou, então não é
só o paralelismo. No servidor, na janela das falhas: nenhum `[UFW BLOCK]` na porta 22 (o
ufw libera a 22 sem `limit`), sem fail2ban, e o `sshd` não viu a conexão. A perda está na
rede antes do VPS. O snapshot do VPS desta fase não está relacionado (foi às 16:12 UTC; a
primeira falha, às 16:34). Fica para o responsável decidir (com ADR, se mudar a
publicação): por exemplo, mais tentativas ou espera maior no `ssh` da CI, ou conferir com
a Hostinger uma proteção de rede contra os IPs dos runners.

## Phase 13 — Site institucional (T067–T068)

### T067 — Card do LucroMarket no registro de produtos (2026-12-11)

Pré-condição cumprida: T065 (primeira publicação) e T066 (rollback de verificação)
registrados acima (FR-058).

Testes primeiro: com os testes do site atualizados para cinco produtos e o registro ainda
com quatro, `vitest run` deu `Tests  6 failed | 51 passed (57)` (ordem dos cinco, dados de
FR-058, `makesOffer`, títulos dos cards, card do LucroMarket e os cinco slides do
carrossel).

- `apps/site/web/src/content/produtos.ts`: entrada `lucromarket` depois do PrintCost, com
  os dados de research §23: "LucroMarket", categoria "Marketplace", descrição e benefício
  propostos (aprovação do responsável em T068), `BusinessApplication`,
  `https://lucromarket.nativcode.com.br` (a mesma URL do smoke), cor `#2f7a57`, `situacao`
  `disponivel`. `IconeProduto` ganhou `"grafico-alta"`.
- `src/components/icons.tsx` e `product-card.tsx`: `GraficoAltaIcon` em SVG inline com
  `aria-hidden`, no padrão dos outros ícones (a linha em alta com a seta, o mesmo desenho
  do `icon.svg` do app). Branco sobre `#2f7a57` dá 5,20:1, acima do mínimo de 3:1 para
  ícones (Modern Web Guidance, `icons`, consultado em 2026-12-11).
- Testes para cinco produtos: `derive.test.ts` (ordem, dados de FR-058, `makesOffer`),
  `render.test.tsx` (card completo do LucroMarket, slides "1 de 5" a "5 de 5"),
  `e2e/us2-produtos.spec.ts` (card e o novo teste "o card e o rodapé levam ao
  LucroMarket"), `e2e/carrossel.spec.ts` (computador: duas páginas, o próximo leva a
  "Produtos 3 a 5 de 5"; celular: cinco marcadores, "Produto 5 de 5" e, voltando, "Produto
  4 de 5"), `e2e/seo.spec.ts` (JSON-LD com cinco ofertas) e o comentário de
  `e2e/us3-acessar.spec.ts` ("sem cadastro").

Verificação (Node 24.23.0):

```text
$ pnpm --filter @nativcode/site-web lint        → ok
$ pnpm --filter @nativcode/site-web typecheck   → ok
$ pnpm --filter @nativcode/site-web exec vitest run
 Test Files  5 passed (5)
      Tests  57 passed (57)

$ pnpm exec turbo run test:e2e --filter=@nativcode/site-web
@nativcode/site-web:build: csp-estatica: 8 páginas, 9 hashes
  15 skipped
  213 passed (29.1s)
```

Os 15 ignorados são os testes de um só projeto (ex.: carrossel no computador ou no
celular), como antes.

Fica para T068 (responsável): aprovar a descrição, o benefício e o ícone do card, fazer o
merge e conferir a publicação do `site` (smoke ok, demais unidades "sem mudança") e o link
em produção (SC-015).

### T068 — Pré-verificação pelo agente e aprovação do card (2026-12-11)

Alvo: o `out/` do build de T067 servido por `e2e/serve-static.mjs 4174` (local, sem
gzip), aberto no Chrome pelo MCP `chrome-devtools`.

- **Computador (1440 px, tema escuro)**: o botão "Próximos produtos" leva a OrçaPro,
  PrintCost e LucroMarket; status "Produtos 3 a 5 de 5". Card com ícone de gráfico em alta
  sobre o verde, "Marketplace", "Gratuito", descrição, benefício e "Acessar LucroMarket".
- **Celular (390 px, temas claro e escuro)**: um card por vez, cinco marcadores; o quinto
  leva ao LucroMarket ("Produto 5 de 5"); sem rolagem horizontal.
- **Link**: `https://lucromarket.nativcode.com.br/`, `aria-label` "Acessar LucroMarket,
  site externo", sem `target`. Console sem mensagens.

**Aprovação**: o responsável viu o card e aprovou a descrição, o benefício e o ícone
("Ficou bom. Pode seguir dessa maneira."). Falta conferir a publicação do `site` depois
do merge e o link em produção (SC-015).

### T068 — Merge e publicação do `site` (2026-12-11)

- **PR #40** (`feat(site): LucroMarket no portfólio`): `checagens`, `e2e (site)` e
  `verificar` verdes; squash merge como `575fdc7`.
- **Push na `main`** (run 48849944251): `publicar-site` → "sim: site:
  apps/site/web/e2e/carrossel.spec.ts mudou (pasta da unidade) desde 537f155…", "smoke
  site: ok". Demais unidades: "não: … sem mudança" (precifica, site-api, orcapro e
  printcost desde `537f155`; lucromarket desde `33657ec`). O `publicar-reciboja` caiu no
  `Connection timed out` do passo "Versão no ar" (achado de T066); reexecutado, deu "não:
  reciboja: sem mudança desde 537f155…".
- **Produção** (`https://nativcode.com.br/`, 200): `article#lucromarket`,
  `data-icone="grafico-alta"`, `aria-label="Acessar LucroMarket, site externo"`, dois
  links para `https://lucromarket.nativcode.com.br` (card e rodapé) e cinco slides no
  carrossel. O destino `https://lucromarket.nativcode.com.br/` responde 200 (SC-015).

## Final Phase — Polish & Cross-Cutting Concerns (T069–T074)

Branch `feat/009-final`, a partir da `main` em `b875414`. Node v24.23.0, pnpm 11.25.0.

### T069 — Documentação

- `README.md` da raiz: o LucroMarket na tabela de aplicações, nos comandos de E2E e na
  estrutura (`apps/lucromarket/web`, ADR 0013); `lucromarket` na seção "Publicação" (sete
  unidades no mesmo VPS) e em `visitas.sh <…|lucromarket>`, com a coluna dos cálculos.
- `CLAUDE.md`: estrutura, a unidade na lista de publicação e no `visitas.sh`, o pacote na
  lista das tarefas do Turborepo e um bloco de comandos do LucroMarket (porta 4178,
  projetos, `--form-action none`, `E2E_SEM_DESEMPENHO` no CI, um teste isolado).
- `apps/lucromarket/web/README.md`: "Um único teste", "Limitações" e "Publicação"; sai o
  aviso "completado na fase final".

### T070 — ADR 0013

Seção "Evidências da implementação" no fim de `docs/adr/0013-lucromarket-architecture.md`,
com uma linha por decisão (as decisões não mudam) e as pendências de T072 e T074.

### T071 — Verificação completa (2026-12-11)

Sem cache do Turborepo (`--force`), para que os números sejam desta execução:

```text
$ node scripts/check-boundaries.mjs
check-boundaries: 10 pacote(s) verificado(s), nenhuma violação.
$ node --test scripts/check-boundaries.test.mjs      → tests 14, pass 14, fail 0
$ node --test "infra/**/*.test.mjs"                  → tests 283, pass 283, fail 0

$ pnpm exec turbo run lint typecheck test build --force
test: precifica-web 177 · reciboja-web 251 · orcapro-web 359 · printcost-web 177
      lucromarket-web 193 (9 arquivos) · site-web 57 · site-api 83
      shared-csp-estatica 18   (todos passed)
build csp-estatica: precifica 3 páginas/4 hashes · reciboja 6/7 · orcapro 6/7
      printcost 7/8 · lucromarket 7/8 · site 8/9
Tasks:    30 successful, 30 total
Cached:    0 cached, 30 total
```

A mesma sequência pelos scripts da raiz (`pnpm lint && pnpm typecheck && pnpm test &&
pnpm build`) também terminou com código 0.

```text
$ pnpm format:check
[warn] specs/006-reciboja-mvp/validation.md

$ pnpm audit --prod --audit-level high
No known vulnerabilities found

$ pnpm exec turbo run build --filter=@nativcode/lucromarket-web... --force
• Packages in scope: @nativcode/eslint-config, @nativcode/lucromarket-web,
  @nativcode/shared-csp-estatica, @nativcode/typescript-config
• Running build in 4 packages
@nativcode/lucromarket-web:build: csp-estatica: 7 páginas, 8 hashes
Tasks: 1 successful, 1 total
```

O aviso do Prettier é o arquivo da spec 006, desalinhado também na `main` (já registrado
nas specs 008 e 009); nenhum arquivo desta fase aparece. O `--filter` envolve só o
LucroMarket e as três dependências `workspace:`.

E2E de todos os apps, um por vez (`pnpm exec turbo run test:e2e --concurrency=1`, para os
testes de desempenho não disputarem CPU):

| App         | Resultado                        |
| ----------- | -------------------------------- |
| Precifica   | 130 passed (16,2 s)              |
| ReciboJá    | 184 passed, 6 skipped (34,2 s)   |
| OrçaPro     | 386 passed, 10 skipped (1,6 min) |
| PrintCost   | 397 passed, 5 skipped (1,3 min)  |
| LucroMarket | 322 passed, 41 skipped (1,0 min) |
| Site        | 213 passed, 15 skipped (28,3 s)  |

`Tasks: 12 successful, 12 total` (os 6 builds vieram do cache da execução anterior; os
6 `test:e2e` rodaram). Os skipped são os `test.skip` por projeto já registrados; nos outros
apps, os números são os da spec 008 (site: 213 desde T067). SC-009: os demais produtos e o
site continuam passando.

JS inicial (mesmo método de T054, gzip nível 9 dos `<script src>` de `out/index.html`,
sem o `noModule`, que navegadores atuais não baixam): **7 scripts, 521,5 KB brutos,
154,8 KB gzip**, igual a T054 (meta 200 KB).

**Velocidade nos quatro perfis** (pré-verificação pelo agente, MCP `chrome-devtools`,
contexto isolado, recarga sem cache). Alvo: cópia do `out/` desta verificação servida por
`e2e/serve-static.mjs` na porta 4198, depois dos E2E (CPU livre). **O servidor local não
comprime**: o HTML vai com 53,9 KB (9,6 KB com gzip), o CSS com 26,6 KB (6,4 KB) e o JS
com 523,6 KB transferidos (154,8 KB com gzip). Os tempos com rede lenta saem pessimistas.

"Atualização" é o tempo entre mudar o campo "Outros custos" (valor e evento `input`) e a
mudança do texto do cartão principal (MutationObserver), em 6 amostras: 50, 5, 57, 5, 59, 5. É o tempo da interação principal; o INP com toques reais não foi medido (o evento
sintético não gera entrada de Event Timing).

| Perfil                | Viewport | Rede       | CPU | LCP      | CLS  | Atualização (ms)         | JS                   |
| --------------------- | -------- | ---------- | --- | -------- | ---- | ------------------------ | -------------------- |
| Computador atual      | 1440 px  | sem limite | 1×  | 131 ms   | 0,00 | 4,4 2,4 3,4 3,3 3,9 3,1  | 7 arquivos, 523,6 KB |
| Computador antigo     | 1440 px  | Fast 4G    | 4×  | 545 ms   | 0,00 | 13,2 5,1 3,8 3,9 4,2 3,5 | 7 arquivos, 523,6 KB |
| Celular intermediário | 390 px   | Slow 4G    | 4×  | 1.549 ms | 0,00 | 11,8 4,3 4,0 3,3 4,0 3,6 | 7 arquivos, 523,6 KB |
| Celular antigo        | 320 px   | 3G (Slow)  | 6×  | 5.260 ms | 0,00 | 14,8 6,5 5,5 6,1 5,4 5,4 | 7 arquivos, 523,6 KB |

Metas (NFR-016): LCP ≤ 2,5 s, CLS ≤ 0,1, INP ≤ 200 ms, atualização ≤ 100 ms com CPU 4×.
Largura do documento igual à da tela nos dois perfis de celular (390 e 320). A primeira
amostra é sempre a maior (primeira renderização depois da hidratação e o sinal de cálculo).
Uma primeira medição do computador atual, feita com os E2E rodando ao mesmo tempo, deu
LCP de 664 ms e primeira amostra de 43,5 ms; foi descartada pela disputa de CPU.

**Achado (celular antigo, LCP 5,26 s > 2,5 s)**: o HTML só termina de chegar em 3,1 s (TTFB
de 2 s da emulação de 3G lento) e o CSS, que bloqueia a renderização, em 5,1 s; o FCP é
5,26 s, o mesmo momento do LCP. Os três outros perfis atendem às metas. Em produção o
Nginx comprime o HTML (`Content-Encoding: gzip` em `/`), mas **ainda não comprime JS nem
CSS** (conferido em 2026-12-11 em três arquivos `_next/static/chunks/*.js` do LucroMarket,
sem `Content-Encoding`): é o achado da T070 da spec 008, que continua aberto para todas as
unidades (`gzip_types` em `infra/nginx/`, aplicado pelo responsável). Nada foi alterado
nesta fase; fica para o responsável decidir junto com aquele achado.

### T073 — Cobertura da spec (2026-12-11)

Revisão de cada FR, NFR, RN, UX e SC contra os testes (citados pelo arquivo) e as
evidências deste arquivo. Os testes do app ficam em `apps/lucromarket/web/`
(`src/domain/*.test.ts`, `src/components/formulario/mensagens.test.ts` e `e2e/*.spec.ts`);
os de publicação, em `infra/`. Os números da última execução estão em T071.

**Requisitos funcionais**

| ID     | Cobertura                                                                                                                        |
| ------ | -------------------------------------------------------------------------------------------------------------------------------- |
| FR-001 | `us1-lucro` ("nenhuma rota de conta, cadastro ou login"), `inicial.spec` (calculadora na primeira tela)                          |
| FR-002 | `inicial.spec` (`lang="pt-BR"`); textos aprovados em T047 e telas em T056                                                        |
| FR-003 | `formatar.test` (reais, `reaisDespesa`, porcentagem e taxa), `resumo.test`                                                       |
| FR-004 | `us8-dispositivos` (cenários 1, 2 e 4, alvos de toque), projetos `celular`, `celular-390` e `computador`                         |
| FR-005 | `check-boundaries` (nenhum import de outro produto); `--filter` em T071 só com o app e três dependências `workspace:`            |
| FR-006 | `tema.spec` (sete testes: primeira visita, lembrar, páginas de texto, armazenamento bloqueado, outra aba, primeira pintura, axe) |
| FR-007 | `us1-lucro` (Cenário A "sem botão de calcular"), `desempenho.spec`                                                               |
| FR-008 | `inicial.spec` (nota muda ao editar), `us5-copiar` (linha final do texto copiado), `paginas.spec` (Termos)                       |
| FR-009 | `us1-lucro` (marketplace só como rótulo), `us6-limpar` (volta a "Não informado")                                                 |
| FR-010 | `us1-lucro` (lista das opções, FR-011)                                                                                           |
| FR-011 | `us1-lucro` ("o marketplace é só um rótulo: nenhuma opção muda campos nem resultado")                                            |
| FR-012 | `us1-lucro` (obrigatório vazio), `entrada.test` ("zero só é erro no preço de venda"), `calcular.test`                            |
| FR-013 | `us1-lucro`, `us2-preco`, `calcular.test` (H, I)                                                                                 |
| FR-014 | `calcular.test` (REF, A–J), `entrada.test` (taxa com 2 casas, limite 99,99)                                                      |
| FR-015 | `calcular.test`, `us3-composicao` (grupo Taxas da plataforma)                                                                    |
| FR-016 | `calcular.test`, `us3-composicao` (grupo Impostos)                                                                               |
| FR-017 | `calcular.test` (REF com publicidade em R$), `us5-copiar` ("Publicidade: R$ 5,00")                                               |
| FR-018 | `calcular.test`, `us3-composicao` (itens de Custos operacionais)                                                                 |
| FR-019 | Idem FR-018                                                                                                                      |
| FR-020 | Idem FR-018                                                                                                                      |
| FR-021 | `us1-lucro` ("opcionais vazios valem zero"), `comparar.test` ("cenário todo vazio é válido")                                     |
| FR-022 | `us1-lucro`, `us2-preco` (troca de modo por rádios)                                                                              |
| FR-023 | `us2-preco` (cenários 1–7)                                                                                                       |
| FR-024 | `calcular.test` (REF, A, B, F, G, H), `us1-lucro`                                                                                |
| FR-025 | Idem FR-024 (margem com uma casa)                                                                                                |
| FR-026 | `calcular.test` (garantia 3: equilíbrio igual à força bruta em 10.000 entradas), `us1-lucro` (A, F, G), `us2-preco` (cenário 1)  |
| FR-027 | `us2-preco` (cenário 6: duas casas inválidas), `entrada.test` (margem até 99,9)                                                  |
| FR-028 | `us2-preco` (cenário 6: "margem vazia orienta e não vale 0%"), `exemplo.test`                                                    |
| FR-029 | `us2-preco` (cenários 4, 7 e limite: D, I, J), `calcular.test` (D, J)                                                            |
| FR-030 | `us2-preco` ("compartilhamento entre modos: valores comuns preservados nas duas direções")                                       |
| FR-031 | `us1-lucro` (A, B), `resumo.test`                                                                                                |
| FR-032 | `formatar.test` (porcentagem em décimos), `us1-lucro` (A, B)                                                                     |
| FR-033 | `us1-lucro` (Cenário A), `us3-composicao` (cenário 1)                                                                            |
| FR-034 | `us1-lucro` (A, F, G), `calcular.test` (G, G2)                                                                                   |
| FR-035 | `us3-composicao` (cenários 1 e 2, grupos expansíveis por mouse e teclado)                                                        |
| FR-036 | `us3-composicao` (cenários 3–5: barra com lucro, com prejuízo, e lista em texto)                                                 |
| FR-037 | `us1-lucro` (B "prejuízo dito em texto e com sinal", F), `us3-composicao` (cenário 5)                                            |
| FR-038 | `us5-copiar` (cenários 1–7), `resumo.test` (16 testes)                                                                           |
| FR-039 | `us6-limpar` (cenários 1–3), `us4-comparar` (limpar volta a 2 cenários vazios), `exemplo.test` (estado limpo)                    |
| FR-040 | `us4-comparar` (cenário 6: acrescentar e remover o 3º, nunca menos de 2)                                                         |
| FR-041 | `us4-comparar` (cenário 1: preço e custo comuns num cartão)                                                                      |
| FR-042 | `us4-comparar` (cenários 1 e 2), `comparar.test`                                                                                 |
| FR-043 | `us4-comparar` (cenário 2, Cenário E), `comparar.test` (E)                                                                       |
| FR-044 | `us4-comparar` (cenários 2–5), `comparar.test` (E, E3, "lucro zero contra prejuízo", inválido sem classificação)                 |
| FR-045 | `us4-comparar` (cenário 3, E2), `comparar.test` (E2, "empate dos três", empate no menor prejuízo)                                |
| FR-046 | `us4-comparar` ("sem rolagem horizontal com 3 cenários … e axe"), `us8-dispositivos` (cenário 1)                                 |
| FR-047 | `paginas.spec` ("ajudas dos campos": visível, `aria-describedby`, margem, teclado)                                               |
| FR-048 | `inicial.spec` e `us5-copiar` ("taxas informadas por você"), nota do resultado (`resultado/nota.tsx`), Termos em `paginas.spec`  |
| FR-049 | `inicial.spec` (nota do exemplo e nota após editar), `us5-copiar` (linha final)                                                  |
| FR-050 | `paginas.spec` ("o rodapé leva da calculadora a cada página de texto")                                                           |
| FR-051 | `paginas.spec` ("Perguntas frequentes", US7 cenário 2; sitemap com as quatro páginas)                                            |
| FR-052 | `paginas.spec` ("Privacidade cobre o que fica no dispositivo, o tema e as métricas")                                             |
| FR-053 | `paginas.spec` ("Termos cobre gratuidade, estimativas, taxas e decisão")                                                         |
| FR-054 | `inicial.spec` (exemplo no HTML exportado, selo "Exemplo"), `exemplo.test`, `calcular.test` (REF)                                |
| FR-055 | `infra/ci/*.test.mjs` e `infra/servidor/publicar.test.mjs` (T057–T058); produção em T065 e T066                                  |
| FR-056 | `infra/servidor/visitas.test.mjs` (unidade `lucromarket`); `visitas.sh lucromarket 7` em T066                                    |
| FR-057 | `privacidade.spec` (sinal uma vez, nunca no exemplo; recarregar; comparação; falha do sinal), `sinal.test`; 204 em produção T065 |
| FR-058 | `derive.test`, `render.test` e E2E do site (T067); produção em T068                                                              |

**Requisitos não funcionais**

| ID      | Cobertura                                                                                                                         |
| ------- | --------------------------------------------------------------------------------------------------------------------------------- |
| NFR-001 | Definition of Done da Constitution: **pendente** (T074, responsável)                                                              |
| NFR-002 | `us1-lucro` (Cenário A só com os campos básicos; opcionais vazios valem zero)                                                     |
| NFR-003 | axe em todos os E2E (WCAG 2.2 AA), nos dois temas (`tema.spec`); revisão com leitor de tela **pendente** (T072)                   |
| NFR-004 | `us8-dispositivos` (cenário 4: só teclado, ordem visual, foco visível), anúncios em `painel.tsx` e `comparacao.tsx` (research §8) |
| NFR-005 | Domínio em inteiros (`inteiros.test`, `calcular.test` garantia 6: nenhum NaN, Infinity ou inteiro inseguro)                       |
| NFR-006 | Nenhum campo de dado pessoal; `privacidade.spec` (nada enviado além do sinal), `us1-lucro` (sem rotas de conta)                   |
| NFR-007 | `privacidade.spec` (fluxo completo: só o sinal e arquivos do build; armazenamento vazio sem trocar o tema)                        |
| NFR-008 | Exportação estática (`output: "export"`); nenhum backend nem banco (ADR 0013)                                                     |
| NFR-009 | `csp.spec` (nenhuma violação; `<script>` digitado não vira HTML), cabeçalhos no smoke (T065), `pnpm audit` em T071                |
| NFR-010 | E2E dos outros apps sem mudança de resultado (T071); só `lucromarket` publicada quando só ela muda (T065, T066)                   |
| NFR-011 | `paginas.spec` ("metadados e SEO": título, descrição, canônica, Open Graph, JSON-LD, 404, robots, sitemap, ícones)                |
| NFR-012 | Projetos `celular` (320 px), `celular-390` e `computador` (1440 px) em todos os E2E                                               |
| NFR-013 | `us8-dispositivos` (cenário 1) e `us4-comparar` (3 cenários a 320 px)                                                             |
| NFR-014 | `privacidade.spec` (nenhum terceiro); o único `fetch` do código é o sinal (`src/lib/sinal.ts`)                                    |
| NFR-015 | Textos aprovados em T047; `paginas.spec` (Termos: estimativas e taxas); nota "Valores estimados" em todos os modos                |
| NFR-016 | `desempenho.spec` (atualização ≤ 100 ms com CPU 4×); LCP, CLS e INP nos quatro perfis em T071                                     |

**Regras de negócio**: RN-001 a RN-005 (`calcular.test`, cenários REF, A, B, F, H e
garantia 2, "a composição fecha ao centavo"), RN-006 e RN-007 (`calcular.test`, garantia 3:
equilíbrio e preço sugerido iguais à força bruta em 10.000 entradas cada; G, G2, C, C0, D,
I, J), RN-008 (`entrada.test` margem, `us2-preco` cenário 6), RN-009 (`inteiros.test`:
divisões com arredondamento em inteiros; `calcular.test` garantias 3 e 6), RN-010
(`entrada.test`: os 16 cenários de entrada, cada código de erro na ordem, limites em ±1 na
última casa, "o texto digitado nunca é reescrito"; `mensagens.test`), RN-011
(`us1-lucro` FR-011; nenhuma taxa pré-preenchida fora do exemplo), RN-012 (`comparar.test`,
regra 7 e empates), RN-013 (`us1-lucro` A, B e F; `resumo.test`) e RN-014
(`us3-composicao` cenários 1 e 2).

**Experiência**: UX-001 (tokens e contraste AA em T023; revisão visual aprovada em T056;
axe nos dois temas), UX-002 (`us1-lucro` B e F, `us3-composicao` cenário 5: rótulo, sinal
e texto, não só cor), UX-003 (`us8-dispositivos`: alvos de 44 px no celular; o teclado
decimal vem de `inputmode="decimal"`, padrão de `ui/input.tsx`, sem teste automático; o
teclado real do aparelho fica para T072) e UX-004 (`paginas.spec`: ajudas curtas junto aos
campos; o conteúdo longo nas Perguntas frequentes).

**Critérios de sucesso**

| ID     | Situação                                                                                                     |
| ------ | ------------------------------------------------------------------------------------------------------------ |
| SC-001 | `inicial.spec` (calculadora na primeira tela), `us1-lucro` (sem rotas de conta), `privacidade.spec`          |
| SC-002 | **Pendente**: teste de usabilidade com pessoas (T072)                                                        |
| SC-003 | `calcular.test` (REF, A, B, F, G, G2, H, C, C0, D, I, J) + `comparar.test` (E, E2, E3) e `entrada.test` (16) |
| SC-004 | `us2-preco` (cenários 1 e 2, Cenário C: R$ 101,78), `calcular.test` (C)                                      |
| SC-005 | `us4-comparar` (cenários 2, 3, 5 e 6), `comparar.test` (E, E2, E3)                                           |
| SC-006 | `us1-lucro` (A, B, F), `resumo.test` e `us5-copiar` (estado no texto copiado)                                |
| SC-007 | `us8-dispositivos` (cenários 1 e 4, nos três modos), `us4-comparar` (3 cenários sem rolagem)                 |
| SC-008 | Parte automática: axe em todos os E2E, nos dois temas. Parte manual (leitor de tela): **pendente** (T072)    |
| SC-009 | T071 (todos os testes e E2E); T065 e T068 (só a unidade que mudou foi publicada)                             |
| SC-010 | `privacidade.spec` (só o sinal, uma vez; armazenamento sem valores), `csp.spec` (`connect-src 'self'`), T065 |
| SC-011 | `calcular.test` (garantia 6), `us1-lucro` (inválido sem valor), `us4-comparar` (cenário 4), `us5-copiar` (7) |
| SC-012 | `desempenho.spec` (lucro e pior caso da busca com CPU 4×); T071                                              |
| SC-013 | T065 e T066 (publicação, smoke, reverter e publicar de novo sem tocar as outras seis unidades)               |
| SC-014 | T066 (`visitas.sh lucromarket 7` com a coluna `calculos`; registros com 0 IPv4 e 0 `?`)                      |
| SC-015 | T068 (card no ar em `nativcode.com.br` depois de T066, link conferido)                                       |
| SC-016 | Conferido abaixo                                                                                             |

**"Fora do escopo" (SC-016)**, conferido item a item no código (`apps/lucromarket/web/src`,
sem os testes), nas dependências e nas páginas:

- Dependências do app: `next`, `react`, `react-dom`, `class-variance-authority`, `clsx`,
  `tailwind-merge`. Nenhuma de autenticação, banco, PDF, planilha, pagamento, analytics,
  IA ou i18n.
- Cadastro, autenticação e contas: nenhuma rota nem formulário; "cadastro" só em "Grátis ·
  sem cadastro" (cabeçalho), nos metadados e nas Perguntas frequentes.
- Sincronização em nuvem, histórico e catálogo de produtos: o único `fetch` é o sinal
  `/uso/calculo` (`src/lib/sinal.ts`); o `localStorage` guarda só o tema (`lucromarket-tema`,
  valor `dark`); nenhum `sessionStorage`, `indexedDB` nem cookie.
- Estoque, ERP, relatórios avançados, documentos fiscais e regime tributário automático:
  nenhum campo nem texto; "regime" aparece só na ajuda do campo Impostos ("conforme seu
  regime"), que a pessoa preenche.
- Integração com APIs de marketplace e taxas oficiais: nenhuma chamada externa; nomes de
  marketplace são só rótulos (`us1-lucro`, FR-011); os campos começam vazios fora do
  exemplo.
- Exportação em PDF ou planilha: nenhuma biblioteca, botão nem `download`; só "Copiar
  resultado" (texto).
- Pagamentos, assinaturas e anúncios; inteligência artificial; aplicativo nativo; outras
  moedas: nada; a única moeda é BRL (`formatar.ts` e o JSON-LD). "Anúncio" no código é o
  anúncio ao leitor de tela, e nos textos, o anúncio da pessoa no marketplace.
- Integração com o Precifica ou outros produtos: nenhum import (`check-boundaries`); o
  link para `nativcode.com.br` no rodapé é só um link.
- Nome livre para cenários: os cenários se chamam "Cenário 1" a "Cenário 3", com o
  marketplace escolhido na lista (`us4-comparar` cenário 7).
- Vendas com várias unidades ou vários produtos: nenhum campo de quantidade; os valores são
  por unidade (ajuda da Publicidade: "por unidade vendida").
- Publicidade em percentual: o campo é em reais (FR-017, `us5-copiar`).

Nenhuma funcionalidade a mais encontrada. **Pendências da spec** que não dependem de
código: SC-002, a parte manual de SC-008 e NFR-003, o teclado decimal em aparelho real
(UX-003) e Safari, Firefox, Android e iOS (T072); a Definition of Done (NFR-001, T074).

### T072 — Verificações manuais (responsável, 2026-12-11)

**Aprovadas pelo responsável em 2026-12-11** ("Está satisfatório"): leitor de tela, Safari,
Firefox, Android e iOS (teclado decimal, copiar, tema, comparação) e usabilidade com
pessoas (SC-002, SC-008). O agente não acompanhou essas verificações; não há saída nem
números colados aqui, só a declaração do responsável. Com isso, ficam atendidos SC-002, a
parte manual de SC-008 e NFR-003 e o teclado decimal em aparelho real (UX-003), que T073
listou como pendentes.

### T074 — Definition of Done da Constitution (2026-12-11)

**Aprovada pelo responsável em 2026-12-11.** Cada item da Definition of Done contra as
evidências deste arquivo:

| Item                                                   | Situação                                                                                                              |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Dor principal resolvida e critérios de aceitação       | Atendido: 15 cenários de cálculo e 16 de entrada (SC-003); teste com pessoas aprovado (T072)                          |
| Escopo mínimo e dependências justificadas              | Atendido: "Fora do escopo" conferido no código (T073); nenhuma dependência nova (ADR 0013, decisão 1)                 |
| Identidade própria; fluxo responsivo e acessível       | Atendido: revisão visual aprovada (T056); axe e 320–1440 px nos E2E; leitor de tela aprovado (T072)                   |
| Regras críticas e casos limite testados                | Atendido: força bruta em 10.000 entradas, 193 testes do domínio, 322 E2E (T071, T073)                                 |
| Lint, typecheck, testes e build                        | Atendido (T071, sem cache)                                                                                            |
| Controles de segurança; riscos bloqueadores            | Atendido: CSP com hashes e sem violações, texto digitado não vira HTML, `pnpm audit` sem vulnerabilidades             |
| Dados, credenciais e dependências isolados             | Atendido: sem backend nem credenciais; só o tema no navegador; fronteiras entre produtos sem violação                 |
| ADRs e instruções de execução e deploy                 | Atendido: ADR 0013 com evidências (T070), READMEs e `CLAUDE.md` (T069), `infra/README.md` (T063)                      |
| Publicação e rollback independentes                    | Atendido (T065, T066; SC-013)                                                                                         |
| Métricas mínimas e hipótese comercial, com privacidade | Atendido: visitas e cálculos por dia sem IP (`visitas.sh lucromarket`, T066; SC-014); hipótese de monetização na spec |
| Smoke test em produção depois da publicação            | Atendido (T065, T066 e a republicação depois do PR #42)                                                               |

Ressalvas que não impedem o fechamento, por decisão do responsável: LCP de 5,26 s no
perfil "celular antigo" (servidor local sem compressão; T071); JS e CSS sem compressão no
Nginx de produção, em todas as unidades (achado da spec 008, correção à parte); timeouts
intermitentes de SSH na CI de publicação (achado de T066).

### Publicação depois do PR #42 (2026-12-11)

O merge do PR #42 (`3e42d78`, run 48859350697) republicou o `lucromarket`, porque
`apps/lucromarket/web/README.md` fica na pasta da unidade ("sim: lucromarket: … mudou
(pasta da unidade) desde 33657ec…"), com "smoke lucromarket: ok" na primeira tentativa.
`publicar-printcost` e `publicar-site-api` caíram no `Connection timed out` do passo
"Versão no ar" (achado de T066), sem enviar nada, e o `publicar-site` foi pulado; ao
reexecutar os que falharam, os três responderam "não: … sem mudança". As demais unidades
também não foram republicadas.
