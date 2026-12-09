# Validação — 008 PrintCost MVP

Registro da saída real de cada verificação de `tasks.md`. Caminhos absolutos da máquina
local foram substituídos por caminhos relativos à raiz do repositório. Nenhum segredo,
endereço do servidor, chave ou dado pessoal é registrado; os testes usam só dados
fictícios.

- **Data de início**: 2026-12-08
- **Branch**: `008-printcost-mvp`
- **Commit base**: `314be5e` (merge do PR #29 na `main`); `ff94864` (spec, plano e
  tarefas) é o HEAD no início da implementação.
- **Executor**: agente (Claude Code)
- **modern-web-guidance**: versão `2026_11_26-0b45137d` (research §24); reconsultado nas
  tarefas de tela, com a versão registrada se mudar.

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

### T001 — ADR 0011 aceito

`docs/adr/0011-printcost-architecture.md` escrito com as oito decisões de plan.md ("ADRs
planejados") e research §3, §11, §13, §17, §18, §19 e §22; linha acrescentada em
`docs/adr/README.md`. Aceito pelo responsável em 2026-12-08, na conversa de
implementação, antes de qualquer código ("Sim" às oito decisões apresentadas).

```text
$ sed -n 3,4p docs/adr/0011-printcost-architecture.md
- **Status**: Aceito (2026-12-08, aprovado pelo responsável pela NativCode antes da
  implementação da spec 008)
$ grep 0011 docs/adr/README.md
| [0011](0011-printcost-architecture.md)              | Arquitetura do PrintCost                 | Aceito   | 2026-12-08 |
```

### T002 — Este arquivo

Criado com o ambiente acima.

### T003 — App criado

`apps/printcost/web` espelhando a configuração de `apps/orcapro/web`, sem importar código
dele: `package.json` (`@nativcode/printcost-web`; scripts `dev`, `build` =
`next build && csp-estatica out --form-action none`, `lint`, `typecheck`, `test`,
`test:e2e`, `clean`; `engines` Node 24), `next.config.ts` (`output: "export"`,
`trailingSlash`, sem os aliases do jsPDF), `tsconfig.json`, `eslint.config.mjs`
(`no-console` e `no-restricted-syntax` para `dangerouslySetInnerHTML` como erro),
`postcss.config.mjs`, `vitest.config.ts`, `turbo.json` (o mesmo do OrçaPro:
`$TURBO_EXTENDS$` + `.next/**` e `out/**`; `test:e2e` depende de `build`) e `README.md`
inicial. O `.gitignore` da raiz já cobre `node_modules`, `.next/`, `out/`,
`playwright-report/`, `test-results/`, `.turbo` e `.env*`.

### T004 — Dependências

As mesmas versões exatas do OrçaPro, sem `jspdf` e `pdfjs-dist` (research §2):
dependências `class-variance-authority` 0.7.1, `clsx` 2.1.1, `next` 16.4.6, `react` e
`react-dom` 19.3.1, `tailwind-merge` 3.7.3; desenvolvimento `@axe-core/playwright`
4.14.1, `@playwright/test` 1.65.2, `@tailwindcss/postcss` e `tailwindcss` 4.3.5,
`@types/node` 24.19.4, `@types/react` 19.3.3, `@types/react-dom` 19.3.0, `eslint`
10.16.0, `eslint-plugin-react-hooks` 7.1.1, `vite` 8.4.1, `vitest` 5.1.2 e os três
pacotes `workspace:*`.

```text
$ pnpm install
$ git diff --stat pnpm-lock.yaml
 pnpm-lock.yaml | 64 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 1 file changed, 64 insertions(+)
$ git diff -U0 pnpm-lock.yaml | grep '^@@'
@@ -118,0 +119,64 @@ importers:
$ git diff -U0 pnpm-lock.yaml | grep '^-' | grep -v '^---' | wc -l
       0
$ pnpm audit --prod --audit-level high
No known vulnerabilities found
```

Um único trecho novo, dentro de `importers:` (o importer `apps/printcost/web`), sem
nenhuma linha removida: nenhum pacote novo nem versão nova no lockfile.

### T005 — Playwright e servidor estático

`playwright.config.ts`: projetos `celular` (320 × 640, toque), `celular-390`
(390 × 844, toque) e `computador` (1440 × 900), porta 4177, servidor
`e2e/serve-static.mjs`. O servidor é a cópia do OrçaPro com a porta trocada e
`/uso/calculo` respondendo 204 com `Cache-Control: no-store`, como o `location` do Nginx
(contracts/publicacao.md); só `GET`/`HEAD` (outros métodos: 405).

### T006 — Fonte

```text
$ shasum -a 256 apps/orcapro/web/src/app/fonts/*
3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62  apps/orcapro/web/src/app/fonts/InterVariable.woff2
3b0a5fca3d17942cde889069889dedbbbd075e9b599968c82a95f4d944e9b345  apps/orcapro/web/src/app/fonts/OFL.txt
$ shasum -a 256 apps/printcost/web/src/app/fonts/*
3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62  apps/printcost/web/src/app/fonts/InterVariable.woff2
3b0a5fca3d17942cde889069889dedbbbd075e9b599968c82a95f4d944e9b345  apps/printcost/web/src/app/fonts/OFL.txt
```

Iguais aos de origem.

### T007 — Página mínima e primeira verificação

`src/app/layout.tsx` (`lang="pt-BR"`, Inter por `next/font/local`, título de research
§20), `src/app/page.tsx` (`<h1>` "Quanto custa sua impressão 3D?"), `src/app/globals.css`
mínimo (tokens na T023), `e2e/helpers.ts` (axe com `wcag2a`, `wcag2aa`, `wcag21a`,
`wcag21aa`, `wcag22aa`, configuração única) e `e2e/inicial.spec.ts` (título, `<h1>`,
`lang`, axe; `/uso/calculo` → 204 no servidor dos testes).

```text
$ pnpm exec turbo run lint typecheck build --filter=@nativcode/printcost-web
@nativcode/printcost-web:typecheck: $ tsc --noEmit
@nativcode/printcost-web:lint: $ eslint .
@nativcode/printcost-web:build: $ next build && csp-estatica out --form-action none
@nativcode/printcost-web:build: ▲ Next.js 16.4.6 (Turbopack)
@nativcode/printcost-web:build: ✓ Compiled successfully in 3.8s
@nativcode/printcost-web:build: ✓ Generating static pages using 4 workers (3/3) in 144ms
@nativcode/printcost-web:build: Route (app)
@nativcode/printcost-web:build: ┌ ○ /
@nativcode/printcost-web:build: └ ○ /_not-found
@nativcode/printcost-web:build: csp-estatica: 4 páginas, 4 hashes
 Tasks:    3 successful, 3 total

$ pnpm --filter @nativcode/printcost-web exec playwright test
Running 6 tests using 3 workers
  ✓  1 [celular] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade (610ms)
  ✓  3 [celular-390] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade (595ms)
  ✓  2 [computador] › e2e/inicial.spec.ts:6:1 › página inicial abre com o título e sem violações de acessibilidade (616ms)
  ✓  4 [celular] › e2e/inicial.spec.ts:23:1 › o sinal de cálculo responde 204 no servidor dos testes (7ms)
  ✓  6 [computador] › e2e/inicial.spec.ts:23:1 › o sinal de cálculo responde 204 no servidor dos testes (6ms)
  ✓  5 [celular-390] › e2e/inicial.spec.ts:23:1 › o sinal de cálculo responde 204 no servidor dos testes (7ms)
  6 passed (1.5s)

$ pnpm lint
check-boundaries: 9 pacote(s) verificado(s), nenhuma violação.
 Tasks:    7 successful, 7 total
```

**`test` (Vitest)**: ainda não há arquivo de teste; o Vitest sai com código 1 ("No test
files found, exiting with code 1"). Não foi acrescentado `passWithNoTests`, para que uma
suíte vazia nunca passe em silêncio; os testes de domínio da Phase 2 (T008–T014) são os
primeiros, e a branch não vai para a `main` antes deles. Por isso `pnpm test` da raiz
fica vermelho até a T008.

## Phase 2: Foundational

### T008–T014 — Testes do domínio escritos primeiro e vistos falhando

`fracao.test.ts` (T008), `entrada.test.ts` (T009: E1–E15, códigos de erro na ordem,
limites ±1 na última casa de cada campo), `calcular.test.ts` (T010: C1–C13, garantias
1–11, prioridade de FR-018 e teste combinatório com 20.000 combinações sorteadas por
gerador determinístico, com desgaste ligado e desligado, conferindo
`C + taxas + lucro = P`, `P` mínimo e nenhum valor negativo), `formatar.test.ts` (T011,
inclui a igualdade com `Intl` pt-BR/BRL), `resumo.test.ts` (T012), `configuracoes.test.ts`
(T013) e `sinal.test.ts` (T014). Antes de qualquer implementação:

```text
$ pnpm exec vitest run
       | ^
      4| import type { Resultado } from "./tipos";
 Test Files  7 failed (7)
      Tests  no tests
```

(Os sete arquivos falham ao importar os módulos ainda inexistentes.)

Decisões registradas nos testes, todas dentro das regras da spec e da research:

- E5 (`2.500,00`) devolve o código `milhar`, como pede o caso limite "Separador de
  milhar (`1.000`, `1.000,50`) … Cenários E4 e E5" da spec; o padrão de milhar de
  research §4 cobre os dois.
- Minutos acima de 59 devolvem `maximo` (o limite é 59); a interface mostra "Use de 0 a
  59 minutos." (contracts/ui.md).
- Com margem vazia e taxas inválidas, vale `percentuais-invalidos` (o erro antes da
  orientação).

### T015–T022 — Implementação

`tipos.ts`, `fracao.ts`, `entrada.ts`, `formatar.ts`, `calcular.ts`, `resumo.ts`,
`configuracoes.ts` e `sinal.ts` em `apps/printcost/web/src/domain/`. Detalhes:

- `entrada.ts`: `REGRAS` por campo (research §4) e `CAMPOS` na ordem da tela; `1.000` é
  milhar onde três casas não são permitidas e decimal na tarifa (seis casas).
- `calcular.ts`: frações exatas, um arredondamento antes de `C`, regra do Precifica em
  inteiros; material com dados faltando é `nao-considerado`/`vazio` só internamente (a
  interface mostra a orientação, nunca "não considerado"; comentário em `tipos.ts`).
- `configuracoes.ts`: `JSON.parse` sem reviver, limite de 2 KB por `TextEncoder`, lista
  fechada de chaves, `Object.hasOwn`, objeto novo construído campo a campo.
- `resumo.ts`: texto de contracts/ui.md com espaço normal no lugar do não separável.

```text
$ pnpm exec vitest run --reporter=verbose   (contagem por arquivo)
  30 src/domain/calcular.test.ts
  17 src/domain/configuracoes.test.ts
  53 src/domain/entrada.test.ts
  23 src/domain/formatar.test.ts
  14 src/domain/fracao.test.ts
   9 src/domain/resumo.test.ts
   5 src/domain/sinal.test.ts
 Test Files  7 passed (7)
      Tests  151 passed (151)
```

Medição de T019 (arquivo de teste temporário, apagado depois; Node 24.23.0, máquina
local), com `interpretarEntradas` + `calcular` do Cenário C1 com desgaste e o consumo
variando:

```text
10.000 cálculos (interpretar + calcular): 66 ms; 6.6 µs por cálculo
```

Bem abaixo da meta de atualização ≤ 100 ms (SC-006); a medição no navegador fica para a
T053.

### T023 — Tokens e contraste

`src/app/globals.css` com os tokens de research §15: valores brutos por tema,
`light-dark()` com fallback por `prefers-color-scheme` e `data-color-scheme`, utilitários
`@theme inline`, `accent-color` na marca, `tabular-nums` em campos e valores, anel de
foco de 2 px na marca (destaque dentro de `.painel`) e `::selection`. O painel de
resultado é escuro nos dois temas por cores próprias, sem `color-scheme` local (guia
`component-specific-light-dark-theme`: não há controles nativos no painel).

modern-web-guidance consultado (versão instalada `2026_11_26-0b45137d`; o CLI avisou que
existe a `2026_12_03-43a3eefc`, não instalada nesta tarefa): `dark-mode`,
`component-specific-light-dark-theme` e `brand-consistent-forms`. O fallback
personalizado de checkbox do `brand-consistent-forms` não foi adotado: `accent-color` é
aprimoramento progressivo, como no OrçaPro, e sem ele o checkbox nativo continua
acessível com as cores do navegador.

Contraste WCAG 2.x recalculado a partir do próprio `globals.css` (script em Node):

| Par                               | Claro | Escuro |
| --------------------------------- | ----- | ------ |
| `texto` sobre `cartao`            | 17,85 | 14,33  |
| `texto` sobre `fundo`             | 16,62 | 15,21  |
| `texto-suave` sobre `fundo`       | 7,06  | 7,42   |
| `texto-suave` sobre `cartao`      | 7,58  | 6,99   |
| `marca` sobre `cartao`            | 5,47  | 9,53   |
| `marca` sobre `fundo`             | 5,10  | 10,12  |
| `marca-texto` sobre `marca`       | 5,47  | 7,77   |
| `campo` sobre `cartao`            | 4,76  | 3,67   |
| `erro` sobre `cartao`             | 6,47  | 6,41   |
| `dica-texto` sobre `dica-fundo`   | 7,27  | 11,48  |
| `texto` sobre `dica-fundo`        | 17,12 | 11,69  |
| `painel-texto` sobre `painel`     | 17,06 | 19,28  |
| `painel-texto` sobre `painel-sub` | 13,98 | 17,06  |
| `painel-suave` sobre `painel`     | 6,96  | 7,87   |
| `painel-suave` sobre `painel-sub` | 5,71  | 6,96   |
| `destaque` sobre `painel`         | 12,07 | 13,64  |
| `destaque` sobre `painel-sub`     | 9,89  | 12,07  |
| `seg-material` sobre `cartao`     | 5,47  | 9,53   |
| `seg-energia` sobre `cartao`      | 3,68  | 9,82   |
| `seg-desgaste` sobre `cartao`     | 5,02  | 10,63  |
| `seg-adicionais` sobre `cartao`   | 4,76  | 6,92   |
| `divisoria` sobre `cartao`        | 1,23  | 1,21   |

Iguais aos de research §15. Texto ≥ 4,5:1; borda de campo e segmentos ≥ 3:1;
`divisoria` é só separação, nunca o único indicador. O hover do botão primário sublinha o
texto em vez de mudar a cor, para não sair dos pares medidos.

### T024 — Componentes base, ícones e marca

`src/components/ui/` (`button.tsx` com variantes primária, secundária e fantasma e
tamanho de ícone, 44 px; `input.tsx`; `label.tsx`; `checkbox.tsx` nativo com o rótulo
em volta como alvo de toque), `src/lib/utils.ts` (`cn`, cópia do OrçaPro),
`src/components/icones.tsx` (dez ícones do Lucide 0.462.0 copiados do arquivo do
OrçaPro, com a licença ISC no topo: percentual, seta para baixo, copiar, lixeira, novo
documento, cadeado, sol, lua, desfazer, alerta) e `src/components/marca.tsx` (camadas
empilhadas sobre o quadrado da marca, cores pelos tokens).

### T025 — Verificação da fase

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web
@nativcode/printcost-web:test:  Test Files  7 passed (7)
@nativcode/printcost-web:test:       Tests  151 passed (151)
@nativcode/printcost-web:build: ✓ Compiled successfully in 3.9s
@nativcode/printcost-web:build: csp-estatica: 4 páginas, 4 hashes
 Tasks:    4 successful, 4 total

$ pnpm --filter @nativcode/printcost-web exec playwright test
  6 passed (1.4s)
```

Com os testes de domínio, o `pnpm test` do pacote deixa de falhar por suíte vazia
(pendência registrada na T007).

## Phase 3: User Story 1 — Custo de produção

### T026 — E2E escrito primeiro e visto falhando

`e2e/us1-custo.spec.ts`, 18 testes:

- cenários 1–9 da US1 e C8;
- estados do resultado: faltam dados do material, campo inválido e custo zero (C10);
- mensagem de campo no `blur` e após 1 s de pausa, sumindo quando o valor fica válido;
- `aria-invalid` e `aria-describedby`;
- anúncio do erro pela região `polite` e anúncio do resultado em `role="status"`;
- tempo zero com energia em uso;
- nenhuma rota de conta;
- axe sem violações no estado inicial, com erro visível e com resultado.

Rodado no projeto `computador` contra a página da Phase 2, com o `page.tsx` antigo em
`git stash` e os componentes novos presentes mas não usados:

```text
$ pnpm run build && pnpm exec playwright test e2e/us1-custo.spec.ts --project=computador
  18 failed
```

### T027–T029 — Implementação

- **`src/components/calculadora.tsx`**: `useReducer` com o texto e o "tocado" de cada
  campo e `desgasteAtivo`. Interpretação, resultado e mensagens são derivados a cada
  render. Ao ser corrigido, o campo volta a esperar o `blur` ou a pausa para mostrar um
  novo erro (nunca a cada tecla). Uma região `aria-live="polite"` (`#anuncio-erros`)
  diz o rótulo e a mensagem 500 ms depois do `blur`, uma vez por erro, e esquece o
  campo quando ele é corrigido. O tempo zero só é erro com energia ou desgaste em uso.
- **`src/components/secoes/`**:
  - `campo-numerico.tsx`: rótulo visível; ajuda acima da caixa; unidade como texto
    adjacente; `aria-describedby` com unidade, ajuda e erro (o erro só enquanto está
    visível); `aria-invalid` começa em `false`; mensagem com ícone de texto "Erro";
    `inputmode` `decimal` ou `numeric` nas horas e nos minutos.
  - `campos.ts`: rótulos, unidades e ajudas de contracts/ui.md.
  - `mensagens.ts`: mensagens de contracts/ui.md, com 18 testes em `mensagens.test.ts`.
  - `secao.tsx`, `material.tsx` (01) e `impressao.tsx` (02, tempo em `<fieldset>` com a
    mensagem de tempo zero ligada aos dois campos).
- **`src/components/resultado/painel.tsx`**:
  - custo total em destaque (`<dl>`);
  - lista "Componentes do custo": valor, kWh na energia, "não considerada: falta a
    tarifa" e "não considerado: não incluído";
  - orientações de FR-018 e nota de custo zero;
  - "Atualizado" com `aria-hidden`;
  - `role="status"` próprio, depois de 1.000 ms estáveis e só quando o texto muda.
- A lista some enquanto o custo está bloqueado: só a orientação aparece, nunca um valor
  vindo de dado inválido (FR-011).

Modern Web Guidance (guias `forms`, `validate-input-after-interaction` e
`accessible-error-announcement`, versão `2026_11_26-0b45137d`) aplicado como acima. Dois
pontos foram adaptados:

- a validação é a do domínio, controlada pelo React, e não `:user-invalid` nativo, porque
  as regras (vírgula, milhar, casas) não cabem em `pattern`;
- os campos obrigatórios do material levam `required` e "(obrigatório)" no rótulo, como o
  guia pede.

### T030 — Página composta e verificação

`page.tsx` com:

- link "Pular para a calculadora";
- `cabecalho.tsx` (marca, slogan e selo; o tema entra na T047);
- abertura;
- calculadora;
- `rodape.tsx`.

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web
@nativcode/printcost-web:test:  Test Files  8 passed (8)
@nativcode/printcost-web:test:       Tests  169 passed (169)
@nativcode/printcost-web:build: ✓ Compiled successfully in 4.5s
@nativcode/printcost-web:build: csp-estatica: 4 páginas, 4 hashes
 Tasks:    4 successful, 4 total

$ pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web
  60 passed (9.3s)        # 20 testes × celular, celular-390, computador
```

**JS inicial** (soma gzip nível 9 dos `<script src>` de `out/index.html`, mesmo método do
ReciboJá):

| App                   | Scripts | Bruto    | gzip                           |
| --------------------- | ------- | -------- | ------------------------------ |
| PrintCost (esta fase) | 7       | 603,3 KB | **185,6 KB** (+ 2,5 KB inline) |
| Precifica             | 7       | 652,7 KB | 200,5 KB                       |
| ReciboJá              | 9       | 631,0 KB | 195,1 KB                       |
| OrçaPro               | 10      | 649,6 KB | 200,0 KB                       |

Acima da meta original de 150 KB de research §21 e plan.md. O Precifica mediu a linha
de base do Next.js 16 + React 19 com Turbopack em cerca de 174 KB gzip sem código do
produto (spec 002, plan.md), então a meta não é alcançável nesta stack. O código do
PrintCost responde por cerca de 12 KB.

**Decisão do responsável (2026-12-08)**: meta revista para **200 KB gzip**, igual à do
ReciboJá e do OrçaPro, com o LCP (≤ 2,5 s) como critério de experiência; plan.md
("Performance Goals"), research §21 e a T030 foram atualizados. Com a meta revista:
**atingida** (185,6 KB ≤ 200 KB, ~7% de folga). O LCP é medido na T055.

## Phase 4: User Story 2 — Preço de venda

### T031 — E2E escrito primeiro e visto falhando

`e2e/us2-preco.spec.ts`, 13 testes:

- cenários 1–7 da US2: C1 (R$ 27,09 / R$ 2,71 / R$ 8,13 / 30,01%), a nota de margem ×
  acréscimo, C3 com o aviso de margem 0%, taxas vazias = 0%, C9 com a mensagem de soma,
  custo + taxas + lucro = preço ao centavo (C5 e C7) e rótulos em texto;
- margem vazia, margem inválida e preço acima do limite;
- taxas num `<details>` fechado, sem `name`, com o resumo "Taxas: 10%";
- "Revise 1 campo" no resumo com erro dentro das taxas;
- aviso de estimativa e dica "Seu trabalho tem valor";
- anúncio "Custo total … Preço sugerido … Lucro estimado …";
- axe sem violações com o preço.

A seção 03 (desgaste e adicionais) é da US3, então o custo de R$ 16,25 do C1 vem só do
material (rolo R$ 100,00 / 1000 g, 162,5 g), com os mesmos números de venda. C1 completo
e C6 entram com a US3.

Rodado no projeto `computador` contra o build da Phase 3:

```text
$ pnpm run build && pnpm exec playwright test e2e/us2-preco.spec.ts --project=computador --timeout=15000
  13 failed
```

### T032–T033 — Implementação

- **`src/components/secoes/precificacao.tsx`** (seção 04):
  - margem sempre visível, com a nota fixa ligada ao campo por `aria-describedby`;
  - "Taxas comerciais (opcional)" num `<details>` não exclusivo, recolhido, com seta no
    lugar do marcador nativo e o resumo do que está em uso ou "Revise 1 campo";
  - um erro que aparece com a seção fechada a abre;
  - a mensagem de soma ≥ 100% ("… Hoje somam 100%.") fica ligada à margem e às taxas,
    com `aria-invalid`, aparece depois da interação e é anunciada no `blur`.
- **`src/components/calculadora.tsx`**: a seção 04, o resumo das taxas e a soma, calculada
  pelos percentuais mesmo sem custo.
- **`src/components/resultado/painel.tsx`**:
  - um `<dl>` em grade, sem aninhamento inválido, com custo total, preço sugerido
    (destaque maior, com "O valor para cobrir custos e crescer."), lucro estimado, margem
    efetiva e taxas estimadas;
  - "Você optou por não incluir lucro." com margem 0%;
  - orientações de contracts/ui.md no lugar do preço: custo zero, margem vazia, soma ≥
    100%, preço acima do limite, e "Corrija os campos indicados." com margem ou taxas
    inválidas;
  - dica "Seu trabalho tem valor." e aviso de estimativa (FR-019, RN-010).
- O anúncio de `role="status"` passa a incluir o preço e o lucro, ou o motivo de não haver
  preço (research §6). O teste de anúncio da US1 foi atualizado para a frase com a
  orientação da margem.

Modern Web Guidance (guia `accordion`, versão `2026_11_26-0b45137d`): `<details>` sem
`name`, sem título dentro do `<summary>`, com o alvo de toque do `<summary>` de 44 px.

### Verificação da fase

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web
@nativcode/printcost-web:test:       Tests  169 passed (169)
@nativcode/printcost-web:build: csp-estatica: 4 páginas, 4 hashes
 Tasks:    4 successful, 4 total

$ pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web
  99 passed (12.8s)       # 33 testes × celular, celular-390, computador
```

JS inicial: 7 scripts, gzip 186,9 KB (meta ≤ 200 KB).

## Phase 5: User Story 7 — Celular e computador

### T034 — E2E escrito primeiro e visto falhando

`e2e/us7-dispositivos.spec.ts`, nos três projetos (320, 390 e 1440 px):

- sem rolagem horizontal com todas as seções abertas e as 9 mensagens de erro visíveis, e
  com o resultado completo e valores longos (axe nos dois estados);
- `inputmode` de cada campo (`decimal`; `numeric` em horas e minutos) e `type="text"`;
- a partir de 1024 px: formulário e resultado lado a lado, formulário mais largo,
  resultado `sticky`, não mais alto que a janela e inteiro na janela depois de rolar até
  o último campo; abaixo disso, uma coluna com o resultado depois do formulário e sem
  `sticky`/`fixed`;
- ordem de foco de contracts/ui.md (link de pular, campos 01, 02 e 04, resumo das taxas),
  conferida como subsequência para aceitar as ações e seções das próximas fases;
- "Pular para a calculadora" visível no foco, com 44 px, e o Tab seguinte dentro da
  calculadora ("Preço do rolo");
- `<details>` aberto e fechado por Enter e Espaço;
- foco visível em cada parada: anel `solid` ≥ 2 px com contraste ≥ 3:1 contra o fundo
  efetivo;
- alvos (`input`, `button`, `summary`, `select` visíveis) com pelo menos 44 × 44 px;
- `role="status"`: uma única mudança de texto ao digitar "200,75" com 150 ms entre teclas.

Rodado contra o build da Phase 4:

```text
$ pnpm exec playwright test e2e/us7-dispositivos.spec.ts --timeout=20000
  ✘  21 [computador] › … › cenário 3: disposição › lado a lado com o resultado fixo a partir de 1024 px
    Expected: >= 1264
    Received:    176
  1 failed
  29 passed (9.0s)
```

O restante já passava com a base das fases anteriores (`min-h-11`, anel de foco global,
`inputmode`, anúncio após 1.000 ms estáveis).

### T035 — Layout

- **`src/components/calculadora.tsx`**: invólucro em grade, uma coluna no celular e
  `minmax(0,3fr) minmax(0,2fr)` a partir de 1024 px (`lg`), alinhada ao topo; a ordem do
  DOM é a visual e a de foco nas duas disposições.
- **`src/components/resultado/painel.tsx`**: a partir de 1024 px, `position: sticky`
  (`top: 1rem`), `max-height: calc(100dvh - 2rem)`, `overflow-y: auto` e
  `overscroll-behavior: contain`. A 1440 × 900 o painel com o C1 tem 853 px; com valores
  longos passa da janela e rola. Nesse caso o axe acusou `scrollable-region-focusable`;
  o painel (região com nome "Seu resultado") recebe `tabindex="0"` só enquanto rola,
  conferido quando o resultado muda e por `ResizeObserver`, para não virar parada a mais
  no celular.

Modern Web Guidance (versão `2026_11_26-0b45137d`, a de research §24; a CLI avisou de
uma versão `2026_12_03-43a3eefc`, não adotada nesta fase): guias `form-factor-adaptation`
(alvos de 44 px, sem `overflow-x: hidden` na página, região rolável com foco e nome),
`css-layout` (grade com `minmax(0, …)`, ordem do DOM preservada) e `responsive-design`
(`dvh` no limite de altura).

```text
$ pnpm exec playwright test e2e/us7-dispositivos.spec.ts --timeout=20000
  30 passed (8.0s)

$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web
@nativcode/printcost-web:test:       Tests  169 passed (169)
@nativcode/printcost-web:build: csp-estatica: 4 páginas, 4 hashes
 Tasks:    4 successful, 4 total

$ pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web
  129 passed (16.9s)      # 43 testes × celular, celular-390, computador

$ pnpm exec prettier --check apps/printcost/web/src apps/printcost/web/e2e
All matched files use Prettier code style!
```

JS inicial: 7 scripts, gzip 187,5 KB (meta ≤ 200 KB).

Manuais (responsável, T054/T055): leitor de tela, Safari, Firefox, Android e iOS.

## Phase 6: User Story 3 — Custos avançados

### T036 — E2E escrito primeiro e visto falhando

`e2e/us3-avancados.spec.ts` (11 testes):

- cenário 1: "03 Custos avançados" recolhida, resumo "Desgaste não incluído", desgaste
  desmarcado e os campos do desgaste ausentes;
- cenário 2 (C1 completo): desgaste R$ 2,50, adicionais R$ 5,00, custo R$ 16,25, preço
  R$ 27,09, lucro R$ 8,13, 30,01%; resumo "Desgaste incluído · Adicionais R$ 5,00"; axe;
- C6: 0 h 45 min, desgaste R$ 0,38, custo R$ 1,69, preço R$ 3,38;
- cenário 3: a orientação de estimativa é visível e é a descrição acessível do checkbox;
- cenário 4 (C12): desmarcar esconde os campos, o desgaste fica "não considerado", custo
  R$ 13,75, preço R$ 22,92, taxas R$ 2,29, lucro R$ 6,88, 30,02%; marcar de novo repõe
  2500 e 5000 e o custo R$ 16,25;
- cenário 5: mão de obra R$ 3,00 + embalagem R$ 2,00 = R$ 5,00;
- cenário 6: vida útil 0 inválida no `blur` ("Informe um valor maior que zero.",
  `aria-invalid`, descrição acessível) e "Corrija os campos indicados." sem custo total;
- erro numa seção fechada (pausa de 1.000 ms) abre a seção; resumo "Revise 1 campo" e
  "Revise 2 campos", mantido com a seção fechada;
- composição: título "Para onde vai cada real?", lista com 49%, 5%, 15% e 31% no C1 e
  0,75 kWh na energia; barra `aria-hidden` com 4 segmentos; no C12 o desgaste aparece "não
  considerado", sem porcentagem e sem segmento (3 segmentos); ausente com custo zero
  (C10), que mantém a lista simples "Componentes do custo".

Rodado contra o build da Phase 5:

```text
$ pnpm exec playwright test e2e/us3-avancados.spec.ts --project=computador --timeout=10000
  10 failed
  1 passed (1.7m)          # o C10 passa: a composição ainda não existia
```

Ajustes nos E2E anteriores, pela estrutura nova: em `us1-custo.spec.ts` a lista de
componentes é a da composição ("Para onde vai cada real?") com custo > 0 e "Componentes
do custo" com custo zero; em `us7-dispositivos.spec.ts` entram os cinco campos da seção 03
no `inputmode` e nas mensagens a 320 px (com o desgaste marcado), o resumo "03" na ordem de
foco e, para o checkbox, a medida do alvo no rótulo em volta dele (guia `checkbox`).

### T037 — Seção 03

- **`src/components/secoes/avancados.tsx`**: `<details>` não exclusivo, recolhido, com o
  cartão das outras seções e o `<summary>` sem título ("03" decorativo, nome e resumo).
  Checkbox nativo "Incluir desgaste da impressora" (rótulo como alvo de 44 px,
  `accent-color` da raiz) com a orientação ligada por `aria-describedby`. Valor da
  impressora e vida útil só com o desgaste marcado; mão de obra, embalagem e outros sempre.
  Resumo "Desgaste incluído"/"Desgaste não incluído" · "Adicionais R$ x" (> 0) ou "Revise n
  campo(s)" contando só os campos visíveis; um erro novo abre a seção.
- **`src/components/calculadora.tsx`**: ação `desgaste` no reducer (só a opção muda; os
  textos ficam, C12) e o resumo dos adicionais pelo componente calculado.

### T038 — Composição

- **`src/components/resultado/composicao.tsx`**: com custo > 0, título "Para onde vai cada
  real?", barra `aria-hidden` (flex, 2 px entre segmentos, um segmento por componente
  considerado com participação > 0, proporcional à participação) e `<ul>` com marcador,
  nome, participação inteira e valor (kWh na energia; "não considerado: motivo" sem
  porcentagem e com marcador vazado). Com custo zero, a lista simples "Componentes do
  custo", sem barra. Substitui a lista do painel.
- Estilo inline só na largura dos segmentos, criado no cliente; a CSP da página tem
  `style-src 'self' 'unsafe-inline'`.

Contraste dos segmentos sobre o painel (a cor nunca é o único sinal; a lista nomeia cada
componente):

```text
material    claro/painel 3.26  escuro/painel 10.84
energia     claro/painel 4.85  escuro/painel 11.16
desgaste    claro/painel 3.56  escuro/painel 12.08
adicionais  claro/painel 3.75  escuro/painel 7.87
```

Modern Web Guidance (versão `2026_11_26-0b45137d`): `accordion` (`<details>` sem `name`,
sem título no `<summary>`, seta antes do nome), `checkbox` (nativo com `accent-color`,
rótulo como alvo de 44 px, foco visível) e `search-hidden-content` (`<details>` mantém o
conteúdo fechado encontrável pela busca da página).

### Verificação da fase

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web
@nativcode/printcost-web:test:       Tests  169 passed (169)
@nativcode/printcost-web:build: csp-estatica: 4 páginas, 4 hashes
 Tasks:    4 successful, 4 total

$ pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web
  162 passed (21.6s)      # 54 testes × celular, celular-390, computador

$ pnpm exec prettier --check apps/printcost/web/src apps/printcost/web/e2e
All matched files use Prettier code style!
```

JS inicial: 7 scripts, gzip 188,4 KB (meta ≤ 200 KB).

## Phase 7: User Story 4 — Reutilizar as configurações

### T039 — E2E escrito primeiro e visto falhando

`e2e/us4-configuracoes.spec.ts` (16 testes por projeto): cenários 1–6 da US4; gravação a
cada alteração válida (valor inválido mantém o último válido; dados da peça nunca vão
para a chave); restauração sem deslocamento de layout (soma dos `layout-shift` sem
interação desde o início do carregamento = 0), sem anúncio no `role="status"` nem em
`#anuncio-erros` depois de 1,5 s e sem mensagem de campo; "Nova impressão" mantém as
configurações também sem a opção; diálogo "Restaurar tudo" (foco inicial em "Cancelar",
`Esc` e "Cancelar" não mudam nada e o foco volta ao botão, axe com o diálogo aberto,
confirmar esvazia, desmarca o desgaste e a opção e apaga a chave); `Storage` lançando
`SecurityError` em `getItem`, `setItem` e `removeItem`; sete conteúdos corrompidos (JSON
inválido, não objeto, versão 2, desgaste não booleano, valor inválido, valor não texto,
maior que 2 KB), cada um descartado sem `pageerror`.

Antes da implementação (build da fase 6, Node 24.23.0):

```text
$ pnpm exec playwright test e2e/us4-configuracoes.spec.ts --project=computador
  "unexpected": 16      # 16 de 16 falharam (sem a barra de ações)
```

"Restaurar tudo não muda o tema" fica para `tema.spec.ts` (T046), que é quando o tema
existe.

### T040 — Armazenamento e leitura/gravação

- **`src/lib/armazenamento.ts`**: `armazenamentoDisponivel()` (gravação de teste em
  `printcost-teste`, removida em seguida), `lerGuardado()`, `gravar()` e `remover()`,
  cada um com `try`/`catch` e valor neutro na falha.
- **`src/components/calculadora.tsx`**: estado com `lembrar`, `armazenamentoDisponivel` e
  `restauracao`; ações `repor`, `lembrar`, `indisponivel`, `nova-impressao` e
  `restaurar-tudo`. O hook `useConfiguracoesLembradas` lê em `useLayoutEffect` (validação
  por `lerConfiguracoes`, já coberta por `configuracoes.test.ts`; conteúdo inválido →
  `remover()`, campos vazios, sem mensagem) e grava em `useEffect` a cada mudança de uma
  configuração com a opção marcada (`serializarConfiguracoes` mantém o último texto
  válido; gravação repetida igual é ignorada; falha de gravação → opção indisponível).
  Desmarcar e "Restaurar tudo" removem a chave. Sem exemplo ainda (T045 acrescenta a
  condição `exemplo = false`).
- **`src/components/resultado/painel.tsx`**: o `role="status"` recebe `base`
  (`restauracao`); quando muda, o texto atual vira o último anunciado, sem anúncio.
- **Altura reservada**: o painel não precisou de altura mínima. O consumo nunca é
  guardado, então repor as configurações nunca muda o conteúdo do painel (continua na
  orientação "Informe preço, peso e consumo…"); o CLS medido é 0. O único texto que
  pode trocar após a hidratação, a ajuda da opção ("indisponível"), ocupa a mesma
  célula de grade que a ajuda normal (a invisível com `visibility: hidden` e
  `aria-hidden`), logo a altura não muda.

### T041 — Barra de ações e diálogo

- **`src/components/acoes.tsx`**: "Nova impressão" (secundário; limpa consumo, tempo,
  adicionais, margem e taxas, remove "tocados" e mensagens, foca "Material consumido"),
  "Restaurar tudo" (fantasma, abre o diálogo) e o checkbox "Lembrar configurações neste
  dispositivo" com a ajuda de contracts/ui.md; indisponível: desabilitado e "Não é
  possível guardar neste dispositivo. A calculadora funciona normalmente.", ligado por
  `aria-describedby`. Fica no topo de "Sua impressão", antes das seções 01–04.
- **`src/components/confirmar.tsx`**: `<dialog>` + `showModal()`, `aria-labelledby` no
  `<h1>` "Restaurar tudo?", `aria-describedby` no texto, `<form method="dialog">` com
  "Cancelar" (`autofocus`) e "Restaurar tudo"; decisão pelo `returnValue`, zerado no
  `close`. Só existe no DOM enquanto aberto (a página mantém um único `<h1>` fora dele).
- **`src/app/globals.css`**: `.dialogo:modal` e `.dialogo::backdrop` com
  `overscroll-behavior: contain` (e `overflow: hidden` no fundo).
- **`e2e/us7-dispositivos.spec.ts`**: a ordem de foco esperada passa a incluir a barra de
  ações antes de "Preço do rolo", como em contracts/ui.md ("aviso de exemplo, barra de
  ações do formulário, seções 01–04"); a primeira parada depois de "Pular para a
  calculadora" agora é "Nova impressão".

Modern Web Guidance (versão `2026_11_26-0b45137d`): `dialog` (modal nativo, sem `role`,
`aria-modal` nem foco preso manual, `autofocus` na ação segura, `returnValue` zerado no
`close`, título `<h1>`), `prevent-page-scroll-under-modal-dialog` e `checkbox` (nativo,
`:disabled` com `cursor: not-allowed` e opacidade reduzida, rótulo de 44 px).

### Verificação da fase

```text
$ pnpm exec turbo run lint --filter=@nativcode/printcost-web       # 1 successful
$ pnpm exec turbo run typecheck --filter=@nativcode/printcost-web  # 1 successful
$ pnpm exec turbo run test --filter=@nativcode/printcost-web
@nativcode/printcost-web:test:  Test Files  8 passed (8)
@nativcode/printcost-web:test:       Tests  169 passed (169)
$ pnpm exec turbo run build --filter=@nativcode/printcost-web
@nativcode/printcost-web:build: csp-estatica: 4 páginas, 4 hashes

$ pnpm exec playwright test e2e/us4-configuracoes.spec.ts
  48 passed (7.9s)        # 16 testes × celular, celular-390, computador

$ pnpm exec turbo run lint test:e2e --filter=@nativcode/printcost-web
@nativcode/printcost-web:test:e2e:   3 skipped      # test.skip por projeto já existentes na US7
@nativcode/printcost-web:test:e2e:   210 passed (24.3s)

$ pnpm exec prettier --check apps/printcost specs/008-printcost-mvp
All files formatted correctly
```

A primeira rodada completa do `test:e2e` falhou em 3 testes (o de "Pular para a
calculadora" da US7, nos três projetos: esperava "Preço do rolo" e recebeu "Nova
impressão"); corrigido no teste como descrito em T041.

`pnpm format:check` da raiz acusa `specs/006-reciboja-mvp/validation.md`, arquivo que
esta fase não alterou (já estava assim no commit base `c1e2d68`).

JS inicial: 7 scripts, gzip 189,6 KB (meta ≤ 200 KB).

## Phase 8: User Story 5 — Copiar o resultado

- **T042** `e2e/us5-copiar.spec.ts` (8 testes): cenários 1–6 da US5 com a permissão de
  área de transferência concedida no Chromium e o texto lido de volta por
  `navigator.clipboard.readText()`; C1 completo igual ao texto de contracts/ui.md
  ("Resumo copiável"); sem margem (só custo, "Preço de venda: informe a margem para
  calcular", nenhum preço, lucro ou margem); componentes sem dados como "não
  considerado(a)", nunca R$ 0,00, e energia incompleta como "não considerada (falta a
  tarifa)"; "Resultado copiado" visível no `role="status"` fora do botão e limpo depois
  de 3 s; segundo clique com o botão habilitado e a mensagem repetida com espaço sem
  quebra; `writeText` rejeitando → mensagem de falha e `<textarea readonly>` "Resumo do
  resultado" com o resumo inteiro selecionado e focado, operável por teclado; sem custo
  total (abertura, material incompleto, consumo inválido) o botão não existe. Axe sem
  violações com a confirmação e com a falha. O teste não foi rodado contra a fase 7
  antes da implementação.
- **T043** `src/lib/copiar.ts` (`copiarTexto`, só Async Clipboard, sem `execCommand`;
  `diferenciarRepeticao`) e `src/components/resultado/copiar.tsx` (botão com texto
  visível, ícone trocado entre copiar, confirmado e alerta; status fora do botão;
  cliques repetidos reiniciam o tempo sem desabilitar). O painel recebe as entradas
  interpretadas e mostra a ação só quando `textoResumo` não é `null` (custo total
  disponível), entre a composição e a dica. Ícone `check` do Lucide acrescentado a
  `icones.tsx`.
- No primeiro rascunho do cenário 3 o teste esperava o motivo "(faltam …)" com a energia
  toda vazia; o domínio só dá o motivo quando a energia está incompleta (contracts/ui.md
  mostra "(falta a tarifa)"). O teste foi corrigido e ganhou o caso incompleto.

Modern Web Guidance (versão `2026_11_26-0b45137d`): `copy-button` (status fora do botão,
limpeza depois do tempo, ícone trocado além do texto, botão nunca desabilitado,
repetição com espaço sem quebra para o VoiceOver, falha mostrada e anunciada; clique
direto em vez de Invoker Commands, por research §10).

### Verificação da fase

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web
@nativcode/printcost-web:test:       Tests  169 passed (169)
@nativcode/printcost-web:build: csp-estatica: 4 páginas, 4 hashes
 Tasks:    4 successful, 4 total

$ pnpm exec playwright test e2e/us5-copiar.spec.ts
  24 passed (7.5s)        # 8 testes × celular, celular-390, computador

$ pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web
@nativcode/printcost-web:test:e2e:   3 skipped      # test.skip por projeto já existentes na US7
@nativcode/printcost-web:test:e2e:   234 passed (28.6s)
```

A primeira rodada do lint falhou: um espaço sem quebra literal em `copiar.ts`
(`no-irregular-whitespace`), trocado pelo escape ` ` (no teste também).

JS inicial: 7 scripts, gzip 190,8 KB (meta ≤ 200 KB).

## Phase 9: User Story 6 — Entender a ferramenta com um exemplo

- **T044** `e2e/us6-exemplo.spec.ts` (11 testes): cenário 1 (campos iguais ao C1, desgaste
  marcado, "03 Custos avançados" aberta, R$ 16,25 / R$ 27,09 / R$ 8,13 / 30,01%, nenhum
  campo com erro); cenário 2 (aviso `role="note"` com o texto de contracts/ui.md e "Sair
  do exemplo", antes da barra de ações; axe sem violações); cenário 3 (alterar o consumo
  recalcula para R$ 24,25 e o aviso fica, também ao desmarcar o desgaste); cenário 4
  (com configurações lembradas, a chave fica igual depois de alterar tarifa, potência e
  desgaste no exemplo; sem configurações, a chave não é criada); cenário 5, para "Nova
  impressão" e para "Sair do exemplo" (com configurações lembradas os campos voltam a
  elas, a impressão fica vazia, o desgaste segue o guardado, o foco vai a "Material
  consumido" e a gravação volta a funcionar; sem configurações, tudo vazio e a
  orientação inicial no painel); "Nova impressão" fora do exemplo mantém as
  configurações; "Restaurar tudo" com o exemplo ativo esvazia tudo, inclusive os textos
  do desgaste. **Visto falhando** contra o build da fase 8: 30 falhas, 3 aprovações (o
  teste de "Nova impressão" fora do exemplo, comportamento que já existia).
- **T045** `src/domain/exemplo.ts` (`EXEMPLO_C1`: os textos do C1 e o desgaste
  habilitado), com `exemplo.test.ts` (2 testes: os textos dão os números do C1);
  `src/components/aviso-exemplo.tsx` (`role="note"`, ícone decorativo, "Sair do
  exemplo"); "Ver um exemplo" em `acoes.tsx`, entre "Nova impressão" e "Restaurar tudo";
  na calculadora, `exemplo` e `cargasExemplo` no estado, as ações `exemplo` e
  `sair-exemplo` (configurações relidas do armazenamento no momento da saída, ou vazias),
  "Nova impressão" e "Sair do exemplo" pela mesma função, e a gravação desligada com o
  exemplo ativo. Cada carga do exemplo abre "03 Custos avançados".
- Duas correções no próprio teste durante a fase: os campos do desgaste não existem na
  página com a opção desmarcada (o auxiliar lia todos e esperava até o tempo limite), e
  depois de "Restaurar tudo" a seção 03 continua aberta (o teste a fechava ao clicar).
- **`e2e/us7-dispositivos.spec.ts`**: a ordem de foco esperada inclui "Ver um exemplo"
  entre "Nova impressão" e "Restaurar tudo" (contracts/ui.md, "Barra de ações").

Modern Web Guidance (versão `2026_11_26-0b45137d`): a busca por um aviso em faixa não
trouxe guia específico; do guia `html`, "Focus Boundaries and Visibility": quando o
elemento focado some ("Sair do exemplo"), o foco vai a um elemento lógico vizinho
("Material consumido", o mesmo destino de "Nova impressão"); o aviso inserido por "Ver
um exemplo" não muda o fluxo de trabalho, então o foco fica no botão.

### Verificação da fase

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web
@nativcode/printcost-web:test:  Test Files  9 passed (9)
@nativcode/printcost-web:test:       Tests  171 passed (171)
@nativcode/printcost-web:build: csp-estatica: 4 páginas, 4 hashes
 Tasks:    4 successful, 4 total

$ pnpm exec playwright test e2e/us6-exemplo.spec.ts
  33 passed (4.7s)        # 11 testes × celular, celular-390, computador

$ pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web
@nativcode/printcost-web:test:e2e:   3 skipped      # test.skip por projeto já existentes na US7
@nativcode/printcost-web:test:e2e:   267 passed (33.1s)

$ pnpm exec playwright test e2e/us7-dispositivos.spec.ts -g "ordem de foco"
  3 passed                # depois de incluir "Ver um exemplo" na ordem esperada

$ pnpm exec prettier --check apps/printcost specs/008-printcost-mvp
All files formatted correctly
```

JS inicial: 7 scripts, gzip 191,2 KB (meta ≤ 200 KB).

## Phase 10: Tema, sinal, conteúdo, SEO e marca

Testes escritos antes da implementação e **vistos falhando** contra o build da fase 9 (só
`computador`):

- `tema.spec.ts`: 9 falhas, 2 aprovações (os dois axe do tema do sistema, que não
  dependem do botão).
- `paginas.spec.ts`: 7 falhas, 2 aprovações (axe da inicial e da 404).
- `privacidade.spec.ts`: 2 falhas (sem sinal), 2 aprovações ("sem lembrar" e `<script>`,
  já garantidos pelas fases anteriores).
- `csp.spec.ts`: 1 falha (o fluxo usa o botão de tema), 2 aprovações.
- `desempenho.spec.ts` já passava: é uma medição do que já existia.

- **T046** `e2e/tema.spec.ts` (11 testes):
  - Primeira visita segue o sistema (`colorScheme` emulado).
  - Troca e persistência na chave `printcost-tema`; trocar não mexe nos campos.
  - Nenhum quadro do outro tema ao recarregar: a cor de fundo é lida no
    `DOMContentLoaded`, antes do `load`, e também com os bundles bloqueados (só o script
    inline roda).
  - Volta ao sistema remove a chave.
  - Sincronização entre abas, nos dois sentidos.
  - Armazenamento bloqueado sem erro.
  - "Restaurar tudo" não muda o tema.
  - Valor desconhecido é ignorado.
  - axe nos dois temas do sistema e no escuro escolhido com o sistema claro, com o
    exemplo carregado (SC-015).
  - Correção durante a fase: o axe pegou um botão no meio da transição de cor logo após
    o clique (contraste intermediário de 1,8:1). O teste agora espera as animações
    acabarem, como no OrçaPro.
- **T047** `src/components/theme-script.ts` (`CHAVE_TEMA`, `SCRIPT_TEMA`) e
  `src/components/theme-toggle.tsx`, conforme research §13 e contracts/ui.md:
  - Botão "Tema escuro" no cabeçalho, com `aria-pressed` verdadeiro quando o escuro está
    na tela.
  - O estado vem de `useSyncExternalStore`, assinando o atributo `data-color-scheme`
    (`MutationObserver`), a mídia `prefers-color-scheme` e o evento `storage`.
    `aria-pressed` só aparece depois da hidratação, quando o clique passa a funcionar.
  - O ícone (sol ou lua) vem do CSS, certo desde a primeira pintura (globals.css,
    `.alternar-tema`).
  - Dois estados, como no guia `dark-mode-toggle`: o alvo é o oposto do tema exibido; se
    for o do sistema, a chave sai.
  - O script entra no `<head>` do layout com a exceção de lint do ADR 0011 (decisão 5).
  - Hash conferido: `sha256-OtVxGhcQ5v+VZb5Zi21E/uV0n6vLutwkaVx9FRMLoCw=`, calculado
    sobre `SCRIPT_TEMA`, é o primeiro da `script-src` de `out/index.html`. O
    `csp-estatica` passou de 4 para 5 hashes.
  - `us7-dispositivos.spec.ts`: a ordem de foco esperada ganhou "Tema escuro" depois de
    "Pular para a calculadora".
- **T048** `e2e/privacidade.spec.ts` (4 testes):
  - Fluxo completo: exemplo, sair do exemplo, cálculo próprio, lembrar, tema, copiar,
    nova impressão e segundo cálculo.
  - Falha se houver pedido a outra origem, com corpo, consulta ou cookie, ou ao próprio
    domínio fora de `/_next/static/`, ícones, o documento `/` e `GET /uso/calculo`.
  - O sinal sai uma única vez (204), sem `referer` nem cookie; nenhum pedido com o
    exemplo ativo, nem ao editar o exemplo.
  - Nenhum valor digitado em URL ou corpo.
  - Armazenamento só com `printcost-configuracoes` e `printcost-tema` (`localStorage`);
    `sessionStorage`, IndexedDB e cookies vazios. Sem lembrar, nada fica guardado.
  - Recarregar permite um novo sinal.
  - `<script>` e `<img onerror>` digitados não viram HTML nem abrem diálogo.
- **T049** `src/lib/sinal.ts` (`enviarSinal`): `fetch` de research §17 (`keepalive`,
  `priority: "low"`, `credentials: "omit"`, `cache: "no-store"`,
  `referrerPolicy: "no-referrer"`), com erros ignorados.
  - Na calculadora: `sinalEnviado` no estado (data-model.md), a ação `sinal-enviado` e
    um efeito que envia quando `deveEnviarSinal` é verdadeiro.
  - "Restaurar tudo" mantém `sinalEnviado`: um sinal por carregamento.
- **T050** `src/components/conteudo.tsx`, abaixo da calculadora:
  - "Como o cálculo funciona": as fórmulas de FR-001 a FR-010 em linguagem simples.
  - "Perguntas frequentes": as sete perguntas de contracts/ui.md, em `<h3>` + parágrafo.
  - "Privacidade": cálculos no dispositivo, o que fica guardado e as duas contagens
    anônimas.
  - Só o funcionamento real. Os termos da NFR-006 estão cobertos entre título, descrição
    e conteúdo (testado em `paginas.spec.ts`).
- **T051** (responsável): **pendente**. Revisar os textos de `conteudo.tsx`, as ajudas
  dos campos e os textos provisórios. Pré-verificação pelo agente em "T051:
  pré-verificação pelo agente", abaixo da pré-verificação da T054; a aprovação continua
  com o responsável.
- **T052** metadados e arquivos:
  - `src/app/metadados.ts`: título, descrição com os termos da NFR-006 e JSON-LD
    `WebApplication`. O JSON-LD vai como texto filho, sem `dangerouslySetInnerHTML`.
  - `layout.tsx`: `metadataBase`, canônica `/`, Open Graph e Twitter.
  - `robots.ts`, `sitemap.ts` (só `/`), `not-found.tsx` (com cabeçalho e rodapé; "Voltar
    para a calculadora") e `icon.svg` (a marca com as cores do tema claro).
  - `apple-icon.png` (180 × 180) e `opengraph-image.png` (1200 × 630, 70.903 bytes),
    gerados uma vez com o Chromium do Playwright e a Inter do app, por um script
    temporário fora do repositório (como no OrçaPro), e conferidos visualmente.
  - O texto alternativo da imagem está em `opengraph-image.alt.txt`.
  - `e2e/paginas.spec.ts` (9 testes): metadados, canônica, Open Graph, ícones, um único
    `<h1>`, termos da NFR-006, JSON-LD, `<h2>` e `<h3>` do conteúdo, 404 (status,
    "PrintCost", `noindex`), `robots.txt`, `sitemap.xml`, dimensões dos PNGs e axe nos
    dois temas (inicial e 404).
- **T053**:
  - `e2e/csp.spec.ts` (3 testes): `<meta>` de CSP com hashes, `connect-src 'self'` e
    `form-action 'none'`; nenhuma violação ao abrir `/` e a 404, nem no fluxo completo
    (com o sinal e "Restaurar tudo").
  - `e2e/desempenho.spec.ts`: CPU 4× pelo CDP, tempo entre o `keydown` e a mudança do
    custo total, seis teclas. Máximos: 4,9 ms (celular), 4,7 ms (celular-390), 4,3 ms
    (computador); meta 100 ms (SC-006).
- **T054** (responsável): **pendente**. Revisão visual nos dois temas antes de publicar.
  Pré-verificação pelo agente abaixo; a aprovação continua com o responsável.

#### T054: pré-verificação pelo agente (2026-12-09)

Alvo: build estático (`out/`, CSP aplicada) servido por `e2e/serve-static.mjs 4177`,
Chrome pelo MCP `chrome-devtools`, contexto isolado. A imagem de referência não está no
repositório: a comparação foi feita com a descrição de spec.md ("Estrutura da página e
referência visual" e "Diferenças deliberadas"). As capturas de página inteira (1440
claro, vazio e exemplo; 390 escuro, vazio) ficam em
`apps/printcost/web/test-results/t054/` (ignorado pelo Git). Os demais estados foram
vistos em capturas da área visível, que não foram guardadas.

Estados vistos:

| Largura | Claro                         | Escuro                                                      |
| ------- | ----------------------------- | ----------------------------------------------------------- |
| 1440 px | vazio, exemplo                | exemplo                                                     |
| 390 px  | exemplo com erro (consumo −5) | vazio, exemplo                                              |
| 320 px  | —                             | exemplo, copiado, energia não considerada (tema do sistema) |

Conferido sem divergência:

- Cabeçalho (marca, slogan, selo, botão de tema com `aria-pressed`), abertura, seções
  numeradas 01–04, "Custos avançados" recolhida por padrão, margem visível, taxas em área
  expansível, nota da margem sobre o preço, as quatro ações e a opção de lembrar.
- Resultado: custo em destaque, preço sugerido maior, lucro e margem efetiva com duas
  casas (30,01%), "Atualizado", "Para onde vai cada real?" com desgaste e custos
  adicionais separados (49 + 5 + 15 + 31 = 100%), "Copiar resultado" (mostra "Resultado
  copiado"), "Seu trabalho tem valor" e aviso de estimativa. Componente sem dados aparece
  como "não considerada: falta a tarifa", e as porcentagens se redistribuem.
- Todas as diferenças deliberadas estão presentes (desgaste por valor e vida útil, campo
  único de mão de obra e acabamento, taxas expansíveis, margem com duas casas, composição
  separada, copiar/exemplo/preferências/restaurar).
- Layout: lado a lado em 1440 px, com o resultado fixo (`sticky`, 16 px) até o fim do
  formulário; uma coluna em 390 e 320 px, com o resultado depois da precificação. Sem
  rolagem horizontal em 320 px (`scrollWidth` = 320, nenhum elemento passa da borda).
- Identidade (UX-006): verde-petróleo, painel de resultado escuro nos dois temas, fundo
  claro no tema claro.
- Console sem mensagens, inclusive de CSP. Rede: só o documento, a fonte Inter, o CSS, os
  chunks JS e o ícone, todos do próprio site. O exemplo não envia o sinal, como manda
  `deveEnviarSinal`.

Achados para o responsável decidir (nenhum corrigido):

1. **Painel de resultado mais alto que telas baixas**: com o exemplo, o painel tem 868 px.
   Em 1440 × 900 ele cabe; em notebooks de 768 px de altura, a dica e o aviso de
   estimativa ficam abaixo da dobra enquanto o painel está fixo, e só aparecem no fim do
   formulário (estimativa a partir da altura medida, sem captura nessa altura).
2. **Celular, "Ver um exemplo"**: o resultado fica cerca de 2.000 px abaixo do botão e
   nada indica que ele foi preenchido. A ordem segue a spec (UX-004); fica a sugestão de
   um atalho ou de um aviso "veja o resultado abaixo".
3. **Estado de erro**: o painel diz só "Corrija os campos indicados.", sem dizer qual
   campo. No celular o campo fica longe do painel. Sugestão: dizer o campo ou ligar a ele.
4. **Alinhamento dos campos**: os campos com prefixo (R$) vão até a borda direita, e os
   campos com sufixo (g, W, h, %, R$/kWh) terminam antes. A borda direita fica irregular
   na mesma seção (visto em 1440 e 390 px).
5. **Cabeçalho em 320 px**: ocupa três linhas (marca, selo e botão de tema), cerca de
   180 px antes do título.
6. **Durante o exemplo**, o botão "Ver um exemplo" continua visível ao lado de "Sair do
   exemplo" no aviso. Não é um erro, mas é redundante.

Não coberto por esta pré-verificação: comparação com a imagem original, Safari, Firefox,
aparelho real e leitor de tela.

#### T051: pré-verificação pelo agente (2026-12-09)

Textos lidos no código: `conteudo.tsx`, `secoes/campos.ts`, `secoes/mensagens.ts`,
`resultado/painel.tsx`, `resultado/composicao.tsx`, `resultado/copiar.tsx`, `acoes.tsx`,
`aviso-exemplo.tsx`, `confirmar.tsx`, `cabecalho.tsx`, `rodape.tsx`, `app/not-found.tsx`,
`app/metadados.ts` e `domain/resumo.ts`. Cada afirmação foi comparada com o código que
ela descreve.

Conferido sem divergência:

- Rótulos, unidades, ajudas, nota da margem, resumos dos `<summary>` e ajuda de "Lembrar
  configurações" iguais a contracts/ui.md ("Ações" e "Campos").
- As sete perguntas de contracts/ui.md, na ordem, e as fórmulas de "Como o cálculo
  funciona" batem com `domain/calcular.ts`: preço = custo ÷ (1 − margem − taxas) com
  teto ao centavo (`tetoCentavos`), taxas = preço × taxas, lucro = preço − custo − taxas,
  margem efetiva = lucro ÷ preço. Conta do exemplo da margem: 100 ÷ 0,8 = 125.
- Privacidade e "O PrintCost guarda meus dados?": só `printcost-configuracoes` (os seis
  campos de `CAMPOS_CONFIGURACAO` e a escolha do desgaste) e o tema. "Restaurar tudo" e
  desmarcar a opção removem a chave. O único `fetch` é o sinal `/uso/calculo`, sem
  corpo, consulta, cookie nem referer.
- Nenhum texto promete o que a calculadora não faz (FR-021): sem preço de mercado, sem
  valores padrão de potência ou tarifa, sem garantia de lucro.

Achados para o responsável decidir (nenhum alterado):

1. **Tarifa ("Onde encontro a tarifa de energia?")**: "divida o total pago pela
   quantidade de kWh" inclui na conta cobranças que não dependem do consumo (iluminação
   pública, multas, juros) e superestima o kWh. Sugestão:
   "divida o valor da energia consumida, com impostos, pela quantidade de kWh do mês;
   deixe de fora a contribuição de iluminação pública e outras cobranças".
2. **Vida útil**: "não uma medição do desgaste físico das peças" pode ser lido como as
   peças impressas. Sugestão: "das peças da impressora".
3. **Desgaste desligado na composição**: a linha fica "Desgaste da impressora — não
   considerado: não incluído", que repete a ideia. Sugestão: "não incluído" sozinho, ou
   "não considerado: opção desligada". O texto copiado já diz só "não considerado".
4. **Ajuda de "Outros custos"**: "Inclusive cobranças de valor fixo por venda." é uma
   frase sem verbo. Sugestão: "Inclui tarifas fixas por venda, como a da plataforma."
5. **Termos de busca no texto**: "calculadora de impressão 3D para a precificação de
   peças 3D", "calculadora de custo de filamento" e "custo de energia da impressora 3D"
   cumprem a NFR-006, mas soam repetitivos na leitura. Na descrição (`metadados.ts`),
   "some filamento, custo de energia de impressora 3D e desgaste" também ficou truncada
   ("some o filamento, a energia e o desgaste"). O responsável decide entre a leitura e
   os termos; `paginas.spec.ts` confere a presença dos termos.
6. **Subtítulo do preço**: "O valor para cobrir custos e crescer." é vago ("crescer"),
   e o preço cobre também as taxas. Sugestão: "Cobre o custo, as taxas e a margem
   escolhida."
7. **Rodapé**: "PrintCost — Da primeira camada ao lucro." usa maiúscula depois do
   travessão. É um detalhe de estilo e fica a critério do responsável.
8. **Erro no painel**: "Corrija os campos indicados." não diz qual campo (o mesmo item 3
   da T054).
9. **Arredondamento do custo total**: a fórmula diz "material + energia + …", mas o
   total é arredondado depois da soma exata (`calcular.ts`), então a soma dos componentes
   exibidos pode diferir do total em R$ 0,01. Não é um erro do cálculo. Se acontecer com
   frequência, cabe uma frase em "Como o cálculo funciona".

Textos provisórios da referência visual mantidos ("Precisão em cada camada", "Imprima com
precisão. Venda com lucro.", "Gratuito. Sem cadastro.", "Seu trabalho tem valor.",
"Valores estimados…"): decisão do responsável. O texto de aviso implementado é mais longo
que o da spec ("… não há garantia de lucro"), o que está de acordo com FR-021 e o rodapé.

#### T051: correções dos achados (2026-12-09, a pedido do responsável)

Os nove achados acima foram corrigidos. contracts/ui.md foi atualizado junto. A T051
continua aberta até o responsável aprovar os textos finais.

1. Tarifa: "some o que foi cobrado pelo consumo, com impostos, e divida pelos kWh do
   mês. Deixe de fora a contribuição de iluminação pública, multas e juros, que não
   dependem do consumo."
2. Vida útil: "… do desgaste físico das peças da impressora."
3. Desgaste desligado na composição: "não considerado: opção desligada". Manter "não
   considerado" é exigência da SC-009, por isso não ficou só "não incluído".
4. Ajuda de "Outros custos": "Inclui tarifas fixas por venda, como a da plataforma."
5. Termos da NFR-006 com leitura mais natural: a abertura de "Como o cálculo funciona"
   fica "O PrintCost é uma calculadora de impressão 3D: …". "Precificação de peças 3D"
   passou para "Quanto cobrar por impressão 3D?" ("Na precificação de peças 3D, comece
   pelo custo de impressão 3D da peça…"). A pergunta do filamento passou a dizer "A
   calculadora de custo de filamento usa esse total…". A descrição ficou "… some o
   filamento, o custo de energia de impressora 3D e o desgaste e descubra…".
   `paginas.spec.ts` (termos) continua passando.
6. Subtítulo do preço: "Cobre o custo, as taxas e a margem escolhida."
7. Rodapé: "PrintCost — da primeira camada ao lucro."
8. O painel diz quais campos corrigir, na ordem do formulário, no lugar do custo e no
   lugar do preço (margem e taxas): "Corrija o campo “Material consumido”." ou "Corrija
   os campos “A”, “B” e “C”.". "Horas" e "Minutos", inclusive 0 h 0 min com energia ou
   desgaste em uso, aparecem como "Tempo de impressão". Campos do desgaste desligado não
   entram. A frase genérica fica só como reserva. A mesma frase vai para o anúncio do
   `role="status"`, que mantém a pausa de 1.000 ms. Funções `camposParaCorrigir` e
   `orientacaoCorrigir` em `secoes/mensagens.ts`, com 6 testes novos. Modern Web Guidance
   (`forms`): mensagem que diz como corrigir; nada de foco automático, porque não há
   envio de formulário.
9. "Como o cálculo funciona" ganhou: "Cada componente aparece arredondado ao centavo, e o
   custo total vem da soma exata: por isso a soma dos componentes exibidos pode diferir
   do total em R$ 0,01."

E2E ajustados aos textos novos: `us1-custo` (campo e tempo zero; desgaste "opção
desligada"), `us2-preco` (margem; subtítulo) e `us3-avancados` (vida útil).

Verificação (Node 24.23.0):

```text
pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web
  Test Files 9 passed (9) · Tests 177 passed (177) · Tasks: 4 successful, 4 total
pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web --force
  351 passed (43.9s) · 3 skipped      # os mesmos test.skip por projeto de antes
```

Modern Web Guidance (versão `2026_11_26-0b45137d`):

- `dark-mode-toggle`: dois estados, a chave removida quando o alvo é o sistema, a
  comparação só no clique, o script inline mínimo com `try`/`catch`, o evento `storage`
  e o ícone por CSS sem depender de JavaScript.
- `deprioritize-background-fetches`: `priority: "low"` no sinal, como aprimoramento
  progressivo.

Uma diferença em relação ao OrçaPro: o nome do botão é fixo ("Tema escuro") com
`aria-pressed`, como pedem research §13 e contracts/ui.md, em vez de dois nomes
alternados.

### Verificação da fase (T055)

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web
@nativcode/printcost-web:test:  Test Files  9 passed (9)
@nativcode/printcost-web:test:       Tests  171 passed (171)
@nativcode/printcost-web:build: csp-estatica: 4 páginas, 5 hashes
 Tasks:    4 successful, 4 total

$ node scripts/check-boundaries.mjs
check-boundaries: 9 pacote(s) verificado(s), nenhuma violação.

$ pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web
@nativcode/printcost-web:test:e2e:   3 skipped      # test.skip por projeto já existentes na US7
@nativcode/printcost-web:test:e2e:   351 passed (45.0s)

$ pnpm exec prettier --check apps/printcost specs/008-printcost-mvp
All matched files use Prettier code style!
```

JS inicial: 8 scripts, gzip 192,3 KB (meta ≤ 200 KB).

**Lighthouse** 12.8.2 (cache local do npx, `--form-factor=mobile`, throttling simulado,
Chromium do Playwright), três rodadas contra o build local:

| Servidor                                    | Desempenho / A11y / Práticas / SEO | LCP       | CLS | TBT      | FCP   |
| ------------------------------------------- | ---------------------------------- | --------- | --- | -------- | ----- |
| `e2e/serve-static.mjs` (sem compressão)     | 84–85 / 100 / 100 / 100            | 4,5–4,6 s | 0   | 10–30 ms | 1,1 s |
| servidor temporário com gzip (fora do repo) | 99 / 100 / 100 / 100               | 2,2 s     | 0   | 10–30 ms | 0,8 s |

- O LCP é o parágrafo da abertura, que está no HTML. O LCP observado (113 ms) coincide
  com o FCP.
- Os 4,5 s vêm da simulação: ela conta o download dos ~530 KB de JS sem compressão.
  Com gzip, o critério (≤ 2,5 s) é **atingido**.
- **Pendência para a publicação (fase 11):** o servidor de produção precisa entregar JS
  e CSS comprimidos. Nenhum arquivo do repositório (`infra/nginx/*.conf`) liga o `gzip`;
  hoje isso depende do `nginx.conf` global do servidor, que não foi verificado. É preciso
  conferir no domínio (`Content-Encoding` nos `/_next/static/*.js`) ou ligar o `gzip`
  no arquivo do PrintCost (T060), antes da medição final.

## Phase 10b: Páginas de texto e aproximação da referência visual (2026-12-09)

Pedido do responsável (Clarifications 2026-12-09): o conteúdo explicativo vira três
páginas, os campos monetários passam a ter o "R$" dentro do campo e a página se aproxima
de [`referencia-visual.png`](referencia-visual.png), mantendo as "Diferenças deliberadas".
A spec, o plano, contracts/ui.md e tasks.md (T074–T080) foram atualizados antes do
código. Skills `gemini-frontend-design` e `modern-web-guidance` consultadas. Onde a
primeira recomenda o contrário de uma decisão registrada (seções numeradas, selo "Gratuito.
Sem cadastro.", chamada "Precisão em cada camada"), a decisão da spec foi seguida.

- **T074 / T075**: `/como-funciona/`, `/perguntas-frequentes/` e `/privacidade/` com o
  texto que estava em `conteudo.tsx`. `PaginaDeTexto` é próprio, no desenho do OrçaPro,
  sem importar dele. Cada página tem título "{página} — PrintCost", descrição, canônica,
  Open Graph com a imagem herdada do layout e entrada no `sitemap.xml`. O rodapé tem as
  duas frases da referência, `<nav aria-label="Rodapé">` com os três links, a
  identificação da NativCode e o aviso de estimativa. "Pular para a calculadora" só
  aparece na inicial. A CSP cobre 7 páginas (8 hashes).
- **T076**: a unidade fica dentro da borda do campo: "R$" à esquerda em todos os
  monetários; g, h, min, W, R$/kWh e % à direita. O texto continua no `aria-describedby`.
  As seções usam uma grade de até três colunas com `subgrid` (rótulo, ajuda, caixa e
  erro), e as caixas da mesma linha ficam alinhadas. Medido em 1440 px: horas, minutos,
  potência e tarifa terminam no mesmo y, assim como os três adicionais. A ajuda ficou
  entre o rótulo e a caixa, e não abaixo dela, para o teclado do celular não a cobrir
  (decisão anterior, mantida). O tempo passou de `<fieldset>` para
  `role="group"` com nome visível: a `<legend>` não entra no `subgrid`.
- **T077**: selo com o número, título e subtítulo em cada seção. Em 03, a seta fica à
  direita e o resumo fica sob o subtítulo. O cabeçalho mostra o ícone de confirmação com
  "Gratuito. Sem cadastro." e a troca de tema com sol e lua lado a lado, com o tema em uso
  realçado pelo CSS. O botão é o mesmo, com nome "Tema escuro" e `aria-pressed`.
- **T078**: "Seu resultado" e "Atualizado" ficam fora do cartão escuro. No cartão, o custo
  aparece na linha do rótulo, o preço sugerido com ícone de etiqueta e lucro, margem e
  taxas num bloco interno, que vira uma coluna abaixo de cerca de 360 px. O cartão também
  tem "Copiar resultado". Depois vêm os cartões "Para onde vai cada real?" (cores dos
  segmentos pelo tema) e "Seu trabalho tem valor." e o aviso de estimativa. Números muito
  longos quebram dentro do cartão (`overflow-wrap: anywhere`) em vez de alargar a página.
  A coluna foi compactada para caber numa janela de 900 px de altura (862 px no cenário
  completo); abaixo disso, ela rola por conta própria e entra na ordem de foco (research
  §16, mantido).
- **T079**: `paginas.spec.ts` cobre as três páginas (um `<h1>`, título, descrição,
  canônica, `og:url`, `og:image`, sem `noindex`, "Voltar para a calculadora", rodapé), a
  inicial sem o conteúdo explicativo e com os links, as sete perguntas em `<h2>`, o
  sitemap com quatro URLs, os termos da NFR-006 no conjunto das páginas e o axe nos dois
  temas em todas as páginas. `csp.spec.ts` cobre as novas páginas.

Pré-verificação visual pelo agente (Chrome pelo MCP, build estático): 1440 px nos dois
temas, 390 px nos dois temas, 320 px no claro com valores longos e
`/perguntas-frequentes/` em 390 px no escuro. Sem rolagem horizontal, sem mensagens no
console. A aprovação continua com o responsável (T051 e T054 seguem abertas e passam a
valer para esta versão).

Pontos para o responsável:

- As ajudas longas, principalmente a da potência, ocupam várias linhas nas colunas de
  ~190 px do computador. A referência não mostra ajudas, mas FR-019 as exige. As caixas
  continuam alinhadas, mas a linha fica alta.
- A barra de ações (Nova impressão, Ver um exemplo, Restaurar tudo, Lembrar) continua
  abaixo de "Sua impressão". A referência mostra só "Limpar", e as ações são diferenças
  deliberadas (FR-013 a FR-016).
- Na fase 11, decidir se a contagem de visitas conta só `/` ou também as páginas de texto
  (anotado em T080).

Verificação (Node 24.23.0):

```text
pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web --force
  Test Files 9 passed (9) · Tests 177 passed (177) · csp-estatica: 7 páginas, 8 hashes
  Tasks: 4 successful, 4 total
node scripts/check-boundaries.mjs
  9 pacote(s) verificado(s), nenhuma violação.
pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web --force
  381 passed (47.3s) · 3 skipped      # os mesmos test.skip por projeto de antes
```

### T081 — Tema claro por padrão (2026-12-09)

Pedido do responsável (Clarifications 2026-12-09, que substitui a resposta de 2026-12-08
sobre seguir o sistema): sem escolha guardada, a página abre sempre no claro. FR-022,
"Key Entities", data-model.md ("PreferenciaTema") e contracts/ui.md ("Tema") foram
atualizados antes do código.

- `globals.css`: `color-scheme: light` na raiz e `dark` só com
  `data-color-scheme="dark"`. Saíram as regras por `prefers-color-scheme`, tanto no
  fallback sem `light-dark()` quanto no realce do botão. `layout.tsx`: `<meta
name="color-scheme" content="light">`.
- `theme-toggle.tsx`: não lê mais a preferência do sistema (sem `matchMedia`). Escolher o
  escuro grava `printcost-tema = "dark"`; voltar ao claro apaga a chave. O evento
  `storage` continua sincronizando as abas. O script inline segue igual: um `light`
  gravado por versões anteriores ainda é aceito e dá o claro.
- `tema.spec.ts`: os mesmos cenários rodam com o sistema escuro e com o claro (primeira
  visita no claro, sem piscar; escolha do escuro lembrada sem piscar; volta ao claro apaga
  a chave), além de armazenamento bloqueado, outra aba, "Restaurar tudo", primeira pintura
  com o escuro salvo sem os bundles, valor desconhecido ignorado e axe no claro e no
  escuro escolhido. `paginas.spec.ts`: o axe de cada página roda no claro e com o escuro
  salvo.

Verificação (Node 24.23.0):

```text
pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web
  Tests 177 passed (177) · Tasks: 4 successful, 4 total
pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web --force
  381 passed (48.7s) · 3 skipped      # os mesmos test.skip por projeto de antes
```

### T082 — Ajudas em dica e obrigatórios com "*" (2026-12-09)

Pedido do responsável (Clarifications 2026-12-09): as ajudas dos campos passam para um
botão "?" que mostra o texto ao passar o mouse, e os obrigatórios ganham "_" no rótulo,
com a legenda "_ (obrigatório)" no início do cartão. FR-019, "Aproximação da imagem" e
contracts/ui.md ("Campos") foram atualizados antes do código. Skills
`modern-web-guidance` (guia `tooltip`, padrão "toggletip") e `gemini-frontend-design`
consultadas.

- `secoes/dica.tsx`: o botão tem o nome "Ajuda: {rótulo}" (texto oculto, não
  `aria-label`, para não passar por rótulo do campo), `popovertarget` com ação `show` e
  `aria-expanded`. A dica é um `popover="auto"` com `role="tooltip"`. Ela abre ao passar
  o mouse, com o foco do teclado (`:focus-visible`) ou ao tocar/clicar. Fecha com Esc,
  ao tocar fora ou ao tirar o mouse do botão e da dica, quando foi o mouse que a abriu.
  Dá para levar o mouse até a dica (WCAG 1.4.13). `interestfor` e `popover="hint"` ainda
  não existem no Safari e no Firefox, então o comportamento foi reproduzido sem
  polyfill e sem dependência nova. O campo continua apontando `aria-describedby` para o
  texto da dica, mesmo fechada.
- Visual: a dica usa o cartão escuro do resultado nos dois temas, com borda para se
  separar do fundo no escuro. O "?" fica na cor suave e passa à cor da marca com o mouse
  ou com a dica aberta. A posição vem de anchor positioning, junto ao botão, virando se
  não couber. No celular (< 640 px), a dica ocupa a largura da tela, com margem de 16 px.
  Sem anchor positioning (Firefox), ela vira uma faixa fixa no pé da tela.
- Alvo de toque do "?": 44 × 44 px, a regra do projeto verificada em `us7`, com margens
  negativas para a linha do rótulo não crescer. O rótulo usa `text-wrap: balance`, para o
  "?" não ir sozinho para a linha de baixo quando o rótulo quebra (ex.: "Mão de obra e
  acabamento").
- Grade: cada campo passa a ocupar três linhas de `subgrid` (rótulo, caixa, erro). As
  caixas da mesma linha continuam alinhadas. Medido em 1440 px: material, impressão (com
  horas e minutos) e adicionais terminam no mesmo y.
- Obrigatórios: só os três campos do material são obrigatórios, então só o cartão
  "Material" traz "* (obrigatório)". O "*" e a legenda usam a cor da marca e ficam fora
  da árvore de acessibilidade: o campo tem `required`, que o leitor de tela anuncia, e
  continua com o nome "Preço do rolo", sem o asterisco.
- Ficaram à vista, por serem orientação e não ajuda de campo: o texto de "Lembrar
  configurações", a nota do desgaste e a nota da margem.
- `e2e/dica.spec.ts`: ajuda fechada descrevendo o campo, toque e clique (dentro da tela,
  sem rolagem horizontal, axe com a dica aberta, fecha ao tocar fora), teclado (o foco
  abre, Esc fecha e o foco fica no botão), mouse (abre, dá para ir até a dica, fecha ao
  sair; fora dos projetos de celular) e obrigatórios.

Pré-verificação visual pelo agente (Chrome pelo MCP, build estático): 1440 px no claro
(dica da potência ao passar o mouse; alinhamento das caixas) e 390 px com o escuro
escolhido (dica por toque, largura da tela). A aprovação continua com o responsável.

Verificação (Node 24.23.0):

```text
pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web --force
  Tests 177 passed (177) · csp-estatica: 7 páginas, 8 hashes · Tasks: 4 successful, 4 total
node scripts/check-boundaries.mjs
  9 pacote(s) verificado(s), nenhuma violação.
pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web --force
  394 passed (49.5s) · 5 skipped      # 3 de antes + o teste de mouse nos 2 projetos de celular
```

### T083 — Taxas comerciais alinhadas com a margem (2026-12-09)

Pedido do responsável: em "04 Precificação", ao abrir "Taxas comerciais (opcional)", o
campo das taxas ficava uma linha abaixo do da margem, porque o resumo ocupava a linha do
rótulo. O contrato (contracts/ui.md, "Campos") foi atualizado antes do código. Skill
`modern-web-guidance` consultada (`accordion`, `css-layout`).

- `globals.css`: com duas colunas (≥ 640 px) e "Taxas comerciais" aberto, o `<details>`
  vira `subgrid` de quatro linhas (resumo, rótulo, caixa, erro), e o `::details-content`
  e o campo também. A margem desce para a segunda linha, e o espaço entre as linhas da
  grade some, porque o resumo já tem 44 px de altura (alvo de toque). Fechado, e em uma
  coluna, nada muda.
- Aprimoramento progressivo: sem `::details-content`, a regra inteira não vale e fica o
  layout anterior, funcional e só desalinhado.
- `e2e/us2-preco.spec.ts`: novo teste com as taxas abertas e com erro. No `computador`,
  rótulos e caixas no mesmo y. Nos celulares, as taxas continuam abaixo da margem.

Pré-verificação visual pelo agente (Chrome pelo MCP, build estático, 1440 px, claro):
rótulos em y = 383 e caixas em y = 409 nas duas colunas, com o resumo acima. A aprovação
continua com o responsável.

Verificação (Node 24.23.0):

```text
pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web --force
  Tests 177 passed (177) · csp-estatica: 7 páginas, 8 hashes · Tasks: 4 successful, 4 total
node scripts/check-boundaries.mjs
  9 pacote(s) verificado(s), nenhuma violação.
pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web --force
  397 passed (50.9s) · 5 skipped      # +3: o teste do alinhamento nos três projetos
```

### T051 e T054 — aprovadas pelo responsável (2026-12-09)

O responsável aprovou os textos (T051) e a revisão visual da página (T054), com base nas
pré-verificações e correções registradas acima e nos ajustes de T074–T083.

## Phase 11: Publicação (unidade `printcost`)

Skill `nova-unidade-estatica` seguida (testes primeiro, cópia dos modelos do OrçaPro).
Contrato: `contracts/publicacao.md`. Nenhum acesso ao servidor nem ao GitHub pelo agente.

### T056–T057 — Testes escritos primeiro e vistos falhando (2026-12-09)

- `precisa-publicar.test.mjs`: `printcost` em `UNIDADES`, `todas`, `nenhuma` e em todo
  objeto de decisão; `apps/printcost/web/package.json` com as mesmas dependências
  `workspace:` do real (`eslint-config`, `shared-csp-estatica`, `typescript-config`);
  "só `apps/printcost/web` → só `printcost`" e "`printcost` sem mudança → não publica".
- `empacotar.test.mjs`: exige `index.html` e `404.html`.
- `smoke.test.mjs`: o servidor de teste passa o método à rota (para o `POST`) e responde
  204 sem `Content-Type`; casos que passam (página inicial com o texto e a canônica, 404
  do app, `/uso/calculo` 204 com `no-store` e `POST` 405, estático, 301, certificado) e
  que falham (sem o texto, sem a canônica, 404 genérica, 404 do OrçaPro, sem
  `/uso/calculo`, 200 com corpo, sem `no-store`, sem os cabeçalhos de segurança, `POST`
  aceito, 301 errado); `printcost` no teste de `User-Agent`; `SMOKE_FALHAR=printcost`.
- `publicar.test.mjs`: pacote sem `index.html` → 6; `receber`/`ativar`/`reverter`/
  `estado` sem pm2 nem saúde, sem tocar as outras unidades; `printcost` no `estado`
  inicial.
- `workflow.test.mjs`: job `publicar-printcost`, `options` e `case` do `reverter`, E2E,
  pacote e artefato no `verificar`.
- `visitas.test.mjs`: `printcost` na lista (com `pdf: false` e `calculos: true`); os logs
  de exemplo ganham linhas de `/uso/calculo` (contadas, de robô, 404, `POST`, `HEAD` e um
  dia só com cálculo), que `reciboja` e `orcapro` ignoram com a mesma saída de antes;
  três colunas e a linha `# data visitas calculos` só no `printcost`; Nginx sem a regra
  das fontes do PDF e com `location = /uso/calculo` (cabeçalhos, `no-store`, 405 fora de
  `GET`/`HEAD`, 204, sem `deny`, `allow`, `limit_req` nem `access_log` próprio, fora do
  `server` 80); as unidades sem sinal não têm `/uso/calculo`.

Antes da implementação (`node --test <arquivo>`, pass/fail):

```text
infra/ci/precisa-publicar.test.mjs   10 / 19
infra/ci/empacotar.test.mjs          19 / 1
infra/ci/smoke.test.mjs              50 / 13
infra/servidor/publicar.test.mjs     53 / 4
infra/ci/workflow.test.mjs           11 / 4
infra/servidor/visitas.test.mjs      27 / 11
```

### T058–T061 — Implementação (2026-12-09)

- `precisa-publicar.mjs`, `empacotar.mjs`, `publicar.mjs`: `printcost` nas listas;
  conteúdo mínimo `index.html` e `404.html`.
- `smoke.mjs`: bloco `printcost` (texto "Quanto custa sua impressão 3D?" e a canônica de
  produção na página inicial, 404 com "PrintCost", 301, certificado) e a conferência
  nova `sinais` (`GET` 204 sem corpo, cabeçalhos e `no-store`; `POST` 405), usada só por
  ela.
- `visitas.sh`: `printcost) nome="PrintCost"` na lista fechada; para ela, a linha
  `# data visitas calculos` e três colunas (inclusive dias com só uma das duas); as
  outras continuam com duas.
- `infra/nginx/printcost.nativcode.com.br.conf`: cópia do OrçaPro com o nome trocado, sem
  `ttf|otf` (sem fonte de PDF) e com o `location = /uso/calculo` do contrato;
  `infra/servidor/logrotate-printcost`: cópia do OrçaPro (`diff` só com nomes e spec).
- `principal.yml`: E2E com `--filter=@nativcode/printcost-web`, pacote e artefato
  `pacote-printcost` (mesma action e SHA dos vizinhos; nenhuma action nova), job
  `publicar-printcost` (grupo `producao-printcost`), `printcost` nas `options` e no `case`
  do `reverter`.

Verificação (Node 24.23.0):

```text
node --test "infra/**/*.test.mjs"
  tests 228 · pass 228 · fail 0
node --test scripts/check-boundaries.test.mjs
  pass 14 · fail 0
shellcheck infra/servidor/levantamento.sh infra/servidor/visitas.sh
  (sem avisos)
actionlint .github/workflows/principal.yml
  (sem avisos)
pnpm --filter @nativcode/printcost-web build
  csp-estatica: 7 páginas, 8 hashes
node infra/ci/empacotar.mjs printcost apps/printcost/web/out "$TMPDIR/printcost.tar.gz"
  empacotar: printcost printcost.tar.gz 442183 bytes sha256=62271f8d…e44e9c
grep -c 'Quanto custa sua impressão 3D?' apps/printcost/web/out/index.html               1
grep -c '<link rel="canonical" href="https://printcost.nativcode.com.br/"' …/index.html  1
grep -c 'http-equiv="Content-Security-Policy"' apps/printcost/web/out/index.html         1
grep -c PrintCost apps/printcost/web/out/404.html                                        1
pnpm exec prettier --check README.md CLAUDE.md infra/README.md
  All matched files use Prettier code style!
```

O `nginx -t` do arquivo novo não roda aqui (sem Nginx local): fica no passo 7 do
responsável (T063).

### T062 — Documentação (2026-12-09)

- `infra/README.md`: árvore de arquivos; seção `## PrintCost` com os passos 1–12 de
  `contracts/publicacao.md`, cada um com **Fazer**, **Conferir** e **Desfazer**, e a ordem
  obrigatória (`publicar.mjs` novo antes do merge); "Métrica de visitas" com a terceira
  coluna; `printcost` em "Rollback" → "Pelo GitHub (manual)".
- `README.md` e `CLAUDE.md` da raiz: unidade `printcost` e `visitas.sh
<reciboja|orcapro|printcost>`.

SHA-256 do `infra/servidor/publicar.mjs` desta versão (passo 4 do responsável; muda se o
arquivo mudar antes do merge):
`23ec9ae4cc61024478a12342be101041dea8cfca936da4a1435ed68b242e7bda`.

### T063 — Preparação do servidor (concluída em 2026-12-09)

Servidor: o mesmo VPS da Hostinger (KVM 2) das outras unidades. Passos 1 e 3–9
executados pelo agente por SSH de administrador, liberado pelo responsável, com os
arquivos de `infra/` do commit `f14d77e` (branch `008-printcost-mvp`) em
`/tmp/nativcode-infra`. Sem IP, chave, e-mail nem nomes do outro sistema.

- **Snapshot do VPS (apoio ao desfazer)**: criado pelo MCP `hostinger`
  (`vps_snapshots_create`) às 15:30 UTC, antes de qualquer mudança. Não havia snapshot
  anterior (nada foi sobrescrito). Expira em 2026-12-10 15:30 UTC; restauração ~30 min.
- **Passo 1 (levantamento "antes")**:

  ```text
  # head -n 1 ~/levantamento-antes-printcost.txt
  # levantamento — 2026-12-09T15:33:09Z
  # grep -c '^## ' ~/levantamento-antes-printcost.txt
  9
  ```

- **Passo 3 (pasta)**: `nativcode:nativcode 755 /srv/nativcode/printcost`.
- **Passo 4 (`publicar.mjs`)**: antes, `83189d1a…8cd5b51` (o da spec 007; cópia em
  `/root/publicar.mjs.antes-printcost` para o desfazer). Depois, SHA-256 igual no
  computador e no servidor, `23ec9ae4cc61024478a12342be101041dea8cfca936da4a1435ed68b242e7bda`.
  O `estado` passou a mostrar `printcost: null` (0 guardadas), e as outras unidades
  continuaram nas mesmas versões: `site=b56efe1`, `site-api=68b4a74`, `precifica=68b4a74`,
  `reciboja=68b4a74`, `orcapro=914b422`.
- **Passo 5 (certificado)**: `server` temporário da porta 80 com `nginx -t` ok; `certbot
certonly --webroot` emitiu `printcost.nativcode.com.br` (válido até 2027-03-09, 89 dias).
  A lista de `certbot certificates` só ganhou o novo (6 → 7). `certbot renew --dry-run
--cert-name printcost.nativcode.com.br`: "Congratulations, all simulated renewals
  succeeded" (15:40:47 UTC, depois do atraso aleatório do modo não interativo).
- **Passo 6 (pasta de registros)**: `root:adm 755 /var/log/nginx/printcost`.
- **Passo 7 (Nginx)**: `open_file_cache` inativo; `nginx -t` ok e reload. O hash do
  `nginx -T` mudou (`ece91f55…` → `08208403…`), e a lista de arquivos só trocou o
  `server` temporário pelo do PrintCost:

  ```text
  < # configuration file /etc/nginx/conf.d/nativcode-acme-printcost.conf:
  > # configuration file /etc/nginx/sites-enabled/printcost.nativcode.com.br.conf:
  ```

  De fora (Node `fetch`, `User-Agent: nativcode-smoke/1`):

  ```text
  http://printcost.nativcode.com.br/x?y=1 → 301 https://printcost.nativcode.com.br/x?y=1
  https://printcost.nativcode.com.br/   → 404 (antes da 1ª publicação), HSTS max-age=31536000, X-Frame-Options DENY
  GET  /uso/calculo                     → 204, corpo "", Cache-Control no-store, X-Frame-Options DENY
  POST /uso/calculo                     → 405, X-Frame-Options DENY
  nativcode.com.br, precifica, reciboja, orcapro → 200
  os dois domínios do outro sistema    → 200 e 307 (respondem; o arquivo novo só tem o server_name do PrintCost)
  ```

  Registro de visitas sem IP:

  ```text
  2026-12-09T17:05:08+00:00 GET /404.html 404 1
  2026-12-09T17:05:09+00:00 GET /uso/calculo 204 1
  2026-12-09T17:05:09+00:00 POST /uso/calculo 405 1
  ```

- **Passo 8 (logrotate)**: `logrotate -d` do arquivo novo mostra
  `/var/log/nginx/printcost/visitas.log weekly (53 rotations)` sem `error:`; o
  `logrotate -d /etc/logrotate.conf` não mostra `error:` nem `duplicate`.
- **Passo 9 (script de visitas)**: `diff` entre o `visitas.sh` da `main` e o novo (sem a
  primeira linha) vazio para `orcapro 7` e `reciboja 7`; `visitas.sh printcost 7` mostra o
  cabeçalho e `# data visitas calculos`; `visitas.sh precifica` mostra o uso e sai com
  código 2. Cópia nova em `/tmp/visitas.sh`; a antiga apagada.

### Achado no `verificar` do PR #30: desempenho medido com a CPU disputada (2026-12-09)

O `verificar` falhou duas vezes só em `e2e/desempenho.spec.ts` (SC-006, meta ≤ 100 ms com
CPU 4×), nos projetos de celular: 141,5 e 165,9 ms; na nova execução, 109,8 e 134 ms. O
`computador`, que roda depois, passou. Localmente o máximo é ~5 ms (T053). No CI o turbo
roda os E2E dos cinco apps ao mesmo tempo na mesma máquina, e os testes de celular foram os
primeiros (nº 1 e nº 141), com a CPU disputada. Na segunda execução, um teste do site que
tinha passado na primeira também falhou (`us4-celular.spec.ts`, polyfill do Popover):
outro sinal da disputa, não do PrintCost.

Correção escolhida pelo responsável ("Desempenho à parte"), com a meta mantida:

- `apps/printcost/web/playwright.config.ts`: `testIgnore` do `desempenho.spec.ts` quando
  `E2E_SEM_DESEMPENHO` existe; `turbo.json` do app com `passThroughEnv` dessa variável
  (modo estrito do turbo; `turbo --dry=json` mostra a variável repassada).
- `principal.yml`: o passo "E2E" define `E2E_SEM_DESEMPENHO=1`, e o passo novo
  "Desempenho do PrintCost" roda só esse arquivo, depois, com `--workers=1`.
- `workflow.test.mjs`: um teste para os dois passos e a ordem.

```text
E2E_SEM_DESEMPENHO=1 playwright test --list | grep -c desempenho   0
playwright test --list | grep -c desempenho                        3
playwright test e2e/desempenho.spec.ts --workers=1                 3 passed (6.2s)
node --test infra/ci/workflow.test.mjs                             pass 16 · fail 0
actionlint .github/workflows/principal.yml                         (sem avisos)
turbo run lint typecheck --filter=@nativcode/printcost-web          2 successful
```

O teste do Popover do site não muda aqui: fica como achado (falha ocasional com a CPU
disputada).

### T064 — Merge e primeira publicação (2026-12-09)

Merge autorizado pelo responsável depois do `verificar` verde.

- PR #30: o `verificar` reprovou duas vezes pelo desempenho medido com a CPU disputada
  (achado acima). Com a correção (`17a8e7a`), run `48362701852` verde, inclusive o passo
  "Desempenho do PrintCost" (`3 passed (5.9s)`). Merge `de9cb86`.
- Run `48364901517` (push na `main`): `verificar`, `publicar-site`, `publicar-site-api`,
  `publicar-precifica`, `publicar-reciboja`, `publicar-orcapro` e `publicar-printcost`
  com `success` (todas republicaram: o merge mudou `infra/` e o workflow). No job do
  PrintCost: `sim: printcost: nenhuma versão no ar`, `ativar: no ar`, `smoke printcost: ok`.
- Smoke de fora:

  ```text
  $ node infra/ci/smoke.mjs printcost
    ok GET https://printcost.nativcode.com.br/ 200 text/html, cabeçalhos, no-cache e <meta> de CSP
    ok GET https://printcost.nativcode.com.br/_next/static/media/InterVariable-s.p.0gsaq8ukbf34m.woff2 imutável
    ok GET https://printcost.nativcode.com.br/nao-existe-… 404 text/html, cabeçalhos, no-cache e <meta> de CSP
    ok GET https://printcost.nativcode.com.br/uso/calculo 204 sem corpo, cabeçalhos e no-store; POST 405
    ok GET http://printcost.nativcode.com.br/smoke-…?v=1 redireciona 301 → https://printcost.nativcode.com.br/smoke-…?v=1
    ok certificado de printcost.nativcode.com.br válido até 2027-03-09 (89 dias)
  smoke printcost: ok
  ```

  O `/uso/calculo` → 204 e a linha sem IP no registro já foram vistos no passo 7 (T063).

### T065 — Rollback de verificação e levantamento "depois" (2026-12-09)

Feito pelo agente com autorização do responsável (workflow pelo `gh`, conferências por
SSH de administrador).

- **Segunda versão**: o merge do PR #31 (`fa6238d`, run `48376454341`) mudou
  `apps/printcost/web/README.md` e publicou `fa6238d` (`sim: … README.md mudou`,
  `smoke printcost: ok`); as outras unidades responderam `não: sem mudança`. Achado no
  mesmo run: o `publicar-precifica` falhou em "Versão no ar" com `Connection timed out`,
  antes de decidir e sem tocar o servidor. A conexão não chegou ao VPS: o log do sshd tem
  os 7 logins dos outros jobs daquele minuto e nenhum dele; `ufw` libera a 22 sem limite
  (0 pacotes na regra de limite, 0 bloqueios na 22 hoje), fail2ban inativo, `MaxStartups`
  sem descarte. Correção proposta no PR #32 (`ConnectionAttempts 3`).
- **`reverter printcost`**, sem versão (run `48378791905`): só o job `reverter`, com
  `no_ar` `fa6238d` → `de9cb86` e `smoke printcost: ok`.
- **`publicar printcost`** (run `48379009446`): a primeira tentativa parou no
  `verificar` (teste do Popover do site, achado abaixo), sem publicar nada; com a nova
  execução dos jobs que falharam, `verificar` e `publicar-printcost` com `success`, os
  outros `publicar-*` pulados; `sim: printcost: pedido manual`, `ativar: no ar`,
  `smoke printcost: ok`.
- **Estado depois** (`publicar.mjs estado`): `printcost=fa6238d` (anterior `de9cb86`); as
  outras cinco unidades em `de9cb86` (a versão do merge do PR #30), sem mudança pelo
  rollback. Histórico do `printcost`:

  ```text
  2026-12-09T18:49:48Z ativar printcost fa6238d anterior=de9cb86 ok
  2026-12-09T18:51:27Z reverter printcost de9cb86 anterior=fa6238d ok
  2026-12-09T19:26:14Z receber printcost fa6238d ok
  2026-12-09T19:26:16Z ativar printcost fa6238d anterior=de9cb86 ok
  ```

- **Visitas e registro sem IP**: `visitas.sh printcost 7` mostra o cabeçalho e
  `# data visitas calculos`, ainda sem linhas (até aqui só robôs e o smoke). Registro: 65
  linhas, todas com 5 campos; 0 IPv4 e 0 `?` (sem consulta nem valores).
- **Levantamento "depois"** (passo 12), comparado com o "antes": mudaram a data, o hash do
  `nginx -T`, o `server_name` `printcost.nativcode.com.br`, o certificado novo, a
  memória, a contagem de dias de um certificado existente (41 → 40, mesma data de
  vencimento) e os reinícios do `nativcode-site-api` no pm2 (8 → 9: o merge do PR #30
  republicou o `site-api`). Nenhuma outra diferença.

SC-016 atendido: a unidade foi publicada e revertida sem republicar nem afetar as outras,
com smoke test em produção. SC-017: registro sem IP.

Achado (fora do PrintCost): o teste `us4-celular.spec.ts` › "polyfill do Popover › é
baixado…" do site falhou de vez em quando no CI (PR #30 e run `48379009446`). Ele espera
o `networkidle`, e o polyfill só é baixado depois que o JavaScript roda; com a CPU
disputada, o download começa tarde. Correção proposta à parte (branch `chore/`).

**Passo 2 (DNS) — criado pelo responsável; conferido pelo agente (2026-12-09)**. Zona
pela API da Hostinger (MCP, só leitura, `dns_records_list`) e resolução pública com
`dig`, com o IPv4 omitido:

```text
zona nativcode.com.br: printcost  A  <IPv4 do VPS>  ttl 14400   # o mesmo de orcapro, reciboja, precifica e @
zona nativcode.com.br: nenhum AAAA (nem para printcost)
$ dig +short printcost.nativcode.com.br A      → <IPv4 do VPS>  (igual ao de orcapro.nativcode.com.br)
$ dig +short printcost.nativcode.com.br AAAA   → (vazio)
```

## Phase 12: Site institucional

### T066 — Card do PrintCost no site (2026-12-09)

Feito depois de T064 e T065 registrados (FR-028). Mudanças em `apps/site/web`:

- `src/content/produtos.ts`: entrada `printcost` como em research §23: nome "PrintCost",
  categoria "Impressão 3D", descrição e benefício **propostos** (aguardam a aprovação do
  responsável em T067), `BusinessApplication`, `https://printcost.nativcode.com.br` (a
  mesma URL de `metadados.ts` e do smoke), cor `#0f766e`, `situacao` `disponivel`.
  `IconeProduto` ganhou `"impressora-3d"`.
- `src/components/icons.tsx` e `product-card.tsx`: `Impressora3dIcon` em SVG inline com
  `aria-hidden`, no padrão dos outros ícones (pórtico, bico sobre a mesa, peça em
  camadas). Branco sobre `#0f766e` dá cerca de 5,5:1, acima do mínimo de 3:1 para ícones
  (Modern Web Guidance, `icons`).
- Testes para quatro produtos: `derive.test.ts` (ordem, dados de FR-028, `makesOffer`),
  `render.test.tsx` (card completo do PrintCost), `e2e/us2-produtos.spec.ts` (card e o
  novo teste "o card e o rodapé levam ao PrintCost"), `e2e/seo.spec.ts` (JSON-LD com
  quatro ofertas) e o comentário de `e2e/us3-acessar.spec.ts` ("sem cadastro").

Verificação (Node 24.23.0):

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/site-web
@nativcode/site-web:test:  Test Files  5 passed (5)
@nativcode/site-web:test:       Tests  53 passed (53)
@nativcode/site-web:build: csp-estatica: 8 páginas, 9 hashes
 Tasks:    4 successful, 4 total

$ pnpm exec turbo run test:e2e --filter=@nativcode/site-web
  13 skipped
  209 passed (26.0s)
 Tasks:    2 successful, 2 total
```

Os 13 skipped são os mesmos de antes (spec 007: 207 passed, 13 skipped): testes que só
valem em um dos projetos. Os 2 testes a mais são os do PrintCost em `us2-produtos.spec.ts`,
um por projeto.

Fica para T067 (responsável): aprovar a descrição, o benefício e o ícone do card, fazer
o merge e conferir a publicação do `site` e o link em produção (SC-018).

### T067 — Pré-verificação pelo agente (2026-12-09)

Não substitui a aprovação do responsável; T067 continua aberta. Alvo: o `out/` do build
de T066 servido por `e2e/serve-static.mjs 4174` (local, sem gzip), aberto no Chrome pelo
MCP `chrome-devtools`.

- **Card**: textos, categoria "Impressão 3D", selo "Gratuito", cor `rgb(15, 118, 110)`
  (`#0f766e`), `data-icone="impressora-3d"`, link `https://printcost.nativcode.com.br/`
  com `aria-label` "Acessar PrintCost, site externo" e sem `target`.
- **Rodapé**: link "PrintCost" → `https://printcost.nativcode.com.br`, depois do OrçaPro.
- **JSON-LD**: `makesOffer` com Precifica, ReciboJá, OrçaPro e PrintCost.
- **Larguras**: 1440 px claro, 390 px escuro e 320 px claro, sem rolagem horizontal.
  Console sem mensagens; rede só com recursos do próprio site (HTML, CSS, JS, fonte,
  ícone).
- **Ícone**: a 4× de zoom, lê-se o pórtico, o bico e a peça em camadas. A 20 px fica
  legível, mas pode passar por uma caixa genérica: decidir na aprovação.

**Achado (layout, decisão do responsável)**: a 1440 px a grade de produtos fica com três
cards na primeira linha e o PrintCost sozinho na segunda, mais largo (448 px contra 352
px). É o comportamento descrito em `products.tsx` (`flex-wrap`, cada card cresce de 18rem
até 28rem), que com um produto só serve para não deixar colunas vazias; com quatro, o
último card cresce até o máximo. Não foi mudado em T066. Caminhos possíveis: manter;
grade `repeat(auto-fill, minmax(18rem, 1fr))` (larguras iguais, uma vaga vazia na segunda
linha); ou duas colunas no computador (2 + 2). Mudar o layout do site passa pela spec do
site.

### T066a — Seção de produtos em carrossel (2026-12-09)

Pedido do responsável depois da pré-verificação de T067 ("não gostei de colocar embaixo";
3 cards por vez). Emenda registrada antes do código em research §23 e na spec 003
(`contracts/ui.md`, "Produtos"). Guias aplicados: Modern Web Guidance `carousel` e `icons`;
`gemini-frontend-design` (tokens existentes, transição curta, `prefers-reduced-motion`).

- `src/components/carrossel.tsx` (novo, componente cliente, sem dependência nova): faixa
  com rolagem nativa e scroll snap (`snap-x snap-mandatory`, `overscroll-x-contain`,
  rolagem suave só sem redução de movimento); 3 cards por vez a partir de `lg`, 2 a partir
  de `sm`, 1 no celular com a borda do próximo à vista. Botões "Produtos anteriores" e
  "Próximos produtos" antes da faixa, desativados nas pontas (navegação finita, research
  §23), com o foco passando ao outro botão; um marcador por página ("Página N de M",
  ativo com `aria-current` e mais largo, não só pela cor), alvos de 44 × 44 px (NFR-007);
  status educado anunciando "Produtos 2 a 4 de 4" / "Produto 4 de 4" quando a rolagem
  termina (`scrollend`, com espera em `scroll` sem ele). Cada card num grupo "slide"
  "N de 4"; a seção tem `aria-roledescription="carrossel"`. Controles e marcadores somem
  quando não há o que rolar.
- `products.tsx` usa o carrossel no lugar da grade; `icons.tsx` ganhou as setas.
- Testes: `render.test.tsx` (slides com a posição, botões antes dos cards, "anterior"
  desativado no início, status; um produto só sem controles) e `e2e/carrossel.spec.ts`
  (computador: 3 por vez, Enter no próximo mostra 2–4, status, foco no anterior, volta;
  celular: marcador 4 leva ao PrintCost, anterior leva ao OrçaPro; axe nos dois).

Achados corrigidos na própria tarefa: o `px-5` da base do `buttonVariants` vencia o
`px-0` (ícone com 2 px; resolvido com `cn`); o foco não passava ao botão desativado na
mesma renderização (movido para depois dela); marcadores de 24 px reprovavam o teste de
alvos de 44 px.

Verificação (Node 24.23.0):

```text
$ pnpm exec turbo run lint typecheck test build --filter=@nativcode/site-web
@nativcode/site-web:test:       Tests  55 passed (55)
 Tasks:    4 successful, 4 total

$ pnpm exec turbo run test:e2e --filter=@nativcode/site-web
  15 skipped
  211 passed (25.9s)
 Tasks:    2 successful, 2 total
```

Os 2 skipped a mais são os testes do carrossel, cada um válido em um só projeto.
Conferido no Chrome (MCP `chrome-devtools`, build local): 1440 px claro (3 cards, próximo
→ 2–4, marcador 2 ativo) e 390 px escuro (1 card com a borda do próximo, 4 marcadores),
sem rolagem horizontal da página.

### T067 — Aprovação do conteúdo (2026-12-09); publicação pendente

O responsável aprovou no chat, depois de ver o build local, a descrição, o benefício e o
ícone do card do PrintCost e o carrossel de T066a ("pode marcar o T067"). A tarefa
**continua aberta**: faltam o merge e a conferência em produção (SC-018). Na data deste
registro, as mudanças de T066 e T066a ainda não tinham commit, e `https://nativcode.com.br/`
não tinha o link do PrintCost nem o carrossel. Falta registrar: o run da `main` com a
unidade `site` publicada e o smoke ok, as demais unidades "sem mudança", e o card e o
link do PrintCost funcionando em produção.

## Final Phase: Polish & Cross-Cutting Concerns

### T068 — Documentação (2026-12-09)

- `README.md` da raiz: PrintCost na tabela de aplicações, na lista de pacotes que
  declaram as tarefas, nos comandos de E2E e na estrutura; "seis unidades no mesmo VPS"
  na seção "Publicação".
- `CLAUDE.md`: já tinha a estrutura com `apps/printcost/web`, os comandos do PrintCost,
  a porta 4177 e o `visitas.sh printcost` (T062); sem mudança.
- `apps/printcost/web/README.md`: seção "Um único teste" (Vitest por arquivo e por nome,
  Playwright por arquivo e projeto, servidor estático na porta 4177) e "Limitações"
  (FDM/FFF com um material, "Fora do escopo" da spec, formato dos números e limites de
  FR-020, o que é e o que não é lembrado, cópia manual sem permissão, verificação só no
  Chromium até T071).

### T070 — Verificação completa (2026-12-09)

Node 24.23.0, pnpm 11.25.0, árvore no commit `36c352b` mais a documentação de T068.

```text
$ pnpm lint && pnpm typecheck && pnpm test && pnpm build      # exit=0
lint: Tasks: 7 successful, 7 total (antes, check-boundaries sem violação)
typecheck: Tasks: 7 successful, 7 total
test: check-boundaries  tests 14 · pass 14 · fail 0
      infra/**          tests 245 · pass 245 · fail 0
      precifica-web 177 · reciboja-web 251 · orcapro-web 359 · printcost-web 177
      site-web 55 · site-api 83 · shared-csp-estatica 18   (todos passed)
      Tasks: 7 successful, 7 total
build: Tasks: 5 successful, 5 total
      csp-estatica: precifica 3 páginas/4 hashes · reciboja 6/7 · orcapro 6/7
                    printcost 7/8 · site 8/9

$ pnpm format:check
[warn] specs/006-reciboja-mvp/validation.md
```

O único aviso é o arquivo da spec 006, desalinhado também na `main`; a correção está na
branch `chore/formatacao-validation-006` (fora do escopo desta spec). Nenhum arquivo da
spec 008 nem de `apps/` aparece.

```text
$ pnpm audit --prod --audit-level high
No known vulnerabilities found

$ pnpm exec turbo run build --filter=@nativcode/printcost-web...      # SC-013
• Packages in scope: @nativcode/eslint-config, @nativcode/printcost-web,
  @nativcode/shared-csp-estatica, @nativcode/typescript-config
• Running build in 4 packages
Tasks: 1 successful, 1 total
```

Só o PrintCost e as três dependências `workspace:` (SC-013).

JS inicial do PrintCost (mesmo método da T030: gzip nível 9 dos `<script src>` de
`out/index.html`): 8 scripts, 647,6 KB brutos, **198,4 KB gzip** (+ 3,7 KB inline). Dentro
da meta de 200 KB, mas com 1,6 KB de folga; na última medição registrada (fase 10) eram
192,3 KB, antes das páginas de texto e dos ajustes da fase 10b.

E2E, um app por vez (para o teste de desempenho do PrintCost não disputar CPU):

| App       | Resultado                        |
| --------- | -------------------------------- |
| Precifica | 130 passed (11,8 s)              |
| ReciboJá  | 184 passed, 6 skipped (22,6 s)   |
| OrçaPro   | 386 passed, 10 skipped (1,3 min) |
| PrintCost | 397 passed, 5 skipped (54,6 s)   |
| Site      | 211 passed, 15 skipped (28,7 s)  |

Os skipped são os `test.skip` por projeto já registrados (ReciboJá 6 e OrçaPro 10 na
spec 007; PrintCost 5 na fase 10b; site 15 em T066a).

**Achado (todas as unidades, fora do escopo desta spec)**: em produção, o Nginx comprime
o HTML (`Content-Encoding: gzip` em `/`), mas **nenhum JavaScript nem CSS**: 0 de 8 JS no
site, 0/7 no Precifica, 0/9 no ReciboJá, 0/10 no OrçaPro e 0/8 no PrintCost
(`GET` com `Accept-Encoding: gzip`, 2026-12-09). É a pendência aberta na T055. O
comportamento é o de `gzip on` com o `gzip_types` padrão do Nginx (só `text/html`); o
`nginx.conf` do servidor não foi aberto. Nenhum arquivo de `infra/nginx/` acrescenta
`gzip_types`. No Lighthouse da T055 o LCP no celular
foi de 4,5 s sem compressão e 2,2 s com gzip (meta 2,5 s): **o critério de LCP não é
atendido em produção enquanto isso não mudar**. Correção proposta à parte (branch
`chore/`): `gzip_types` para JS, CSS, SVG e JSON nos arquivos de `infra/nginx/`, aplicada
no servidor pelo responsável (a CI nunca aplica `infra/`). O CLAUDE.md diz que "o Nginx de
produção usa gzip", o que só vale para o HTML.

### T072 — Cobertura da spec (2026-12-09)

Revisão de cada FR, NFR, RN, UX e SC contra os testes (citados pelo arquivo) e as
evidências deste arquivo. Os testes do app ficam em `apps/printcost/web/` (`src/domain/*.test.ts`
e `e2e/*.spec.ts`); os de publicação, em `infra/`. Os números da última execução estão em
T070.

**Requisitos funcionais**

| ID     | Cobertura                                                                                                                 |
| ------ | ------------------------------------------------------------------------------------------------------------------------- |
| FR-001 | `us1-custo` (cenário 1), `entrada.test` (E1–E15), `calcular.test` (C1, C8)                                                |
| FR-002 | `us1-custo` (cenário 3, C5), `calcular.test` (C5–C7, garantias 8 e 9)                                                     |
| FR-003 | `us1-custo` (cenários 2, 4 e 5), `calcular.test` (C4, C11)                                                                |
| FR-004 | `us3-avancados` (cenários 1–4, C6, C12), `calcular.test` (garantia 7)                                                     |
| FR-005 | `us3-avancados` (cenário 5), `calcular.test` ("adicionais inválidos bloqueiam o total")                                   |
| FR-006 | `calcular.test` (C1–C13, teste combinatório de 20.000 combinações), `us1-custo` (cenário 6)                               |
| FR-007 | `us2-preco` (cenários 2 e 3), `calcular.test` (C2, C3)                                                                    |
| FR-008 | `us2-preco` (cenário 4), `calcular.test` (garantia 6)                                                                     |
| FR-009 | `us2-preco` (cenários 1, 5 e 6), `calcular.test` (C1, C9, garantias 4 e 5)                                                |
| FR-010 | `us2-preco` (cenários 1 e 6), `calcular.test` (C1, C5, C7)                                                                |
| FR-011 | `us1-custo` (cenário 1, "sem botão de calcular"); `desempenho.spec` (tempo entre tecla e resultado)                       |
| FR-012 | `us1-custo` e `us3-avancados` (composição), `calcular.test` (garantias 1 e 11)                                            |
| FR-013 | `us5-copiar` (cenários 1–5), `resumo.test`                                                                                |
| FR-014 | `us4-configuracoes` (cenário 3, "Nova impressão")                                                                         |
| FR-015 | `us4-configuracoes`, `configuracoes.test`, `privacidade` ("sem lembrar, o armazenamento fica vazio")                      |
| FR-016 | `us6-exemplo` (cenários 1–4), `exemplo.test`                                                                              |
| FR-017 | `entrada.test` (códigos de erro na ordem), E2E das histórias (mensagens junto ao campo)                                   |
| FR-018 | `calcular.test` ("prioridade FR-018"), `us1-custo` (cenários 4 e 5)                                                       |
| FR-019 | `dica.spec` (ajuda fechada, toque, teclado e Esc)                                                                         |
| FR-020 | `entrada.test` ("limites por campo em ±1 na última casa"), `calcular.test` (garantia 5)                                   |
| FR-021 | `paginas.spec` (três páginas de texto, rodapé, perguntas, 404)                                                            |
| FR-022 | `tema.spec` (seis testes, inclusive armazenamento bloqueado e primeira pintura)                                           |
| FR-023 | `infra/ci/workflow.test.mjs`, `smoke.test.mjs`, `infra/servidor/publicar.test.mjs`; produção em T064                      |
| FR-024 | `infra/servidor/visitas.test.mjs`; `privacidade.spec` (só o sinal e arquivos do build, nenhum terceiro); produção em T065 |
| FR-025 | `visitas.test.mjs` (coluna `calculos`, sem robôs, só `GET` 204); `privacidade.spec` (sinal uma vez, nunca no exemplo)     |
| FR-026 | `visitas.test.mjs` (`log_format` sem `$remote_addr`, referer, user agent nem consulta); produção em T065 (0 IPv4, 0 `?`)  |
| FR-027 | Preparação do servidor e DNS registrados em T063                                                                          |
| FR-028 | T066, T066a; **pendente** a conferência em produção (T067)                                                                |
| FR-029 | `workflow.test.mjs`, `visitas.test.mjs` e `publicar.test.mjs` com a unidade nos mesmos scripts; nenhuma dependência nova  |

**Requisitos não funcionais**

| ID      | Cobertura                                                                                                                    |
| ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| NFR-001 | `desempenho.spec` (máx. 4,9 ms com CPU 4×). LCP 2,2 s com gzip (T055); **em produção sem gzip de JS e CSS** (achado de T070) |
| NFR-002 | `privacidade.spec` (rede e armazenamento no fluxo completo), `sinal.test`                                                    |
| NFR-003 | `csp.spec`, `privacidade.spec` ("`<script>` digitado não vira HTML"), `configuracoes.test` (`__proto__`), audit em T070      |
| NFR-004 | Domínio em `src/domain` sem React, testado em ambiente Node (9 arquivos, 177 testes)                                         |
| NFR-005 | Só Chromium (E2E nos três projetos); Safari, Firefox, Android e iOS **pendentes** (T071)                                     |
| NFR-006 | `paginas.spec` (títulos, descrições, canônica, Open Graph, JSON-LD, termos)                                                  |
| NFR-007 | SC-013 em T070 (`--filter` só com o app e três dependências); publicação e rollback isolados em T064 e T065                  |
| NFR-008 | axe em todos os E2E (WCAG 2.2 AA), ordem de foco em `us7-dispositivos`; revisão com leitor de tela **pendente** (T071)       |

**Regras de negócio**: RN-001 (`formatar.test`, igual ao `Intl` pt-BR), RN-002 e RN-003
(`entrada.test`, E1–E15, "o texto nunca é reescrito"), RN-004 a RN-006 (`entrada.test`,
"zero onde se exige > 0", horas e minutos inteiros; `calcular.test`, garantias 7 e 8),
RN-007 e RN-008 (`fracao.test`, `calcular.test` C5 e "teto ao centavo"), RN-009
(`calcular.test` C4, C11, C12; `us1-custo` cenários 4 e 5), RN-010 (`dica.spec`; textos
aprovados em T051) e RN-011 (`calcular.test` C10, C13 e garantia 4).

**Experiência**: UX-001 e UX-002 (`us3-avancados` cenário 1: seções
recolhidas na abertura; `us1-custo`: o cálculo básico sem abri-las), UX-003
(destaque de custo, preço e lucro por rótulo e posição: revisão visual aprovada em T054;
sem teste automático), UX-004 (`us7-dispositivos`: 320 px, teclado numérico com
separador decimal, alvos), UX-005 (`dica.spec`), UX-006 (revisão T054 contra a referência
e as "Diferenças deliberadas") e UX-007 (= NFR-008).

**Critérios de sucesso**

| ID     | Situação                                                                                            |
| ------ | --------------------------------------------------------------------------------------------------- |
| SC-001 | **Pendente**: só vale com teste com pessoas (T071)                                                  |
| SC-002 | `privacidade.spec`, `inicial.spec`: nenhuma tela antes da calculadora, nenhum dado pessoal          |
| SC-003 | `calcular.test` (C1–C13) e `entrada.test` (E1–E15)                                                  |
| SC-004 | `calcular.test` (teste combinatório, garantias 3 e 10), `entrada.test`, E2E de entradas inválidas   |
| SC-005 | `us7-dispositivos` (320 px a 1440 px sem rolagem horizontal; ordem de foco e uso só com teclado)    |
| SC-006 | `desempenho.spec` (CPU 4×); no celular real de referência, **pendente** (T071)                      |
| SC-007 | `privacidade.spec` (só o sinal, `connect-src 'self'` em `csp.spec`)                                 |
| SC-008 | **Pendente**: teste com pessoas (T071)                                                              |
| SC-009 | `us1-custo` (cenários 4–6), `us5-copiar` (cenário 3), `calcular.test` (C2, C4, C11, C12)            |
| SC-010 | `us4-configuracoes` (cenário 2, recarregar; cenário 3, "Nova impressão")                            |
| SC-011 | `privacidade.spec` ("sem lembrar, o armazenamento fica vazio"), `us4-configuracoes`, `us6-exemplo`  |
| SC-012 | Parte automática: axe em todos os E2E. Parte manual (teclado e leitor de tela): **pendente** (T071) |
| SC-013 | T070                                                                                                |
| SC-014 | Conferido abaixo                                                                                    |
| SC-015 | `tema.spec` (sem piscar ao recarregar) e axe nos dois temas                                         |
| SC-016 | T064 e T065                                                                                         |
| SC-017 | T065 (`visitas.sh printcost`, registro sem IP)                                                      |
| SC-018 | **Pendente**: T067 (merge e conferência do card em produção)                                        |

**"Fora do escopo" (SC-014)**, conferido item a item no código (`apps/printcost/web/src`,
sem testes), nas dependências e nas páginas:

- Dependências do app: `next`, `react`, `react-dom`, `class-variance-authority`, `clsx`,
  `tailwind-merge`. Nenhuma de autenticação, banco, PDF, analytics, i18n ou importação.
- Cadastro, autenticação e login: nenhuma ocorrência; "cadastro" só em "Gratuito. Sem
  cadastro." no cabeçalho e no texto de SEO.
- Banco remoto, backend dedicado, sincronização e histórico: nenhuma API; o único `fetch`
  é o sinal `/uso/calculo` (ADR 0011, decisão 4); nenhum `indexedDB` nem histórico; o
  `localStorage` guarda só o tema e, com a opção, as configurações.
- Importação de STL, 3MF ou G-code: nenhum `input type="file"` nem referência.
- Exportação em PDF: nenhuma biblioteca nem referência.
- Resina, múltiplos materiais, múltiplas impressoras, estoque, clientes, pedidos e
  relatórios: nenhum campo nem texto; um material e uma impressora por cálculo.
- Analytics de terceiros: nenhum script; `privacidade.spec` confirma que a página só pede
  arquivos do próprio build e o sinal.
- Assinaturas, planos pagos, marketplaces, IA, aplicativo nativo, blog, internacionalização
  e outras moedas: nada; a única moeda é BRL (`formatar.ts` e o JSON-LD).

Nenhuma funcionalidade a mais encontrada. **Pendências da spec** que não dependem de
código: SC-001, SC-008, a parte manual de SC-012, SC-006 e NFR-005 em aparelhos reais
(T071); SC-018 (T067); e o LCP em produção, que depende do `gzip_types` no Nginx (achado
de T070).

### T067 — Merge e conferência em produção (2026-12-09)

Merge autorizado pelo responsável depois do CI verde; conteúdo do card e carrossel já
aprovados (registro anterior de T067).

- PR #34: `checagens`, `escolher-e2e`, `e2e (site)`, `e2e (printcost)` e `verificar` com
  `success`. Merge `07cd9a8`.
- Run `48425233810` (push na `main`), todos os jobs com `success`:
  - `publicar-site`: `sim: site: apps/site/web/e2e/carrossel.spec.ts mudou`,
    `ativar: no ar`, `smoke site: ok`.
  - `publicar-printcost`: `sim: printcost: apps/printcost/web/README.md mudou`,
    `smoke printcost: ok` (o README de T068 fica na pasta da unidade; a descrição do PR
    previa só o `site`).
  - `publicar-precifica`, `publicar-site-api`, `publicar-orcapro`, `publicar-reciboja`:
    `não: … sem mudança desde 614386d`.
- Produção (`https://nativcode.com.br/`, HTML sem cache): card `printcost` com o ícone
  `impressora-3d` e o link `https://printcost.nativcode.com.br` com nome "Acessar
  PrintCost, site externo"; seção com `aria-roledescription="carrossel"` e slides "1 de 4"
  a "4 de 4"; link "PrintCost" no rodapé; JSON-LD com Precifica, ReciboJá, OrçaPro e
  PrintCost. O destino do link responde 200 `text/html`.
- Chrome (MCP `chrome-devtools`, 1440 px, cache desativado): o botão "Próximos produtos"
  mostra ReciboJá, OrçaPro e PrintCost, o status diz "Produtos 2 a 4 de 4" e o botão se
  desativa; console sem mensagens (nenhuma violação de CSP com o componente novo).

SC-018 atendido.

### T071 — Verificações manuais do responsável (2026-12-09, parcial)

Relato do responsável no chat: testou no **Firefox** e no **celular**, com resultado
satisfatório; a página responde bem. Sem números nem lista de problemas: nenhum problema
relatado. O modelo e o sistema do celular (Android ou iOS) não foram informados.

Continua **pendente**, com a T071 aberta:

- leitor de tela (parte manual de SC-012 e NFR-008);
- Safari, e o outro sistema de celular (Android ou iOS), com teclado decimal, copiar,
  lembrar e tema;
- Lighthouse e INP em modo timespan; atualização ≤ 100 ms no celular de referência
  (SC-006);
- usabilidade com pelo menos 5 pessoas (SC-001, SC-008).

### T071 — Fechada pelo responsável (2026-12-09)

O responsável marcou a T071 como concluída depois do teste no Firefox e no celular
(registro acima). Os itens abaixo **não foram executados** e ficam como risco aceito por
decisão dele, sem evidência neste arquivo:

- leitor de tela (parte manual de SC-012 e NFR-008); a parte automática (axe em todos os
  E2E, WCAG 2.2 AA) passou;
- Safari e o outro sistema de celular; os E2E cobrem só o Chromium;
- Lighthouse e INP em timespan, e a atualização no celular de referência (SC-006): há só
  a medição com CPU 4× no Chromium (máx. 4,9 ms) e o Lighthouse da T055;
- usabilidade com pelo menos 5 pessoas: **SC-001 e SC-008 continuam não atendidos**, já
  que a própria spec diz que só valem com teste com pessoas.

### T073 — Definition of Done da Constitution (2026-12-09)

Marcada pelo responsável. Cada item da Definition of Done contra as evidências deste
arquivo:

| Item                                                   | Situação                                                                                                                  |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Dor principal resolvida e critérios de aceitação       | Atendido, exceto SC-001 e SC-008 (dependem de teste com pessoas, não feito; T071)                                         |
| Escopo mínimo e dependências justificadas              | Atendido: "Fora do escopo" conferido (T072); nenhuma dependência nova (ADR 0011, decisão 1)                               |
| Identidade própria; fluxo responsivo e acessível       | Atendido com ressalva: revisão visual T054; axe e 320–1440 px nos E2E; sem leitor de tela (T071)                          |
| Regras críticas e casos limite testados                | Atendido: C1–C13, E1–E15, teste combinatório, 397 E2E (T070, T072)                                                        |
| Lint, typecheck, testes e build                        | Atendido (T070)                                                                                                           |
| Controles de segurança; riscos bloqueadores            | Atendido: CSP com hashes, nada do usuário vira HTML, armazenamento tratado como não confiável, audit sem vulnerabilidades |
| Dados, credenciais e dependências isolados             | Atendido: sem backend nem credenciais; chaves `printcost-*` só no navegador; fronteiras entre produtos sem violação       |
| ADRs e instruções de execução e deploy                 | Atendido: ADR 0011 com evidências (T069), READMEs (T068), `infra/README.md` (T062)                                        |
| Publicação e rollback independentes                    | Atendido (T064, T065; SC-016)                                                                                             |
| Métricas mínimas e hipótese comercial, com privacidade | Atendido: visitas e cálculos por dia sem IP (`visitas.sh printcost`, SC-017); hipótese comercial na spec                  |
| Smoke test em produção depois da publicação            | Atendido (T064, T065, T067)                                                                                               |

Ressalvas que não impedem o fechamento, por decisão do responsável: SC-001, SC-008 e as
verificações manuais não feitas (T071); o LCP em produção, que depende da compressão de
JS e CSS no Nginx (achado de T070, correção à parte).
