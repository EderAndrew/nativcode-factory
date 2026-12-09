# 0012 — E2E em um runner por app e só nos apps afetados

- **Status**: Aceito (2026-12-09, aprovado pelo responsável pela NativCode antes da
  implementação)
- **Data**: 2026-12-09
- **Emenda**: [ADR 0008](0008-production-deploy.md), decisão 1 (o que o `verificar` roda e
  do que a publicação depende). As demais decisões do 0008 não mudam.

## Contexto

O job `verificar` (`.github/workflows/principal.yml`) roda lint, typecheck, testes,
build, os E2E dos cinco apps web e os pacotes num só runner. Os E2E rodam ao mesmo tempo
(`turbo run test:e2e` com cinco filtros), cada um com vários workers do Playwright, e
disputam a CPU da mesma máquina. Com isso, testes sensíveis a tempo passaram a falhar de
vez em quando, sem relação com a mudança testada. Em 2026-12-08 e 2026-12-09:

| Teste                                                      | App       | Causa                                            |
| ---------------------------------------------------------- | --------- | ------------------------------------------------ |
| `desempenho.spec.ts` (atualização ≤ 100 ms com CPU 4×)     | PrintCost | 110–166 ms no CI contra ~5 ms local              |
| `us4-celular.spec.ts` › polyfill do Popover é baixado      | site      | `networkidle` antes do import dinâmico           |
| `servidor.test.ts` › 413 sem ler tudo                      | site-api  | log lido antes de o processo escrevê-lo (Vitest) |
| `us11-tema.spec.ts` › escolha feita em outra aba (storage) | OrçaPro   | `networkidle` como sinal de hidratação           |

Cada caso foi tratado sozinho (passo próprio para o desempenho do PrintCost no PR #30;
esperas explícitas no PR #32), mas o padrão é o mesmo e tende a se repetir a cada app
novo. Cada falha falsa custa uma nova execução do CI e, num push na `main`, atrasa a
publicação de todas as unidades.

Além disso, todo PR roda os E2E de todos os apps, mesmo quando muda só um. A Constitution
(VII) exige que o CI identifique os produtos afetados por mudanças compartilhadas; hoje
isso vale para a publicação (`infra/ci/precisa-publicar.mjs`), não para os E2E.

O repositório é público: os runners padrão do GitHub Actions não consomem minutos pagos.

## Decisão

1. **A verificação vira quatro jobs.** `checagens` (o antigo `verificar` sem E2E: chaves
   versionadas, shellcheck, auditoria, lint, typecheck, testes, build e pacotes);
   `escolher-e2e` (quais apps); `e2e` (matrix por app: `site`, `precifica`, `reciboja`,
   `orcapro`, `printcost`, cada item no seu próprio runner, em paralelo, com
   `fail-fast: false`); e um `verificar` final que junta os três. Nenhum deles lê
   segredos.
2. **O E2E testa o pacote que será publicado.** Cada item da matrix baixa o artefato
   `pacote-<unidade>` gerado pelas `checagens`, confere o SHA-256, extrai em
   `apps/<produto>/web/out` e roda o `test:e2e` do app sobre esse `out/` (sem novo
   build). O site sobe também o `site-api` a partir do código do checkout, como hoje.
3. **O `verificar` continua sendo o check exigido e a dependência da publicação.** Ele
   roda mesmo quando um job anterior falha (`!cancelled()`) e só termina com sucesso se
   `checagens` e `escolher-e2e` tiverem sucesso e o `e2e` tiver sucesso ou tiver sido
   pulado por não haver app afetado. Assim, a regra da `main` (check `verificar`
   obrigatório) e os `needs: verificar` dos jobs de publicação não mudam. O `reverter`
   também não muda.
4. **Só os apps afetados em PR.** `infra/ci/apps-e2e.mjs` monta a matrix chamando o
   `precisa-publicar.mjs`, sem mudança nele, com o merge-base do PR com a `main` no
   lugar da versão no ar: mudança na pasta do app, numa dependência `workspace:` dele,
   nos arquivos da raiz, em `infra/` ou no workflow coloca o app na matrix. O site entra
   também quando o `site-api` muda, porque os E2E do site sobem o serviço. Matrix vazia
   pula o job `e2e`.
5. **No push na `main` e no `workflow_dispatch` (`publicar`), a matrix tem todos os apps.**
   É a última verificação antes de publicar; o custo de tempo ali pesa menos.
6. **O teste de desempenho do PrintCost** continua num passo próprio, com `--workers=1`,
   dentro do item `printcost` da matrix, até haver evidência de que passa junto com os
   outros testes do app. A meta (SC-006 da spec 008) não muda.

## Alternativas

- **Rodar os E2E um app por vez no mesmo runner** (`--concurrency=1`): elimina a disputa
  entre apps, mas o `verificar` passaria de ~10 para ~25 min e a disputa entre workers do
  mesmo app continua.
- **Reduzir os workers do Playwright no CI**: menos disputa, mas mais tempo e o problema
  volta quando o número de apps crescer.
- **Corrigir cada teste sensível a tempo, um a um**: necessário de qualquer forma (esperas
  explícitas são melhores que `networkidle`), mas não trata a causa e não escala.
- **Separar os apps em repositórios próprios**: resolve a disputa, mas desfaz o monorepo
  (ADR 0001), duplica `infra/` e o workflow e exige publicar os pacotes compartilhados.
- **`turbo --affected` para escolher os apps**: seria uma segunda definição de "afetado",
  com regras próprias para arquivos da raiz, que poderia divergir da usada para publicar.
  Uma regra só, já testada, é mais fácil de verificar.
- **Refazer o build em cada item da matrix**: mais simples, mas o E2E testaria um build
  diferente do pacote publicado (a CSP leva hashes gerados no build).

## Justificativa

Cada app ganha uma máquina só para ele, então os tempos medidos nos testes voltam a
refletir o app, não a carga dos outros. O tempo total do CI fica no do app mais lento,
perto do atual. Testar o próprio pacote mantém a garantia de hoje (o pacote sai do mesmo `out/`
que o E2E testou), que se perderia se cada runner refizesse o build. Reaproveitar o `precisa-publicar.mjs` mantém uma
única definição de "afetado" para testar e para publicar.

## Consequências

- Positivas: menos falhas falsas; PRs que mudam um só app rodam um só E2E; o artefato
  testado continua sendo o publicado; um app novo entra na matrix sem aumentar o tempo dos outros.
- Negativas: o workflow fica maior (um job e um passo de cálculo da matrix); cada item da
  matrix repete checkout, `pnpm install` e instalação do Chromium (~1–2 min); mais runners
  ao mesmo tempo; o resultado do PR passa a ter um check por app.
- O que fica mais difícil: a lógica do `verificar` final concentra o estado "pulado" do
  `e2e` (no GitHub Actions, um job que depende de outro pulado também é pulado, a menos
  que a condição trate isso); mudar a verificação exige manter esse job como o único check
  exigido.

## Riscos

1. Um app afetado ficar fora da matrix e uma regressão passar sem E2E.
2. O `verificar` final aceitar um `e2e` pulado por falha anterior: liberar merge ou
   publicação sem E2E.
3. O artefato baixado não ser o mesmo que o `verificar` gerou.
4. Fila de runners em horários de pico, atrasando o CI.

## Controles

1. A regra é a do `precisa-publicar.mjs`, já testada; `apps-e2e.test.mjs` cobre app
   isolado, `site-api`, pacote compartilhado, raiz, `infra/`, workflow e só documentação;
   `workflow.test.mjs` falha se um app com Playwright ficar fora da lista; push na `main`
   roda sempre todos os apps antes de publicar.
2. `workflow.test.mjs` executa o script do `verificar` final com as combinações de
   resultado (sucesso, falha, cancelado, pulado com e sem app afetado); "pulado" só passa
   quando a matrix estava vazia; `actionlint`.
3. Conferência do `.sha256` do pacote antes de extrair (o mesmo arquivo que o servidor
   confere).
4. `timeout-minutes` por item; se a fila virar problema, reduzir a matrix é reversível.

## Forma de verificação

- `node --test "infra/**/*.test.mjs"` com os casos novos (`apps-e2e.test.mjs` e
  `workflow.test.mjs`); `actionlint` sem avisos.
- Um PR que muda só um app mostra um só item de E2E; um PR que muda `packages/shared/*`
  ou o workflow mostra todos.
- Push na `main`: os cinco itens rodam, e só depois os `publicar-*`.
- Acompanhar as próximas execuções: falhas de E2E sem relação com a mudança registradas
  no `validation.md` da spec em curso.

## Implicações de segurança

- **Secrets**: nenhuma mudança. O job `e2e`, como o `verificar`, não usa o ambiente
  `production` nem lê segredos; roda em PR com `permissions: contents: read`.
- **Supply chain**: nenhuma action nova; as mesmas já fixadas por SHA (checkout, setup,
  upload e `download-artifact`, que os jobs de publicação já usam; ADR 0003).
- **Integridade da publicação**: mantida. Hoje o pacote sai do mesmo `out/` que o E2E
  testou; com a matrix, o E2E testa o próprio pacote, em vez de um build refeito.

## Referências

- [Constitution](../../.specify/memory/constitution.md): I, VII; "ADRs e política de
  segurança".
- [ADR 0001](0001-monorepo-turborepo-pnpm.md), [ADR 0003](0003-dependency-and-runtime-management.md),
  [ADR 0008](0008-production-deploy.md), [ADR 0011](0011-printcost-architecture.md).
- Falhas registradas em [validation.md da 008](../../specs/008-printcost-mvp/validation.md);
  PRs #30 e #32.
- GitHub Actions: `jobs.<id>.strategy.matrix`, `jobs.<id>.needs` e `needs.<id>.result`.
