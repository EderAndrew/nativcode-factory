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

### Um único teste

```sh
# Vitest: um arquivo, ou um teste pelo nome
pnpm --filter @nativcode/lucromarket-web exec vitest run src/domain/calcular.test.ts -t "REF"

# Playwright: um arquivo num projeto (celular 320 px, celular-390 ou computador); exige o build
pnpm --filter @nativcode/lucromarket-web build
pnpm --filter @nativcode/lucromarket-web exec playwright test e2e/us4-comparar.spec.ts --project=celular
```

Antes do primeiro E2E: `pnpm --filter @nativcode/precifica-web exec playwright install
chromium` (o mesmo Chromium serve a todos os apps). O build estático pode ser servido à mão
com `node e2e/serve-static.mjs 4178`, dentro desta pasta.

## Limitações

- Uma unidade vendida por cálculo, em reais. Taxas oficiais pré-preenchidas, integração
  com marketplaces, regime tributário automático, histórico, exportação em PDF ou planilha,
  nome livre para os cenários e publicidade em percentual estão fora do escopo (spec 009,
  "Fora do escopo").
- Números sem separador de milhar (`1000`, não `1.000`). Valores de 0 a R$ 1.000.000,00
  com até duas casas; percentuais de taxa até 99,99 e margem desejada até 99,9. Um
  resultado acima do limite não é exibido, e a página explica o motivo.
- O resultado é uma estimativa: cada percentual é arredondado ao centavo, por linha, e as
  regras reais de cada marketplace podem diferir em alguns centavos.
- Nada do que é digitado fica guardado: recarregar a página volta ao exemplo. Só o tema é
  lembrado neste navegador; com o armazenamento bloqueado, o tema volta ao claro a cada
  visita.
- Sem permissão para a área de transferência, "Copiar resultado" mostra o texto para cópia
  manual.
- Verificado só no Chromium (E2E e medições). Leitor de tela, Safari, Firefox, Android e
  iOS reais, e o teste com pessoas, estão pendentes (T072 da spec 009).

## Publicação

Publicado em <https://lucromarket.nativcode.com.br> como a unidade `lucromarket` da
publicação automática (spec [005](../../../specs/005-production-deploy/spec.md), com a
unidade acrescentada pela spec [009](../../../specs/009-lucromarket-mvp/spec.md)). Cada
push na `main` que muda esta pasta publica o `out/`, com smoke test e rollback automático
se ele falhar. Preparação do servidor, Nginx, sinal de cálculo (`/uso/calculo`), registro
de visitas e rollback manual: [`infra/README.md`](../../../infra/README.md), seção
"LucroMarket".

No CI, o teste de desempenho (`e2e/desempenho.spec.ts`) roda num passo próprio, depois
dos E2E dos outros apps: rodando junto com eles, a disputa de CPU distorce a medição.
