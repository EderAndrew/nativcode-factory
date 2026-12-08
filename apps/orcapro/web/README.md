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

### Um único teste

```sh
# Vitest: um arquivo, opcionalmente filtrado pelo nome do teste
pnpm --filter @nativcode/orcapro-web exec vitest run src/domain/paginar.test.ts

# Playwright: um arquivo e um projeto (celular, celular-390 ou computador); rode o build antes
pnpm --filter @nativcode/orcapro-web exec playwright test e2e/us7-arquivo.spec.ts --project=celular
```

## Fontes

- Página: `src/app/fonts/InterVariable.woff2` (Inter, SIL OFL 1.1, `OFL.txt` ao lado).
- PDF: `public/fontes/Inter-Regular.ttf` e `Inter-SemiBold.ttf`, o mesmo subconjunto
  Latin do ReciboJá (SHA-256 em `specs/007-orcapro-mvp/validation.md`, T006).
- Métricas: `src/domain/metricas-inter.ts` é gerado por `scripts/gerar-metricas.mjs`
  (larguras do próprio jsPDF). Se as fontes do PDF mudarem, rode `metricas` de novo; o
  teste `metricas-inter.test.ts` falha enquanto a tabela estiver desatualizada.

## Telemetria do Next.js

O Next.js coleta telemetria anônima de uso durante o desenvolvimento e o build. Para
desligá-la nesta máquina:

```sh
pnpm --filter @nativcode/orcapro-web exec next telemetry disable
```

A página publicada não tem telemetria, analytics nem recursos de terceiros. A única
métrica é a contagem de visitas por dia, feita no servidor a partir de um registro de
acesso sem IP (`infra/servidor/visitas.sh orcapro`).

## Build

`next build` com `output: "export"` gera `out/` com a página inicial, `/privacidade/`,
`/termos/`, a página 404, `robots.txt`, `sitemap.xml`, ícones, a imagem de Open Graph e as
fontes do PDF. Depois, `csp-estatica out --form-action none` grava a CSP de cada página
com os hashes dos scripts inline (inclusive o script do tema no `<head>`).

O jsPDF e as fontes do PDF ficam fora do carregamento inicial: são baixados na primeira
geração. A prévia, a personalização e a impressão chegam por `lazy()`. As dependências
opcionais do jsPDF (`html2canvas`, `dompurify`, `canvg`) não são instaladas
(`ignoredOptionalDependencies` em `pnpm-workspace.yaml`) e apontam para
`src/lib/modulo-ausente.ts`, que falha se algum dia for chamado.

A folha da prévia usa as mesmas medidas do PDF (`src/domain/layout.ts` e as métricas da
Inter). Kerning e ligaduras ficam desligados e `text-rendering: geometricPrecision`
desliga o hinting do Chromium no Linux, para a largura das linhas na tela ficar igual à do
PDF.

## Evidências

- Registro de cada fase, com as saídas dos comandos: `specs/007-orcapro-mvp/validation.md`.
- Capturas e PDFs de revisão visual (dados fictícios, data simulada): gerados sob demanda
  com `pnpm --filter @nativcode/orcapro-web evidencias` em
  `specs/007-orcapro-mvp/evidencias/`, ignorados pelo git. Os arquivos aprovados na T074
  estão no commit `bd10085`.

## Publicação

Publicado em <https://orcapro.nativcode.com.br> como a unidade `orcapro` da publicação
automática (spec [005](../../../specs/005-production-deploy/spec.md), com a unidade
acrescentada pelo [ADR 0010](../../../docs/adr/0010-orcapro-architecture.md)). Cada push na
`main` que muda esta pasta publica o `out/`, com smoke test e rollback automático se ele
falhar. Preparação do servidor, Nginx, registro de visitas e rollback manual:
[`infra/README.md`](../../../infra/README.md), seção "OrçaPro".

## Limitações

- **Nada fica no navegador**: recarregar ou fechar a página sem salvar o arquivo perde os
  dados; um aviso aparece antes, nos limites de cada navegador. Não há histórico,
  numeração sequencial nem cadastro de clientes.
- **Arquivo do orçamento**: JSON salvo pela pessoa, até 4 MB; ao abrir, passa pelos mesmos
  limites do formulário e é recusado inteiro se algo não confere. Ele contém dados do
  cliente e fica sob a guarda de quem salvou.
- **Itens**: até 100 por orçamento; quantidade com até 3 casas decimais. Valores digitados
  até R$ 99.999.999,99, e o total até R$ 999.999.999,99.
- **Logotipo**: PNG, JPEG ou WebP identificados pelo conteúdo, até 2 MB, 6000 px de lado e
  24 megapixels; é reencodado em PNG com lado maior de até 800 px. SVG não é aceito.
- **PDF**: gerado no navegador, em A4, com quantas páginas forem necessárias; uma geração
  que passe de 20 s é interrompida com "Tentar de novo". Não há outros formatos nem
  modelos.
- **Celular**: no iOS, "Baixar PDF" pode abrir o PDF numa visualização em vez de salvar
  direto; daí ele é salvo ou compartilhado pelo menu do sistema.
- **Testes automáticos** rodam só no Chromium; Safari, Firefox e aparelhos reais são
  conferidos à mão (quickstart §5, T090).

## Estrutura

```text
src/app/                    # layout, página, privacidade, termos, 404, SEO, estilos, fontes e ícones
src/components/secoes/      # seções do formulário: partes, identificação, itens, ajustes, condições, personalização
src/components/previa/      # folha A4 paginada, paginação, ampliação e impressão
src/components/ui/          # Button, Input, Label, Textarea, Output e opção (padrão shadcn/ui, sem Radix)
src/components/             # gerador (estado), ações, barra fixa, confirmação, tema, cabeçalho, rodapé
src/domain/                 # contas, números, datas, textos, contato, imagem, orçamento, layout, paginação e arquivo (sem React)
src/lib/                    # PDF (jsPDF sob demanda), leitura do arquivo, logotipo (canvas), download e aviso de saída
public/fontes/              # fontes do PDF (TTF) e licença
scripts/                    # geração das métricas da Inter
e2e/                        # Playwright por história, privacidade, páginas, evidências e servidor estático
```
