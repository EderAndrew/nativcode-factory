# nativcode-factory

Monorepo da fábrica de produtos NativCode: produtos pequenos e independentes, cada um
resolvendo uma dor principal.

Este repositório contém apenas a fundação da fábrica (workspace, configurações
compartilhadas e documentação). **Ainda não existe nenhuma aplicação**: nenhum produto,
nenhum exemplo e nenhuma demonstração.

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

Nenhuma credencial, token ou privilégio de administrador é necessário.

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

| Comando          | O que faz                                                         |
| ---------------- | ----------------------------------------------------------------- |
| `pnpm dev`       | Inicia os servidores de desenvolvimento (sem cache, persistente). |
| `pnpm build`     | Compila os pacotes, depois de compilar as dependências internas.  |
| `pnpm lint`      | Executa o lint de cada pacote.                                    |
| `pnpm typecheck` | Verifica os tipos de cada pacote.                                 |
| `pnpm test`      | Executa os testes de cada pacote.                                 |
| `pnpm clean`     | Remove os artefatos gerados pelos pacotes e o cache `.turbo/`.    |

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

Hoje nenhum pacote declara essas tarefas, então todas terminam com sucesso sem executar
nada ("No tasks were executed"). `dev`, `build` e `test` só terão o que executar quando
existir o primeiro produto.
