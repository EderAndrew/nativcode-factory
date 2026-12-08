# ReciboJá (web)

Gerador gratuito de recibos de pagamento em PDF, sem cadastro. A pessoa preenche emitente,
pagador, valor, forma de pagamento, data e local; o valor por extenso e a prévia do
documento aparecem na hora, e o recibo sai em PDF (A4, uma página, texto selecionável) ou
pela impressão do navegador. Tudo acontece no navegador: nenhum dado do recibo ou do
logotipo é enviado nem guardado, e só a preferência de tema fica no `localStorage`.

- Especificação, plano e evidências: [`specs/006-reciboja-mvp/`](../../../specs/006-reciboja-mvp/)
- Arquitetura: [ADR 0009](../../../docs/adr/0009-reciboja-architecture.md) (nível A,
  exportação estática, PDF com jsPDF carregado sob demanda)

## Como rodar

Pré-requisitos da raiz: Node 24 (`nvm use`), pnpm 11.25.0 e `pnpm install --frozen-lockfile`.
Os comandos abaixo rodam na raiz do repositório.

| Comando                                                                          | O que faz                                                          |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `pnpm --filter @nativcode/reciboja-web dev`                                      | Servidor de desenvolvimento em `http://localhost:3000`             |
| `pnpm --filter @nativcode/reciboja-web build`                                    | Exportação estática em `apps/reciboja/web/out/`, com a CSP gravada |
| `pnpm --filter @nativcode/reciboja-web test`                                     | Domínio e PDF (Vitest, ambiente Node)                              |
| `pnpm exec turbo run test:e2e --filter=@nativcode/reciboja-web`                  | E2E (Playwright + axe) no build estático, porta 4175; faz o build  |
| `pnpm exec turbo run lint typecheck test build --filter=@nativcode/reciboja-web` | Verificação completa do pacote                                     |

Antes do primeiro E2E, instale o Chromium (baixa do CDN do Playwright):

```sh
pnpm --filter @nativcode/reciboja-web exec playwright install chromium
```

`test:e2e` **não** roda no `pnpm test` da raiz: ele exige o build e um navegador. Os E2E
rodam em dois projetos: `celular` (320 × 640, toque) e `computador` (1280 × 800).

Para abrir o build como em produção (a CSP só vale no `out/`, não no `next dev`):

```sh
pnpm --filter @nativcode/reciboja-web build
cd apps/reciboja/web && node e2e/serve-static.mjs 4175   # http://localhost:4175
```

### Um único teste

```sh
# Vitest: um arquivo, opcionalmente filtrado pelo nome do teste
pnpm --filter @nativcode/reciboja-web exec vitest run src/domain/extenso.test.ts

# Playwright: um arquivo e um projeto (celular ou computador); rode o build antes
pnpm --filter @nativcode/reciboja-web exec playwright test e2e/us6-privacidade.spec.ts --project=celular
```

## Telemetria do Next.js

O Next.js coleta telemetria anônima de uso durante o desenvolvimento e o build. Para
desligá-la nesta máquina:

```sh
pnpm --filter @nativcode/reciboja-web exec next telemetry disable
```

A página publicada não tem telemetria, analytics nem recursos de terceiros. A única
métrica é a contagem de visitas por dia, feita no servidor a partir de um registro de
acesso sem IP (`infra/servidor/visitas.sh reciboja`).

## Build

`next build` com `output: "export"` gera `out/` com a página inicial, `/privacidade/`,
`/termos/`, a página 404, `robots.txt`, `sitemap.xml`, ícones, a imagem de Open Graph e as
fontes do PDF (`/fontes/Inter-Regular.ttf` e `Inter-SemiBold.ttf`, subconjunto Latin,
OFL). Depois, `csp-estatica out --form-action none` grava a CSP de cada página com os
hashes dos scripts inline (inclusive o script do tema no `<head>`).

O jsPDF e as fontes do PDF ficam fora do carregamento inicial: são baixados na primeira
geração (pré-carregados quando o ponteiro ou o foco chega ao botão). As dependências
opcionais do jsPDF (`html2canvas`, `dompurify`, `canvg`) não são instaladas
(`ignoredOptionalDependencies` em `pnpm-workspace.yaml`) e apontam para
`src/lib/modulo-ausente.ts`, que falha se algum dia for chamado.

## Publicação

Publicado em <https://reciboja.nativcode.com.br> como a unidade `reciboja` da publicação
automática (spec [005](../../../specs/005-production-deploy/spec.md), emendada pelo
[ADR 0009](../../../docs/adr/0009-reciboja-architecture.md)). Cada push na `main` que muda
esta pasta publica o `out/`, com smoke test e rollback automático se ele falhar; uma
mudança só em `e2e/` também republica (o mesmo conteúdo). Preparação do servidor, Nginx,
registro de visitas, rollback manual: [`infra/README.md`](../../../infra/README.md), seção
"ReciboJá".

## Limitações

- **Nada é guardado**: recarregar ou fechar a página perde os dados; não há histórico,
  numeração sequencial nem cadastro de clientes.
- **Não é nota fiscal** nem comprovante com validade fiscal; o aviso aparece nas notas
  da prévia e nos Termos de Uso.
- **CPF e CNPJ** (inclusive o alfanumérico) são conferidos só pela estrutura e pelos
  dígitos verificadores, sem consulta a serviço externo: um número válido pode não existir.
- **Valor** de R$ 0,01 a R$ 999.999.999,99; **data** de 01/01/1900 até hoje (data local do
  dispositivo).
- **Logotipo**: PNG, JPEG ou WebP identificados pelo conteúdo, até 2 MB e 6000 px de lado
  (24 megapixels); é reencodado em PNG com lado maior de até 1000 px. SVG não é aceito.
- **Uma página A4**: os limites de tamanho dos campos garantem o recibo em uma página; não
  há outros formatos nem modelos.
- **Celular**: no iOS, "Baixar PDF" pode abrir o PDF numa visualização em vez de salvar
  direto; daí ele é salvo ou compartilhado pelo menu do sistema. Resultados em aparelhos
  reais ficam no `validation.md` da spec (T076).
- **Testes automáticos** rodam só no Chromium; Safari, Firefox e aparelhos reais são
  conferidos à mão (quickstart §2).

## Estrutura

```text
src/app/                    # layout, página, privacidade, termos, 404, SEO, estilos e ícones
src/components/formulario/  # partes, pagamento, personalização (logotipo), campo e mensagens
src/components/previa/      # prévia do documento (medidas em mm, proporção A4)
src/components/ui/          # Button, Input, Label, Select, Textarea (padrão shadcn/ui, sem Radix)
src/components/             # gerador (estado), ações, confirmação de limpeza, tema, cabeçalho, rodapé
src/domain/                 # valor, extenso, documentos, texto, data, imagem, recibo e layout do PDF (sem React)
src/lib/                    # PDF (jsPDF sob demanda), download, logotipo (canvas)
public/fontes/              # fontes do PDF (TTF) e licença
e2e/                        # Playwright por história, privacidade, páginas e servidor estático
```
