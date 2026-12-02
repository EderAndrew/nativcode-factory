# 0002 — Independência de produtos e verificação de fronteiras

- **Status**: Aceito (2026-12-02, aprovado pelo responsável pela NativCode)
- **Data**: 2026-12-02
- **Spec**: [001-factory-foundation](../../specs/001-factory-foundation/spec.md) (FR-013,
  clarificação Q1)

## Contexto

A Constitution (II, inegociável) exige que cada produto seja compilado, testado, publicado,
revertido e extraído de forma independente, e que produtos não importem código interno uns
dos outros. Num monorepo, nada disso é garantido por padrão: basta uma linha no
`package.json` para acoplar dois produtos. A clarificação Q1 da spec decidiu que essa regra
é **verificada automaticamente**, não só por convenção e revisão.

Ainda não existe nenhum produto nem CI.

## Decisão

1. **Organização por produto**:
   - aplicações em `apps/<produto>/<app>` (`web`, `api`, `mobile`);
   - módulos do produto em `packages/products/<produto>/<modulo>`;
   - bibliotecas genéricas em `packages/shared/<nome>`.

   A profundidade é exata e coincide com os globs do workspace.

2. **Matriz de dependências**:

   | De \ Para         | shared | módulo do mesmo produto | módulo de outro produto | qualquer aplicação |
   | ----------------- | ------ | ----------------------- | ----------------------- | ------------------ |
   | Aplicação         | ✅     | ✅                      | ❌                      | ❌                 |
   | Módulo de produto | ✅     | ✅                      | ❌                      | ❌                 |
   | Shared            | ✅     | ❌                      | ❌                      | ❌                 |

3. **Verificação por script próprio**, `scripts/check-boundaries.mjs`, só com módulos
   nativos do Node, executado por `pnpm lint` antes de `turbo run lint`. Além da matriz,
   verifica: localização válida do `package.json`, nome único com escopo `@nativcode/`,
   dependências internas com `workspace:`, ausência de ciclos e nenhum import relativo
   saindo do pacote. Sai com 1 e lista `pacote | tipo | detalhe` a cada violação.
   Testes em `scripts/check-boundaries.test.mjs` (`node:test`, workspaces fictícios em
   diretório temporário), executados por `pnpm test`.

4. **Configuração por produto**: `turbo.json` do pacote com `extends: ["//"]`; `.env` dentro
   de cada aplicação, nunca na raiz.

5. **Publicação independente e extração**: cada produto é publicado a partir do próprio
   diretório. Para extrair um produto basta copiar `apps/<produto>/`,
   `packages/products/<produto>/`, os pacotes shared que ele declara e os arquivos de raiz
   de instalação (README, "Extração de um produto"); nenhum outro produto muda.

## Alternativas

- **`turbo boundaries`**: a própria documentação do Turborepo 2.11.13 o descreve como
  _experimental_. Rejeitado: a fundação não usa recursos experimentais.
- **`eslint-plugin-boundaries` ou `dependency-cruiser`**: resolvem o problema, mas são
  dependências novas, com configuração própria e superfície de supply chain maior, para uma
  regra que cabe em um script pequeno.
- **Só convenção e revisão de código**: rejeitado na clarificação Q1; não escala com agentes
  e várias pessoas.

## Justificativa

O script cobre as regras da matriz e as verificações estruturais sem dependências, roda em
menos de um segundo e é testado com casos de aceitação e rejeição. Se as regras crescerem a
ponto de o script ficar complexo, um novo ADR pode substituí-lo por uma ferramenta.

## Consequências

- Positivas: violações falham o `pnpm lint` localmente; a regra está escrita em código
  testado, não só em documentação.
- Negativas: o script é código próprio a manter; regras novas exigem teste novo.

### Limitações

- Imports dinâmicos montados em tempo de execução não são detectados.
- Imports de pacotes não declarados no `package.json` não são verificados pelo script; o
  isolamento do pnpm faz a resolução falhar no build ou no typecheck.
- A verificação ainda não roda em CI (ver "Exceção à Constitution").

## Riscos

| Risco                                           | Controle                                                                                  |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Falso negativo do script                        | 10 casos de rejeição e 2 de aceitação em `node:test`; limitações documentadas             |
| Push sem rodar `pnpm lint`                      | Controle compensatório abaixo; CI obrigatório antes do primeiro produto                   |
| Lógica de negócio migrar para `packages/shared` | Critério do README: shared só com reutilização comprovada e sem regra de negócio; revisão |
| Produto depender de outro por import dinâmico   | Revisão de código; detectável no build da aplicação extraída                              |

## Controles

Script de fronteiras no `pnpm lint`, testes no `pnpm test`, isolamento de `node_modules` do
pnpm e globs de profundidade fixa.

## Forma de verificação

```sh
node scripts/check-boundaries.mjs                  # 0 = nenhuma violação
node --test scripts/check-boundaries.test.mjs      # 12 testes
pnpm lint                                          # inclui o script
```

Saídas registradas em `specs/001-factory-foundation/validation.md` (T021–T023).

## Implicações de segurança

O isolamento entre produtos limita o impacto de uma falha ou incidente a um único produto
(Constitution II e V). A verificação impede que código de um produto passe a ter acesso a
módulos de outro, inclusive módulos de banco, que são exclusivos do servidor e do produto.

## Exceção à Constitution

- **Escopo**: duas exigências de CI.
  - "Fronteiras de importação DEVEM ser verificadas em CI" (Constitution, "Organização e
    limites do monorepo").
  - "O CI DEVE identificar os produtos afetados por mudanças compartilhadas" (Constitution
    VII).

  Esta fase não tem CI nem produtos.

- **Controle compensatório**: `pnpm lint` local é obrigatório antes de qualquer commit (já
  exigido por `CLAUDE.md`, "Antes de declarar uma tarefa concluída"), e inclui a
  verificação de fronteiras.
- **Prazo**: antes do merge do primeiro produto em `apps/` ou `packages/products/`, a
  verificação de fronteiras e a identificação de produtos afetados (por exemplo,
  `turbo run <tarefa> --affected`) devem rodar em CI.
- **Aprovação**: exceção aprovada pelo responsável pela NativCode em 2026-12-02, e o
  ADR foi aceito na mesma data.

A exceção não dispensa o princípio II (inegociável): as regras de independência valem
desde já; só o local de execução da verificação é adiado.

## Referências

- Constitution: II, VII; "Organização e limites do monorepo"; "Governance".
- `specs/001-factory-foundation/research.md` §6; `plan.md`, "Verificação de fronteiras".
- README: "Estrutura do monorepo", "Fronteiras entre produtos", "Extração de um produto".
