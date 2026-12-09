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
  dos campos e os textos provisórios.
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
