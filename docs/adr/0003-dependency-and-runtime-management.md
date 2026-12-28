# 0003 — Gestão de dependências e runtime

- **Status**: Aceito (2026-12-02, aprovado pelo responsável pela NativCode)
- **Data**: 2026-12-02
- **Spec**: [001-factory-foundation](../../specs/001-factory-foundation/spec.md) (FR-007,
  FR-016, FR-020, SC-007)

## Contexto

Cada dependência é código de terceiros executado na máquina de quem desenvolve e, mais
tarde, em produção. A fábrica precisa de instalações reproduzíveis, defesa contra pacotes
comprometidos (OWASP Top 10:2025, A03 Software Supply Chain Failures) e um critério claro
para aceitar dependências (Constitution III: só por necessidade atual).

Ponto de partida: Node 22 instalado localmente, `turbo` com `^`, presets de lint para
Next.js e React sem nenhum produto que os usasse, e 9 ocorrências no `pnpm audit`
(1 crítica e 4 altas), todas em ferramentas de desenvolvimento.

## Decisão

### Runtime e gerenciador

- **Node.js 24 LTS**: `.nvmrc` com `24`, `engines.node` `">=24 <25"` e `engineStrict: true`.
  O limite superior impede usar uma linha não validada sem decisão.
- **pnpm 11.25.0**, fixado em `packageManager` e ativado com `corepack enable pnpm`.

### Versões e lockfile

- Versões **exatas** em todos os `package.json` (`saveExact: true`, sem `^` ou `~`).
- `pnpm-lock.yaml` versionado; validação e CI usam `pnpm install --frozen-lockfile`.
- Configurações do pnpm em `pnpm-workspace.yaml` (o pnpm 11 só lê autenticação, registry,
  TLS e proxy do `.npmrc`, que foi removido):

  | Chave                | Valor          | Efeito                                                                 |
  | -------------------- | -------------- | ---------------------------------------------------------------------- |
  | `engineStrict`       | `true`         | Instalação falha com Node fora de `engines.node`                       |
  | `saveExact`          | `true`         | `pnpm add` grava a versão sem operador de intervalo                    |
  | `minimumReleaseAge`  | `1440`         | Versões publicadas há menos de 24 h não são instaladas                 |
  | `trustPolicy`        | `no-downgrade` | Falha se uma versão tiver evidência de publicação mais fraca que antes |
  | `strictDepBuilds`    | `true`         | Falha se uma dependência tiver build script não liberado               |
  | `blockExoticSubdeps` | `true`         | Transitivas não podem vir de git ou tarball                            |

  Sem `allowBuilds`, sem hoisting e sem `overrides`.

### Atualização controlada

- Uma dependência só entra ou é atualizada com necessidade atual registrada (spec, ADR ou
  advisory de segurança), nunca "para ficar em dia".
- Atualização de major exige leitura das notas de versão e verificação completa
  (`pnpm lint && pnpm typecheck && pnpm test && pnpm build`).
- Exceções à `trustPolicy` usam `trustPolicyExclude`, uma entrada por pacote, cada uma
  registrada num ADR. **Hoje não há nenhuma.**

### Tratamento de vulnerabilidades

Ordem de preferência, sem correção automática que quebre compatibilidade:

1. remover a dependência, se ela não for necessária;
2. atualizar a dependência direta dentro da mesma major;
3. `overrides` em `pnpm-workspace.yaml` só para transitivos corrigidos, registrados em ADR;
4. aceitar risco residual só se não for explorável, com ADR (critério de bloqueio do
   `SECURITY.md`), sem ocultar o alerta.

### Lint em TypeScript 7

ESLint com `@babel/eslint-parser` e `@babel/preset-typescript`, sem lint com informação de
tipos. A verificação de tipos fica com o `tsc` (`typecheck`).

### Dependências instaladas (SC-007)

| Pacote                     | Versão  | Onde                       | Justificativa                                                                              |
| -------------------------- | ------- | -------------------------- | ------------------------------------------------------------------------------------------ |
| `turbo`                    | 2.11.17 | raiz                       | Orquestração de tarefas ([ADR 0001](0001-monorepo-turborepo-pnpm.md))                      |
| `typescript`               | 7.1.2   | raiz                       | Linguagem padrão (Constitution, stack); valida `base.json`                                 |
| `prettier`                 | 3.10.3  | raiz                       | Formatação única (`pnpm format`, `format:check`)                                           |
| `eslint`                   | 10.17.0 | `@nativcode/eslint-config` | Motor de lint; erros falham a tarefa (FR-006)                                              |
| `@eslint/js`               | 10.0.1  | `@nativcode/eslint-config` | Regras recomendadas de JavaScript (`js.configs.recommended`)                               |
| `@babel/eslint-parser`     | 8.1.8   | `@nativcode/eslint-config` | Parser que lê TypeScript 7 (o typescript-eslint não suporta TS 7)                          |
| `@babel/preset-typescript` | 8.1.8   | `@nativcode/eslint-config` | Sintaxe TypeScript para o parser Babel                                                     |
| `@babel/core`              | 8.1.9   | `@nativcode/eslint-config` | Peer obrigatório do parser Babel                                                           |
| `eslint-config-prettier`   | 10.2.0  | `@nativcode/eslint-config` | Desliga regras que conflitam com o Prettier                                                |
| `eslint-plugin-turbo`      | 2.11.17 | `@nativcode/eslint-config` | `turbo/no-undeclared-env-vars`: variáveis de ambiente declaradas por pacote (modo estrito) |

`@nativcode/typescript-config` não tem dependências.

**Por que dois pacotes de configuração agora**: `@nativcode/eslint-config` e
`@nativcode/typescript-config` atendem a uma necessidade atual, o FR-006 (configurações
padronizadas de lint e TypeScript para todo pacote), e não um uso futuro. Por isso cada um
tem só o preset `base`. Os presets por framework (Next.js, React, NestJS, Expo) só voltam
com a spec do primeiro produto que precisar deles.

**Removidos nesta fase**: `@next/eslint-plugin-next`, `eslint-plugin-react-hooks`,
`globals` e `eslint-plugin-only-warn` (este transformava todo erro de lint em aviso).

### Versões de pré-lançamento na árvore

Duas transitivas são de pré-lançamento, ambas escolhidas por versão exata pelo Babel 8, não
por resolução de intervalo:

| Pacote                    | Versão       | Trazido por                              | Situação                                                |
| ------------------------- | ------------ | ---------------------------------------- | ------------------------------------------------------- |
| `@jridgewell/gen-mapping` | 0.4.0-beta.0 | `@babel/generator@8.1.9` ← `@babel/core` | `latest` é 0.3.13; o Babel 8 exige a 0.4.0-beta.0       |
| `gensync`                 | 1.0.0-beta.2 | `@babel/core@8.1.9`                      | É a dist-tag `latest` do pacote (não há versão estável) |

Aceitas porque estão só na ferramenta de lint (fora de qualquer produto), sem advisory no
`pnpm audit` e passam pela `trustPolicy`. Removê-las exigiria trocar o parser de lint, sem
alternativa compatível com TS 7. Reavaliar quando o Babel publicar uma versão que use a
0.4.0 estável.

## Resultado da auditoria (2026-12-02)

| Momento                                   | Crítica | Alta | Moderada | Origem                                                                                     |
| ----------------------------------------- | ------- | ---- | -------- | ------------------------------------------------------------------------------------------ |
| Início (research.md §7)                   | 1       | 4    | 4        | presets Next/React (`zod`, `picomatch`) e `eslint` 10.9.1 (`cross-spawn`, `flatted`, etc.) |
| Após remover presets e recriar o lockfile | 0       | 0    | 2        | `minimatch` 10.2.6 via `eslint` 10.9.1 (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4)          |
| Após `eslint` 10.9.1 → 10.16.0            | 0       | 0    | 0        | —                                                                                          |

Nenhum `overrides` foi necessário. Risco residual conhecido: nenhum. Detalhes e saídas em
`specs/001-factory-foundation/validation.md` (T013, T032, T033).

O lockfile foi recriado (decisão do responsável, 2026-12-02) porque a entrada antiga
`semver@6.3.1` falhava na `trustPolicy`; a recriação deu-se com a política ativa, sem
exceção.

## Atualização geral de 2026-12-28

Pedida pelo responsável pela NativCode para todas as unidades, sem advisory pendente: é uma
exceção pontual à regra "nunca para ficar em dia", que continua valendo.

- Mesma major: `next` 16.5.3, `typescript` 7.1.2, `eslint` 10.17.0, Babel 8.1,
  `eslint-config-prettier` 10.2.0, `eslint-plugin-turbo` e `turbo` 2.11.17, `prettier`
  3.10.3, `vite` 8.4.6, `@playwright/test` 1.66.1, `@types/react` 19.3.4 e `@types/node`
  24.19.5.
- Major: `nodemailer` 10.6.3 → 11.4.1 (`@nativcode/site-api`). A quebra declarada é a
  recusa de endereços malformados; os do serviço já são validados com Zod.
- Mantidos: `@types/node` na linha 24 (a do runtime) e pnpm 11.25.0 (a 12 segue adiada).

## Alternativas

- **Node 26** (Active LTS, suporte até 2029-04): adiado até confirmar a compatibilidade dos
  frameworks dos primeiros produtos (Next.js, Expo). Node 24 tem suporte até 2028-04.
- **Node 22**: já instalado, mas termina em 2027-04 e fica abaixo do mínimo atual.
- **pnpm 12**: major nova, sem necessidade atual. **pnpm 11.29**: só correções, sem
  necessidade.
- **Intervalos (`^`) com lockfile**: o lockfile já fixa a instalação, mas intervalos
  permitem que uma atualização do lockfile traga versões não revisadas sem que o
  `package.json` mude.
- **Confiar nos defaults do pnpm**: `trustPolicy` é `off` por padrão, e os demais defaults
  ficam invisíveis na revisão.
- **typescript-eslint**: não suporta TypeScript 7 (peer `typescript <6.1.0`).
- **`pnpm audit --fix` ou `overrides` amplos**: podem quebrar compatibilidade e esconder a
  origem do problema.

## Justificativa

Versões exatas, lockfile congelado e as quatro políticas de supply chain tornam a
instalação reproduzível e barram as classes de ataque mais comuns (versão maliciosa recém
publicada, sequestro de pacote, build script malicioso, dependência fora do registro) sem
ferramenta nova.

## Consequências

- Positivas: instalações idênticas em qualquer máquina; atualizações sempre visíveis no
  diff do `package.json`.
- Negativas: cada atualização é manual; uma correção urgente publicada há menos de 24 h
  espera o prazo de `minimumReleaseAge` ou exige exceção registrada.
- Quem usa Node 22 por padrão precisa rodar `nvm use` em cada terminal.

## Riscos

| Risco                                                                   | Controle                                                                       |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `trustPolicy` ou `minimumReleaseAge` bloquearem uma instalação legítima | Exceção pontual via `trustPolicyExclude`, registrada em ADR                    |
| Dependências desatualizadas acumularem vulnerabilidades                 | `pnpm audit` antes de publicar (`SECURITY.md`); auditoria no CI quando existir |
| Advisory novo depois desta auditoria                                    | Auditoria repetida a cada mudança de dependência e antes de publicar           |
| Pré-lançamentos do Babel 8 mudarem comportamento                        | Versões exatas no lockfile; restritos à ferramenta de lint                     |
| Node 24 sair de suporte (2028-04-30)                                    | Migração para a LTS seguinte com ADR que substitui esta parte                  |

## Controles

`engineStrict`, versões exatas, lockfile congelado, `minimumReleaseAge`, `trustPolicy`,
`strictDepBuilds`, `blockExoticSubdeps` e `pnpm audit`.

## Forma de verificação

```sh
node -v                                    # v24.x
for k in engineStrict saveExact minimumReleaseAge trustPolicy strictDepBuilds blockExoticSubdeps; do
  echo "$k=$(pnpm config get $k)"
done
pnpm install --frozen-lockfile && git diff --exit-code pnpm-lock.yaml
pnpm audit --audit-level high              # sem crítica/alta
pnpm ls -r --depth 0                       # comparar com a tabela de dependências
```

Caso negativo: alterar uma versão no `package.json` de uma cópia fora do repositório faz
`pnpm install --frozen-lockfile` falhar com `ERR_PNPM_OUTDATED_LOCKFILE` (validation.md,
T034).

## Implicações de segurança

Esta decisão é o principal controle de supply chain da fábrica (OWASP Top 10:2025, A03 e
A08). Ela reduz, mas não elimina, o risco: uma versão comprometida antiga e confiável, ou
um advisory ainda não publicado, passam pelas políticas. Ver o
[ADR 0004](0004-initial-security-baseline.md) para os demais controles.

## Referências

- Constitution: III, V; "Stack tecnológica e arquitetura progressiva".
- `specs/001-factory-foundation/research.md` §2, §3, §5, §7.
- Documentação do pnpm 11.x: <https://pnpm.io/11.x/settings> (fontes por chave em
  validation.md, T010).
- Calendário do Node.js: <https://nodejs.org/en/about/previous-releases>.
