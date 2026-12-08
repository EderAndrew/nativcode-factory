# OrçaPro (web)

Gerador gratuito de orçamentos profissionais em PDF, sem cadastro. A pessoa preenche
fornecedor, cliente, itens, desconto, despesas e condições; a prévia A4 paginada aparece
na hora, e o orçamento sai em PDF, pela impressão do navegador ou num arquivo JSON que
pode ser reaberto depois. Tudo acontece no navegador: nenhum dado do orçamento é enviado
nem guardado, e só a preferência de tema fica no `localStorage`.

- Especificação, plano e evidências: [`specs/007-orcapro-mvp/`](../../../specs/007-orcapro-mvp/)
- Arquitetura: [ADR 0010](../../../docs/adr/0010-orcapro-architecture.md) (nível A,
  exportação estática, modelo único paginado, PDF com jsPDF carregado sob demanda)

## Como rodar

Pré-requisitos da raiz: Node 24 (`nvm use`), pnpm 11.25.0 e `pnpm install --frozen-lockfile`.
Os comandos abaixo rodam na raiz do repositório.

| Comando                                                                         | O que faz                                                          |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `pnpm --filter @nativcode/orcapro-web dev`                                      | Servidor de desenvolvimento em `http://localhost:3000`             |
| `pnpm --filter @nativcode/orcapro-web build`                                    | Exportação estática em `apps/orcapro/web/out/`, com a CSP gravada  |
| `pnpm --filter @nativcode/orcapro-web test`                                     | Domínio, paginação, arquivo e PDF (Vitest, ambiente Node)          |
| `pnpm exec turbo run test:e2e --filter=@nativcode/orcapro-web`                  | E2E (Playwright + axe) no build estático, porta 4176; faz o build  |
| `pnpm --filter @nativcode/orcapro-web evidencias`                               | Capturas e PDFs de evidência (sob demanda; exige o build)          |
| `pnpm --filter @nativcode/orcapro-web metricas`                                 | Regenera `src/domain/metricas-inter.ts` a partir das fontes do PDF |
| `pnpm exec turbo run lint typecheck test build --filter=@nativcode/orcapro-web` | Verificação completa do pacote                                     |

Antes do primeiro E2E, instale o Chromium (baixa do CDN do Playwright):

```sh
pnpm --filter @nativcode/orcapro-web exec playwright install chromium
```

`test:e2e` **não** roda no `pnpm test` da raiz: ele exige o build e um navegador. Os E2E
rodam em três projetos: `celular` (320 × 640, toque), `celular-390` (390 × 844, toque) e
`computador` (1440 × 900). O projeto `evidencias` fica fora do `test:e2e`.

Para abrir o build como em produção (a CSP só vale no `out/`, não no `next dev`):

```sh
pnpm --filter @nativcode/orcapro-web build
cd apps/orcapro/web && node e2e/serve-static.mjs 4176   # http://localhost:4176
```

## Fontes

- Página: `src/app/fonts/InterVariable.woff2` (Inter, SIL OFL 1.1, `OFL.txt` ao lado).
- PDF: `public/fontes/Inter-Regular.ttf` e `Inter-SemiBold.ttf`, o mesmo subconjunto
  Latin do ReciboJá (SHA-256 em `specs/007-orcapro-mvp/validation.md`, T006).
- Métricas: `src/domain/metricas-inter.ts` é gerado por `scripts/gerar-metricas.mjs`
  (larguras do próprio jsPDF). Se as fontes do PDF mudarem, rode `metricas` de novo; o
  teste `metricas-inter.test.ts` falha enquanto a tabela estiver desatualizada.
