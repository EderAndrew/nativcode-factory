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
`next dev`.

### Um único teste

```sh
# Vitest: um arquivo, ou um teste pelo nome
pnpm --filter @nativcode/printcost-web exec vitest run src/domain/calcular.test.ts -t "C1"

# Playwright: um arquivo num projeto (celular 320 px, celular-390 ou computador); exige o build
pnpm --filter @nativcode/printcost-web build
pnpm --filter @nativcode/printcost-web exec playwright test e2e/us5-copiar.spec.ts --project=celular
```

Antes do primeiro E2E: `pnpm --filter @nativcode/precifica-web exec playwright install
chromium` (o mesmo Chromium serve a todos os apps). O build estático pode ser servido à mão
com `node e2e/serve-static.mjs 4177`, dentro desta pasta.

## Limitações

- Só impressão FDM/FFF, com um material por cálculo: resina, materiais com preços
  diferentes, importação de STL, 3MF ou G-code, histórico e PDF estão fora do escopo
  (spec 008, "Fora do escopo").
- Números sem separador de milhar (`1000`, não `1.000`); horas e minutos inteiros, minutos
  de 0 a 59. Há limites máximos para cada campo e para o preço resultante (FR-020).
- Os dados da impressão não ficam guardados: recarregar a página esvazia esses campos. Só
  as configurações voltam, e só com a opção de lembrar ativa, neste navegador. Com o
  armazenamento bloqueado, tudo calcula e a página avisa que não pode lembrar.
- Sem permissão para a área de transferência, "Copiar resultado" mostra o texto para cópia
  manual.
- Verificado só no Chromium (E2E e medições). Leitor de tela, Safari, Firefox, Android e
  iOS reais, e o teste com pessoas, estão pendentes (T071 da spec 008).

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
