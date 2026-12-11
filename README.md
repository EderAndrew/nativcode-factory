# nativcode-factory

Monorepo da fábrica de produtos NativCode: produtos pequenos e independentes, cada um
resolvendo uma dor principal.

Este repositório contém a fundação da fábrica (workspace, configurações compartilhadas e
documentação), os produtos e o site institucional:

| Aplicação                                           | O que resolve                                                             | Estado                                  |
| --------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------- |
| [Precifica](apps/precifica/web/README.md) (web)     | Preço de venda a partir de custos, margem e taxas, calculado no navegador | No ar em `precifica.nativcode.com.br`   |
| [ReciboJá](apps/reciboja/web/README.md) (web)       | Recibo de pagamento em PDF, sem cadastro, gerado no navegador             | No ar em `reciboja.nativcode.com.br`    |
| [OrçaPro](apps/orcapro/web/README.md) (web)         | Orçamento profissional em PDF, sem cadastro, salvo em arquivo para editar | No ar em `orcapro.nativcode.com.br`     |
| [PrintCost](apps/printcost/web/README.md) (web)     | Custo e preço de venda de peças impressas em 3D, calculados no navegador  | No ar em `printcost.nativcode.com.br`   |
| [LucroMarket](apps/lucromarket/web/README.md) (web) | Lucro, margem e preço de vendas em marketplace, calculados no navegador   | No ar em `lucromarket.nativcode.com.br` |
| [Site institucional](apps/site/web/README.md) (web) | Apresenta a NativCode, os produtos disponíveis e o contato                | No ar em `nativcode.com.br`             |
| [Envio do contato](apps/site/api/README.md) (api)   | Repassa o formulário do site ao e-mail da NativCode, sem guardar nada     | No ar, atrás do site (`/api/contato`)   |

O site institucional não é um produto: fica em `apps/site/web` por exceção de nomenclatura
([ADR 0006](docs/adr/0006-institutional-site.md)), com o serviço de envio do formulário de
contato em `apps/site/api` ([ADR 0007](docs/adr/0007-site-contact-service.md)). A
publicação em produção é automática a cada push na `main` (seção "Publicação").

- Como trabalhar (pessoas e agentes): [CLAUDE.md](CLAUDE.md)
- Segurança: [SECURITY.md](SECURITY.md)

## Princípios

As regras da fábrica estão na [Constitution](.specify/memory/constitution.md), que
prevalece sobre este README. Em resumo:

1. Simplicidade e qualidade.
2. Independência dos produtos.
3. Engenharia pragmática.
4. Desenvolvimento orientado por especificações.
5. Segurança e privacidade desde a concepção.
6. Design centrado no usuário.
7. Qualidade verificável e entregas independentes.
8. Experimentação comercial orientada por evidências.

Os detalhes e as obrigações de cada princípio estão somente na Constitution.

## Pré-requisitos

- Git.
- Node.js 24, a versão definida em [`.nvmrc`](.nvmrc). Com nvm:

  ```sh
  nvm install   # só na primeira vez
  nvm use
  ```

  `nvm use` precisa ser executado em cada terminal novo se o Node padrão do nvm for outro.
  A instalação falha com outras versões do Node (`engines` + `engineStrict`).

- pnpm 11.25.0, a versão fixada em `packageManager` no `package.json`. Com Corepack (já
  incluído no Node 24):

  ```sh
  corepack enable pnpm
  ```

Nenhuma credencial, token ou privilégio de administrador é necessário para desenvolver.
Publicar exige acesso ao servidor e ao GitHub (seção "Publicação").

## Instalação

```sh
git clone <url-do-repositório>
cd nativcode-factory
nvm use
corepack enable pnpm
pnpm install --frozen-lockfile
```

`--frozen-lockfile` instala exatamente as versões de `pnpm-lock.yaml` e falha se o lockfile
estiver desatualizado. As políticas de dependências (idade mínima de publicação, confiança
dos pacotes, scripts de build) estão em `pnpm-workspace.yaml` e também valem nesta etapa.

## Telemetria do Turborepo

O Turborepo coleta telemetria anônima de uso. Para desativá-la nesta máquina:

```sh
pnpm exec turbo telemetry disable
pnpm exec turbo telemetry status   # confirma o estado
```

Também é possível desativar por variável de ambiente: `TURBO_TELEMETRY_DISABLED=1` ou
`DO_NOT_TRACK=1`.

## Comandos

Execute na raiz do repositório:

| Comando          | O que faz                                                           |
| ---------------- | ------------------------------------------------------------------- |
| `pnpm dev`       | Inicia os servidores de desenvolvimento (sem cache, persistente).   |
| `pnpm build`     | Compila os pacotes, depois de compilar as dependências internas.    |
| `pnpm lint`      | Verifica as fronteiras entre produtos e executa o lint dos pacotes. |
| `pnpm typecheck` | Verifica os tipos de cada pacote.                                   |
| `pnpm test`      | Testa as fronteiras e `infra/`, depois os testes dos pacotes.       |
| `pnpm clean`     | Remove os artefatos gerados pelos pacotes e o cache `.turbo/`.      |

As seis tarefas são orquestradas pelo Turborepo (`turbo.json`). Para executar uma tarefa
só em um pacote, use `--filter`; com `...` no fim, o filtro inclui as dependências do
pacote:

```sh
pnpm exec turbo run lint --filter=@nativcode/eslint-config   # só esse pacote
pnpm exec turbo run build --filter=<pacote>...                # o pacote e suas dependências
```

Formatação (Prettier, arquivos `.ts`, `.tsx` e `.md`; `.specify/` e `.claude/` ficam de
fora, ver `.prettierignore`):

```sh
pnpm format         # corrige
pnpm format:check   # só verifica
```

Hoje o Precifica (`@nativcode/precifica-web`), o ReciboJá (`@nativcode/reciboja-web`), o
OrçaPro (`@nativcode/orcapro-web`), o PrintCost (`@nativcode/printcost-web`), o LucroMarket
(`@nativcode/lucromarket-web`) e o site institucional (`@nativcode/site-web`) declaram
essas tarefas; o serviço de envio
(`@nativcode/site-api`) declara `lint`, `typecheck`, `test` e `clean`. Além delas,
`pnpm lint` roda a verificação de fronteiras e `pnpm test` roda os testes dela, descritos
em "Fronteiras entre produtos", além dos testes de `infra/` (`node --test
"infra/**/*.test.mjs"`, seção "Publicação").

Os testes E2E (Playwright) ficam na tarefa `test:e2e`, que **não** faz parte do
`pnpm test`: ela exige o build e um navegador. Para rodar um único teste do Vitest ou do
Playwright, veja o [README do Precifica](apps/precifica/web/README.md#um-único-teste).

```sh
pnpm exec turbo run test:e2e --filter=@nativcode/precifica-web   # build + E2E
pnpm exec turbo run test:e2e --filter=@nativcode/reciboja-web    # build + E2E do ReciboJá
pnpm exec turbo run test:e2e --filter=@nativcode/orcapro-web     # build + E2E do OrçaPro
pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web   # build + E2E do PrintCost
pnpm exec turbo run test:e2e --filter=@nativcode/lucromarket-web # build + E2E do LucroMarket
pnpm exec turbo run test:e2e --filter=@nativcode/site-web        # build + E2E do site
```

## Estrutura do monorepo

Os diretórios são criados conforme a necessidade. Hoje existem:

```text
apps/precifica/web                 # @nativcode/precifica-web
apps/reciboja/web                  # @nativcode/reciboja-web (ADR 0009)
apps/orcapro/web                   # @nativcode/orcapro-web (ADR 0010)
apps/printcost/web                 # @nativcode/printcost-web (ADR 0011)
apps/lucromarket/web               # @nativcode/lucromarket-web (ADR 0013)
apps/site/web                      # @nativcode/site-web (site institucional, ADR 0006)
apps/site/api                      # @nativcode/site-api (envio do contato, ADR 0007)
packages/shared/csp-estatica       # @nativcode/shared-csp-estatica (CSP por página no build)
packages/shared/eslint-config      # @nativcode/eslint-config
packages/shared/typescript-config  # @nativcode/typescript-config
infra/                             # publicação em produção (não é pacote; ADR 0008)
.github/workflows/principal.yml    # única workflow: verificar + publicar/reverter
```

Destino de cada pacote novo:

| Destino                                | O que guarda                                                            |
| -------------------------------------- | ----------------------------------------------------------------------- |
| `apps/<produto>/<app>`                 | Aplicações de um produto: `web`, `api` ou `mobile`.                     |
| `packages/products/<produto>/<modulo>` | Módulos de um produto usados por mais de uma aplicação dele.            |
| `packages/shared/<nome>`               | Bibliotecas e configurações comprovadamente reutilizáveis por produtos. |

A profundidade é exata: os globs de `pnpm-workspace.yaml` (`apps/*/*`, `packages/shared/*`,
`packages/products/*/*`) só reconhecem pacotes nesses níveis, e a verificação de
fronteiras rejeita `package.json` em qualquer outro lugar. Regras usadas por uma única
aplicação ficam dentro dela.

Adicionar um produto exige apenas criar os diretórios dele. Nenhum arquivo da raiz precisa
mudar.

## Arquitetura progressiva

Cada produto começa no menor nível que resolve a dor e só sobe quando houver necessidade
comprovada. A definição dos níveis está na Constitution, seção
["Níveis de arquitetura"](.specify/memory/constitution.md#níveis-de-arquitetura); aqui fica
só o destino de cada um na estrutura:

| Nível                   | Em resumo                                                              | Onde fica                                                                       |
| ----------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **A — Micro App**       | Next.js, UI e regras locais; sem backend dedicado nem banco por padrão | `apps/<produto>/web`                                                            |
| **B — Micro-SaaS**      | Server-side e persistência quando necessários                          | `apps/<produto>/web`; `apps/<produto>/api` só se uma API dedicada se justificar |
| **C — Multiplataforma** | Expo quando a necessidade nativa for validada                          | `apps/<produto>/mobile`, com o backend do produto quando necessário             |

Módulos usados por mais de uma aplicação do mesmo produto ficam em
`packages/products/<produto>/<modulo>`, em qualquer nível.

**Nenhum produto é obrigado a ter banco de dados, autenticação, API dedicada ou estado
global**, e subir de nível não é obrigatório: um produto pode ficar no nível A
indefinidamente. A fundação não instala nenhuma dessas tecnologias; cada uma entra pela spec
do produto que precisar dela.

## Nomenclatura

- Diretórios em kebab-case.
- Todos os pacotes usam o escopo `@nativcode/`.
- Aplicações e módulos de produto: `@nativcode/<produto>-<app|modulo>`, por exemplo
  `@nativcode/<produto>-web` ou `@nativcode/<produto>-core`.
- Bibliotecas compartilhadas: `@nativcode/shared-<nome>`.
- Exceção para configurações de ferramentas: `@nativcode/<ferramenta>-config`, como os
  existentes `@nativcode/eslint-config` e `@nativcode/typescript-config`.

## Fronteiras entre produtos

Produtos são independentes. Dependências permitidas:

| De \ Para         | shared | módulo do mesmo produto | módulo de outro produto | qualquer aplicação |
| ----------------- | ------ | ----------------------- | ----------------------- | ------------------ |
| Aplicação         | ✅     | ✅                      | ❌                      | ❌                 |
| Módulo de produto | ✅     | ✅                      | ❌                      | ❌                 |
| Shared            | ✅     | ❌                      | ❌                      | ❌                 |

Exceção: uma aplicação pode declarar em `devDependencies` outra aplicação do **mesmo**
produto, só para os testes subirem as duas juntas (os E2E de `@nativcode/site-web` sobem
o serviço `@nativcode/site-api`, spec 004). Em `dependencies`, ou entre produtos, continua
proibido.

`pnpm lint` executa `scripts/check-boundaries.mjs` antes do lint dos pacotes, e falha
(código 1) ao encontrar uma violação. Além da matriz, o script verifica:

- `package.json` só nas localizações da seção "Estrutura do monorepo";
- nomes únicos e com o escopo `@nativcode/`;
- dependências internas declaradas com `workspace:` (por exemplo `"workspace:*"`);
- ausência de ciclos entre pacotes;
- nenhum import relativo (`../`) saindo do diretório do pacote.

Cada violação aparece como `pacote | tipo | detalhe`. Os testes do script
(`scripts/check-boundaries.test.mjs`, com `node:test`) rodam em `pnpm test`, criando
workspaces fictícios em diretório temporário.

Limitações:

- imports dinâmicos montados em tempo de execução não são detectados;
- imports de pacotes não declarados no `package.json` não são verificados pelo script: o
  isolamento do pnpm faz a resolução falhar no build ou no typecheck;
- em CI, roda pelo mesmo `pnpm lint`, no job `verificar` (seção "Publicação").

## Configuração por produto

Cada aplicação ou pacote declara as próprias dependências e pode ter configuração própria
sem alterar a de outros produtos:

- **Tarefas**: um `turbo.json` no pacote herda a configuração da raiz e acrescenta ou
  substitui o que precisar (por exemplo os `outputs` do framework):

  ```jsonc
  // apps/<produto>/web/turbo.json
  {
    "extends": ["//"],
    "tasks": {
      "build": { "outputs": ["$TURBO_EXTENDS$", ".next/**"] },
    },
  }
  ```

- **Variáveis de ambiente e secrets**: `.env` fica dentro de cada aplicação, nunca na raiz.
  Só `.env.example` (sem valores reais) é versionado. O Turborepo usa o modo de ambiente
  estrito: cada pacote declara no próprio `turbo.json` as variáveis de que suas tarefas
  dependem.
- **Lint e tipos**: o pacote estende os presets compartilhados e ajusta o que precisar no
  próprio `eslint.config.js` e `tsconfig.json`.

## Bibliotecas compartilhadas

`packages/shared/` tem hoje as configurações base de qualidade, sem presets de
framework, e uma ferramenta de build:

| Pacote                           | Uso                                                                                                      |
| -------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `@nativcode/typescript-config`   | `base.json`: `strict` e verificações extras, `ES2022` sem `DOM`, `NodeNext`.                             |
| `@nativcode/eslint-config`       | `./base`: JS recomendado, Prettier, parser Babel com TypeScript e variáveis do Turbo.                    |
| `@nativcode/shared-csp-estatica` | `csp-estatica out --form-action self\|none`: CSP por página (hashes dos scripts) depois do `next build`. |

Adicione como dependência de desenvolvimento com `workspace:*` no `package.json` do pacote
e estenda as configurações:

```json
{
  "devDependencies": {
    "@nativcode/eslint-config": "workspace:*",
    "@nativcode/typescript-config": "workspace:*"
  }
}
```

```jsonc
// tsconfig.json do pacote
{
  "extends": "@nativcode/typescript-config/base.json",
  "include": ["src"],
}
```

```js
// eslint.config.js do pacote
import { config } from "@nativcode/eslint-config/base";

export default config;
```

A base é deliberadamente mínima. Cada aplicação acrescenta no próprio `tsconfig.json` e
`eslint.config.js` o que o seu framework exige, por exemplo:

- `lib` com `DOM` e `DOM.Iterable` em aplicações web;
- `jsx` (`preserve` ou `react-jsx`);
- `module` `ESNext` com `moduleResolution` `Bundler` quando um bundler resolve os imports;
- decorators (`experimentalDecorators`, `emitDecoratorMetadata`) em APIs que os usam;
- plugins de lint do framework.

Os presets de Next.js e React voltam como bibliotecas compartilhadas só quando uma spec de
produto web precisar deles.

Critério para criar uma nova biblioteca em `packages/shared/<nome>`:

- existe necessidade concreta e atual de reutilização em mais de um produto (não
  "talvez no futuro");
- não contém regra de negócio de nenhum produto: o que é de um produto fica em
  `apps/<produto>/` ou `packages/products/<produto>/`;
- depende apenas de outras bibliotecas compartilhadas (verificado por `pnpm lint`).

## Publicação

Spec [005](specs/005-production-deploy/spec.md) e
[ADR 0008](docs/adr/0008-production-deploy.md), com a unidade `reciboja` acrescentada pela spec
[006](specs/006-reciboja-mvp/spec.md) ([ADR 0009](docs/adr/0009-reciboja-architecture.md)) e a
`orcapro` pela spec [007](specs/007-orcapro-mvp/spec.md) ([ADR 0010](docs/adr/0010-orcapro-architecture.md)) e a
`printcost` pela spec [008](specs/008-printcost-mvp/spec.md) ([ADR 0011](docs/adr/0011-printcost-architecture.md)) e a
`lucromarket` pela spec [009](specs/009-lucromarket-mvp/spec.md) ([ADR 0013](docs/adr/0013-lucromarket-architecture.md)).
O passo a passo do servidor (preparação
única, publicação manual, levantamento e rollback) está em
[`infra/README.md`](infra/README.md).

- **Unidades**: `site` (estático, `nativcode.com.br`), `site-api` (serviço Node com pm2,
  atrás do site), `precifica` (estático, `precifica.nativcode.com.br`), `reciboja`
  (estático, `reciboja.nativcode.com.br`), `orcapro` (estático,
  `orcapro.nativcode.com.br`), `printcost` (estático, `printcost.nativcode.com.br`) e
  `lucromarket` (estático, `lucromarket.nativcode.com.br`): sete unidades no mesmo VPS. Cada uma é publicada e revertida sozinha.
- **Visitas do ReciboJá, do OrçaPro, do PrintCost e do LucroMarket**: o Nginx grava, para cada um, um
  registro próprio sem IP, referer, query string nem user agent. O script só de leitura
  `infra/servidor/visitas.sh <reciboja|orcapro|printcost|lucromarket> [dias]` conta as
  visitas por dia; no PrintCost e no LucroMarket, também os cálculos (o sinal
  `GET /uso/calculo`, uma vez por sessão).
- **Pull request para `main`**: roda só a verificação, que nunca lê segredos
  (ADR 0012): `checagens` (lint, typecheck, testes, build, `pnpm audit`, `shellcheck`,
  busca de chaves privadas e pacotes), `e2e` (um runner por app, sobre o pacote que será
  publicado; em PR, só os apps afetados) e o `verificar`, que junta os dois e é o check
  exigido na `main`. Em push na `main`, o E2E roda em todos os apps.
- **Push na `main`**: cada unidade é empacotada (`infra/ci/empacotar.mjs`) e publicada só
  se mudou desde a versão no ar (`infra/ci/precisa-publicar.mjs`). Depois roda o smoke
  test (`infra/ci/smoke.mjs`); se falhar, a unidade volta sozinha para a versão anterior.
- **Manual**: `workflow_dispatch` com `publicar` (uma unidade ou `todas`, mesmo sem
  mudança) ou `reverter` (uma unidade por vez; sem versão, volta para a anterior).
- **Servidor**: a chave da CI só executa `infra/servidor/publicar.mjs` (comando forçado).
  Nginx, certificados, pm2 e a conta `nativcode` são configurados à mão; a CI nunca
  aplica `infra/` no servidor.
- **Site**: a publicação do `site` exige a variável `SITE_ENVIO_CONFIRMADO=true` no
  ambiente `production`, criada depois de conferir o envio do contato no servidor.

Testes de `infra/` (rodam em `pnpm test`):

```sh
node --test "infra/**/*.test.mjs"
node --test infra/ci/precisa-publicar.test.mjs   # um só
shellcheck infra/servidor/levantamento.sh infra/servidor/visitas.sh
```

## Extração de um produto

Um produto pode ir para um repositório próprio copiando:

1. `apps/<produto>/` e `packages/products/<produto>/`;
2. os pacotes de `packages/shared/` que ele consome (estão listados com `workspace:` nos
   `package.json` dele);
3. os arquivos de raiz necessários para instalar e rodar as tarefas (`package.json`,
   `pnpm-workspace.yaml`, `turbo.json`, `.nvmrc`).

Como produtos não dependem uns dos outros, nenhum outro produto precisa ser editado.

## Documentação

| Onde                                                                 | O que guarda                                                                       |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [`.specify/memory/constitution.md`](.specify/memory/constitution.md) | Princípios e regras; prevalece sobre todos os outros documentos                    |
| [`specs/`](specs/)                                                   | Uma pasta por feature (`spec.md`, `plan.md`, `tasks.md`, evidências), via Spec Kit |
| [`docs/adr/`](docs/adr/README.md)                                    | Decisões técnicas (ADRs): formato, estados e índice                                |
| [`docs/security/`](docs/security/README.md)                          | Baseline de segurança, limitações e documentos de segurança por produto            |
| [`SECURITY.md`](SECURITY.md)                                         | Política de segurança e como reportar vulnerabilidades                             |
| [`CLAUDE.md`](CLAUDE.md)                                             | Fluxo de trabalho e regras para pessoas e agentes                                  |

Diretórios previstos, criados só quando houver o primeiro conteúdo real (nunca vazios):

- `docs/design/`: identidade visual e padrões de interface comuns;
- `docs/engineering/`: guias de engenharia que não são decisões nem specs;
- `docs/products/<produto>/`: documentação de um produto (visão, métricas, operação);
- `templates/`: modelos reutilizáveis de arquivos ou pacotes.
