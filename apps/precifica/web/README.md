# Precifica (web)

Calculadora de preço de venda: a partir dos custos de uma unidade, da margem de lucro
desejada e das taxas sobre a venda, mostra o preço sugerido e a composição dele (custo,
taxas, lucro e margem efetiva). Tudo é calculado no navegador. Nenhum valor é enviado ou
guardado, e recarregar a página limpa tudo.

- Especificação, plano e evidências: [`specs/002-precifica-mvp/`](../../../specs/002-precifica-mvp/)
- Arquitetura: [ADR 0005](../../../docs/adr/0005-precifica-architecture.md) (nível A,
  exportação estática)

## Como rodar

Pré-requisitos da raiz: Node 24 (`nvm use`), pnpm 11.25.0 e `pnpm install --frozen-lockfile`.
Os comandos abaixo rodam na raiz do repositório.

| Comando                                                                           | O que faz                                                     |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `pnpm --filter @nativcode/precifica-web dev`                                      | Servidor de desenvolvimento em `http://localhost:3000`        |
| `pnpm --filter @nativcode/precifica-web build`                                    | Exportação estática em `apps/precifica/web/out/`              |
| `pnpm --filter @nativcode/precifica-web test`                                     | Testes do domínio (Vitest, ambiente Node)                     |
| `pnpm exec turbo run test:e2e --filter=@nativcode/precifica-web`                  | E2E (Playwright + axe) no build estático; faz o `build` antes |
| `pnpm exec turbo run lint typecheck test build --filter=@nativcode/precifica-web` | Verificação completa do pacote                                |

Antes do primeiro E2E, instale o Chromium (baixa do CDN do Playwright):

```sh
pnpm --filter @nativcode/precifica-web exec playwright install chromium
```

`test:e2e` **não** roda no `pnpm test` da raiz: ele exige o build e um navegador.

### Um único teste

```sh
# Vitest: um arquivo, opcionalmente filtrado pelo nome do teste
pnpm --filter @nativcode/precifica-web exec vitest run src/domain/copy-text.test.ts -t "Cenário 2"

# Playwright: um arquivo, um teste e um projeto (celular ou computador); rode o build antes
pnpm --filter @nativcode/precifica-web exec playwright test e2e/us5-copiar.spec.ts -g "botão só no estado ok" --project=celular
```

## Telemetria do Next.js

O Next.js coleta telemetria anônima de uso durante o desenvolvimento e o build. Para
desligá-la nesta máquina:

```sh
pnpm --filter @nativcode/precifica-web exec next telemetry disable
```

Ou, só para um comando, `NEXT_TELEMETRY_DISABLED=1`. A página publicada não tem
telemetria nem analytics.

## Build

`next build` com `output: "export"` gera só HTML, CSS e JS em `out/` (`out/index.html` e
`out/_next/static/`). Qualquer hospedagem estática serve esses arquivos; não há servidor
de aplicação. O build também roda o checker de tipos (TypeScript 7 da raiz); erros de tipo
falham o build. Depois do `next build`, `csp-estatica out --form-action none` grava em
cada página a `<meta>` de CSP com os hashes dos scripts inline (spec 005).

## Publicação

Publicado em <https://precifica.nativcode.com.br> (spec
[005](../../../specs/005-production-deploy/spec.md),
[ADR 0008](../../../docs/adr/0008-production-deploy.md)). Cada push na `main` que muda o
Precifica publica o `out/` automaticamente, com smoke test e rollback automático se ele
falhar. O Nginx serve os arquivos com HTTPS, HSTS e os demais cabeçalhos de segurança.
Publicação manual, rollback e preparação do servidor: [`infra/README.md`](../../../infra/README.md).

## Estrutura

```text
src/app/                    # layout, página, estilos globais e favicon
src/components/calculator/  # formulário, resultado, ações e anúncios
src/components/ui/          # Button, Input, Label (padrão shadcn/ui, sem Radix)
src/domain/                 # interpretação, cálculo, formatação e texto copiado (sem React)
e2e/                        # testes Playwright por história e de privacidade
```

## Limitações e pendências

- **Métricas**: não há nenhuma. Uma spec de métricas que respeite a privacidade continua
  pendente (Constitution, Definition of Done).
- **Tamanho do JavaScript**: o build envia ~199 KB com gzip. A meta do plano foi revisada
  de 150 KB para 210 KB (a base do Next.js + React já passa de 170 KB); o LCP medido em
  celular é de 2,0–2,1 s (meta ≤ 2,5 s). Ver `validation.md`, T062.
- **SC-015** (preço em até 60 segundos): só verificável em teste com usuários.
- **Navegadores**: os E2E rodam só no Chromium; Safari/WebKit e leitores de tela são
  verificação manual (quickstart.md §4).
