# Quickstart — 008 PrintCost MVP

Guia de validação. Regras e textos estão em [spec.md](spec.md) e [contracts/](contracts/);
aqui ficam só os comandos e o que conferir.

## 1. Pré-requisitos

```sh
nvm use                                   # Node 24
pnpm install --frozen-lockfile            # nenhuma dependência nova (research §2)
pnpm --filter @nativcode/precifica-web exec playwright install chromium   # uma vez
```

## 2. Verificação do app

```sh
pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web
pnpm --filter @nativcode/printcost-web exec vitest run src/domain/calcular.test.ts -t "C1"
pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web     # build + E2E, porta 4177
pnpm --filter @nativcode/printcost-web exec playwright test e2e/privacidade.spec.ts --project=celular
```

Esperado: cenários C1–C13 e E1–E15 aprovados (SC-003); E2E nos projetos `celular`
(320 px), `celular-390` e `computador`, com axe sem violações nos dois temas (SC-012,
SC-015).

## 3. Roteiro manual (build servido em `out/`)

1. Página recém-aberta: orientação para material, nada de R$ 0,00, desgaste desmarcado,
   "03 Custos avançados" e "Taxas comerciais" fechadas.
2. "Ver um exemplo": valores do C1 e o aviso; resultado R$ 16,25 / R$ 27,09 / R$ 2,71 /
   R$ 8,13 / 30,01%.
3. Apagar a margem: custo continua, preço some com a orientação (C2).
4. "Nova impressão": aviso some, campos vazios (ou configurações lembradas).
5. Digitar `1.000` no peso do rolo: mensagem de milhar ao sair do campo (E4).
6. Potência sem tarifa: "Energia não considerada: falta a tarifa" (C11).
7. Marcar "Lembrar configurações", preencher, recarregar: configurações voltam; dados da
   peça vazios (User Story 4).
8. "Copiar resultado" e colar num editor: texto de contracts/ui.md.
9. Trocar o tema e recarregar: sem piscar o outro tema (SC-015).
10. 320 px: sem rolagem horizontal; só teclado: tudo alcançável com foco visível.
11. DevTools → Rede: depois do carregamento, só `GET /uso/calculo` (uma vez, sem
    consulta nem corpo) ao primeiro custo > 0; nenhum com o exemplo ativo (SC-007).
12. DevTools → Aplicação: só `printcost-tema` e, com a opção, `printcost-configuracoes`
    (SC-011).

## 4. Infra

```sh
node --test "infra/**/*.test.mjs"
shellcheck infra/servidor/visitas.sh
pnpm --filter @nativcode/printcost-web build
node infra/ci/empacotar.mjs printcost apps/printcost/web/out /tmp/printcost.tar.gz
```

## 5. Produção (responsável; contracts/publicacao.md)

```sh
node infra/ci/smoke.mjs printcost
sudo bash visitas.sh printcost 7          # data visitas calculos, sem IP
```

Rollback de verificação (`reverter printcost` → `publicar printcost`) e levantamento
antes/depois registrados no `validation.md`; depois, o card no site (FR-028).

## 6. Verificações manuais (responsável)

Leitor de tela (NVDA ou VoiceOver), Safari, Firefox, Android e iOS (teclado decimal,
copiar, lembrar, tema), Lighthouse ≥ 95 e INP em modo timespan, atualização ≤ 100 ms no
celular de referência, usabilidade com ≥ 5 pessoas (SC-001, SC-008). Resultados no
`validation.md`.
