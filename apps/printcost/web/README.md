# PrintCost (web)

Calculadora gratuita de custo e preço de venda de peças impressas em 3D (FDM/FFF), sem
cadastro. A pessoa informa filamento, tempo, energia e, se quiser, desgaste, custos
adicionais, margem e taxas; o custo de produção, o preço sugerido e o lucro aparecem na
hora. Tudo é calculado no navegador; nenhum valor digitado é enviado.

- Especificação, plano e evidências: [`specs/008-printcost-mvp/`](../../../specs/008-printcost-mvp/)
- Arquitetura: [ADR 0011](../../../docs/adr/0011-printcost-architecture.md) (nível A,
  exportação estática, frações exatas, configurações lembradas por opção, sinal anônimo
  de cálculo)

## Como rodar

Pré-requisitos da raiz: Node 24 (`nvm use`), pnpm 11.25.0 e `pnpm install --frozen-lockfile`.
Os comandos abaixo rodam na raiz do repositório.

| Comando                                                                           | O que faz                                                         |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `pnpm --filter @nativcode/printcost-web dev`                                      | Servidor de desenvolvimento em `http://localhost:3000`            |
| `pnpm --filter @nativcode/printcost-web build`                                    | Exportação estática em `apps/printcost/web/out/`, com a CSP       |
| `pnpm --filter @nativcode/printcost-web test`                                     | Domínio (Vitest, ambiente Node)                                   |
| `pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web`                  | E2E (Playwright + axe) no build estático, porta 4177; faz o build |
| `pnpm exec turbo run lint typecheck test build --filter=@nativcode/printcost-web` | Verificação completa do pacote                                    |

A CSP de cada página é gravada pelo `csp-estatica` no build completo; ela não vale para o
`next dev`. Comandos isolados e limitações são completados na fase final (T068).

## Publicação

Publicado em <https://printcost.nativcode.com.br> como a unidade `printcost` da publicação
automática (spec [005](../../../specs/005-production-deploy/spec.md), com a unidade
acrescentada pela spec [008](../../../specs/008-printcost-mvp/spec.md)). Cada push na
`main` que muda esta pasta publica o `out/`, com smoke test e rollback automático se ele
falhar. Preparação do servidor, Nginx, sinal de cálculo (`/uso/calculo`), registro de
visitas e rollback manual: [`infra/README.md`](../../../infra/README.md), seção
"PrintCost".

No CI, o teste de desempenho (`e2e/desempenho.spec.ts`, até 100 ms com CPU 4×) roda num
passo próprio, depois dos E2E dos outros apps: rodando junto com eles, a disputa de CPU
distorce a medição.
