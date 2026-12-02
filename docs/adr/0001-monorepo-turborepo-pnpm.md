# 0001 — Monorepo com Turborepo e pnpm

- **Status**: Aceito (2026-12-02, aprovado pelo responsável pela NativCode)
- **Data**: 2026-12-02
- **Spec**: [001-factory-foundation](../../specs/001-factory-foundation/spec.md)

## Contexto

A NativCode vai manter vários produtos pequenos e independentes (Constitution I e II), com
poucas pessoas e agentes de IA trabalhando ao mesmo tempo. É preciso:

- um único lugar para configurações compartilhadas (lint, TypeScript) e documentação;
- tarefas padronizadas (`dev`, `build`, `lint`, `typecheck`, `test`, `clean`) que rodem em
  todos os produtos ou só em um;
- sem acoplar produtos: cada um continua sendo compilado, testado e publicado sozinho, e
  pode ser extraído do repositório.

O repositório já nasceu com Turborepo e pnpm; esta decisão formaliza e ajusta essa escolha.

## Decisão

- **Monorepo** com **pnpm workspaces** (pnpm 11.25.0, fixado em `packageManager`) e
  **Turborepo** 2.11.13 (versão exata) para orquestrar tarefas.
- Globs do workspace com profundidade fixa: `apps/*/*`, `packages/shared/*` e
  `packages/products/*/*`.
- `turbo.json` da raiz com seis tarefas:

  | Tarefa                      | `dependsOn` | Cache | Outputs   |
  | --------------------------- | ----------- | ----- | --------- |
  | `build`                     | `^build`    | sim   | `dist/**` |
  | `lint`, `typecheck`, `test` | —           | sim   | —         |
  | `dev`                       | —           | não   | —         |
  | `clean`                     | —           | não   | —         |

  `dev` é `persistent`. Outputs e inputs específicos de framework (por exemplo `.next/**`)
  ficam no `turbo.json` de cada aplicação (`extends: ["//"]`), não na raiz.

- **Cache só local**: sem remote cache, sem `globalEnv`; o modo de env estrito do
  Turborepo 2 mantém variáveis de ambiente fora das tarefas, salvo declaração por pacote.
- **Telemetria**: o Turborepo coleta telemetria anônima. O opt-out
  (`pnpm exec turbo telemetry disable` ou `TURBO_TELEMETRY_DISABLED=1`) fica documentado no
  README; não é forçado por configuração.
- Os scripts da raiz chamam `turbo run <tarefa>`; `lint` e `test` rodam antes a
  verificação de fronteiras ([ADR 0002](0002-product-independence-and-boundaries.md)).

## Alternativas

- **Nx**: mais recursos (geradores, grafo, plugins), mas traz conceitos e configuração além
  do necessário para produtos pequenos (Constitution III, "evitar infraestrutura
  antecipada"). Exigiria migrar o que já existe.
- **Só pnpm workspaces** (`pnpm -r run <tarefa>`): sem cache de tarefas nem ordenação por
  dependência de build declarada; cada produto novo tornaria a verificação completa mais
  lenta. Continua sendo o plano B se o Turborepo deixar de atender.
- **Multi-repo** (um repositório por produto): isolamento máximo, mas duplica configuração,
  documentação e manutenção das ferramentas em cada repositório, e torna caras as mudanças
  compartilhadas. A extração planejada (ADR 0002) preserva essa saída para quando um produto
  precisar.

## Justificativa

- Já instalados e funcionando; trocar teria custo sem benefício atual.
- O Turborepo resolve exatamente o que falta ao pnpm sozinho (cache local e tarefas
  filtráveis com `--filter`) com um único arquivo de configuração.
- pnpm isola `node_modules` por pacote, o que impede usar dependências não declaradas e
  reforça a independência dos produtos.

## Consequências

- Positivas: um comando (`pnpm lint && pnpm typecheck && pnpm test && pnpm build`) verifica
  tudo; `--filter=<pacote>...` limita a um produto e suas dependências.
- Negativas: dependência de duas ferramentas com ciclos de versão próprios; a documentação
  do Turborepo muda entre versões (por isso `AGENTS.md` manda ler a versão instalada).
- Com zero produtos, `dev`, `build`, `typecheck` e `test` terminam sem executar nada.

## Riscos

| Risco                                             | Controle                                                                                        |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Cache incorreto devolver resultado velho          | Outputs genéricos e conservadores; cada framework declara os seus; `pnpm clean` limpa `.turbo/` |
| Atualização do Turborepo mudar comportamento      | Versão exata; atualização só com justificativa e leitura da documentação da versão instalada    |
| Telemetria enviar dados de uso                    | Opt-out documentado; dados anônimos, sem código                                                 |
| Pacote em profundidade errada não ser reconhecido | A verificação de fronteiras falha com `package.json` fora das localizações válidas (ADR 0002)   |

## Controles

Versões exatas de `turbo` e `pnpm`, globs com profundidade fixa, cache só local, opt-out de
telemetria documentado e verificação de fronteiras no `pnpm lint`.

## Forma de verificação

```sh
pnpm exec turbo --version                                    # 2.11.13
pnpm exec turbo run build lint typecheck test --dry=json     # grafo de tarefas
pnpm exec turbo run lint --filter=@nativcode/eslint-config   # filtro por pacote
pnpm ls -r --depth -1                                        # projetos do workspace
```

Saídas registradas em `specs/001-factory-foundation/validation.md` (T013, T018).

## Implicações de segurança

- Sem remote cache: nenhum artefato nem token sai da máquina.
- O modo de env estrito evita que variáveis de ambiente (e secrets nelas) entrem no hash
  ou nas tarefas sem declaração explícita.
- A telemetria é a única comunicação de rede da ferramenta fora do registro de pacotes.

## Referências

- Constitution: I, II, III; "Organização e limites do monorepo".
- `specs/001-factory-foundation/research.md` §3 e §4; `plan.md`, "Orquestração".
- Documentação do Turborepo empacotada em `node_modules/turbo/docs/` (versão instalada).
