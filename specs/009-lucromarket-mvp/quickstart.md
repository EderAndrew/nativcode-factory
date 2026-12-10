# Quickstart — 009 LucroMarket MVP

Roteiro para provar que a feature funciona de ponta a ponta. Os detalhes estão em
[contracts/](contracts/) e no [data-model.md](data-model.md); aqui ficam só os comandos e o
que conferir.

## Pré-requisitos

```sh
nvm use                                   # Node 24
pnpm install --frozen-lockfile
pnpm --filter @nativcode/precifica-web exec playwright install chromium   # uma vez
```

## Domínio

```sh
pnpm --filter @nativcode/lucromarket-web exec vitest run
pnpm --filter @nativcode/lucromarket-web exec vitest run src/domain/calcular.test.ts -t "Cenário C"
```

Esperado: os 15 cenários de cálculo e os 16 de entrada passam; as propriedades de
contracts/dominio.md ("Garantias testadas") passam com a semente fixa.

## Verificação do produto

```sh
pnpm exec turbo run lint typecheck test build --filter=@nativcode/lucromarket-web
pnpm exec turbo run test:e2e --filter=@nativcode/lucromarket-web   # build + E2E (Chromium, porta 4178)
```

## Conferência manual rápida (build estático)

```sh
cd apps/lucromarket/web && node e2e/serve-static.mjs 4178
```

Em `http://localhost:4178/`:

1. A página abre com o exemplo: selo "Exemplo", lucro R$ 28,83, "22,2% de margem",
   preço de equilíbrio R$ 92,95.
2. Alterar o preço para `100` e preencher o Cenário A: lucro R$ 24,00, margem 24,0%,
   equilíbrio R$ 70,37; o selo some.
3. "Que preço cobrar", margem `25`: preço sugerido R$ 101,78.
4. "Comparar marketplaces" com o Cenário E: "Maior lucro: Cenário 1 (Mercado Livre)".
5. "Limpar": tudo vazio, mesmo modo e tema; recarregar volta ao exemplo.
6. DevTools, aba Rede: só `/uso/calculo` (uma vez, depois do passo 2), sem consulta nem
   corpo; console sem erros nem violação de CSP; Application: só `lucromarket-tema`.

As capturas e medições de velocidade seguem `CLAUDE.md` ("Testes de tela e de
velocidade"), registradas como pré-verificação no `validation.md`.

## Infra

```sh
node --test "infra/**/*.test.mjs"
shellcheck infra/servidor/visitas.sh
node infra/ci/empacotar.mjs lucromarket apps/lucromarket/web/out /tmp/lucromarket.tar.gz
```

## Regressão

```sh
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

Os E2E dos demais apps rodam na CI só se afetados (ADR 0012); esta feature não deve
afetá-los, exceto o site no último passo (FR-058).
