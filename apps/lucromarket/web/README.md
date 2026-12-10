# LucroMarket (web)

Calculadora gratuita de lucro para vendedores de marketplace, sem cadastro. A pessoa
informa preço, custo, taxas e despesas e vê na hora o lucro, a margem, o total de despesas
e o preço de equilíbrio; pode também calcular o preço para uma margem desejada e comparar
a mesma venda em até três marketplaces. Tudo é calculado no navegador; nenhum valor
digitado é enviado.

- Especificação, plano e evidências: [`specs/009-lucromarket-mvp/`](../../../specs/009-lucromarket-mvp/)
- Arquitetura: [ADR 0013](../../../docs/adr/0013-lucromarket-architecture.md) (nível A,
  exportação estática, inteiros seguros, taxas por linha, sinal anônimo de cálculo)

## Como rodar

Pré-requisitos da raiz: Node 24 (`nvm use`), pnpm 11.25.0 e `pnpm install --frozen-lockfile`.
Os comandos abaixo rodam na raiz do repositório.

| Comando                                                                             | O que faz                                                         |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `pnpm --filter @nativcode/lucromarket-web dev`                                      | Servidor de desenvolvimento em `http://localhost:3000`            |
| `pnpm --filter @nativcode/lucromarket-web build`                                    | Exportação estática em `apps/lucromarket/web/out/`, com a CSP     |
| `pnpm --filter @nativcode/lucromarket-web test`                                     | Domínio (Vitest, ambiente Node)                                   |
| `pnpm exec turbo run test:e2e --filter=@nativcode/lucromarket-web`                  | E2E (Playwright + axe) no build estático, porta 4178; faz o build |
| `pnpm exec turbo run lint typecheck test build --filter=@nativcode/lucromarket-web` | Verificação completa do pacote                                    |

A CSP de cada página é gravada pelo `csp-estatica` no build completo; ela não vale para o
`next dev`.

Antes do primeiro E2E: `pnpm --filter @nativcode/precifica-web exec playwright install
chromium` (o mesmo Chromium serve a todos os apps).

Este README é completado na fase final (T069).
