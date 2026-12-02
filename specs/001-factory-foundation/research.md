# Research — 001 Factory Foundation

**Data**: 2026-12-02 · **Spec**: [spec.md](spec.md) · **Plano**: [plan.md](plan.md)

Todas as versões abaixo vêm de consultas reais feitas em 2026-12-02 (registro npm,
`nodejs.org/dist/index.json`, `nodejs/Release/schedule.json`, documentação oficial do pnpm e
docs empacotadas do Turborepo 2.11.13) ou de comandos executados no repositório. Nada foi
instalado ou alterado durante a pesquisa.

## 1. Estado atual do repositório (inspeção)

| Item                           | Encontrado                                                                                                  | Observação                                                                                              |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Node local                     | `v22.23.2`                                                                                                  | **Não atende** `engines.node: ">=24"`; o pnpm só emite aviso (`Unsupported engine`).                    |
| pnpm                           | `11.25.0` (`packageManager: pnpm@11.25.0`)                                                                  | Fixado exatamente.                                                                                      |
| Turborepo                      | `2.11.13`, declarado `^2.11.13`                                                                             | Intervalo, não versão exata.                                                                            |
| TypeScript                     | `7.0.2` (raiz, exato)                                                                                       | Aceita todas as opções propostas (teste em diretório temporário).                                       |
| Prettier                       | `3.9.6` (raiz, exato)                                                                                       | —                                                                                                       |
| Workspace                      | `apps/*/*`, `packages/shared/*`, `packages/products/*/*`                                                    | `pnpm ls -r` reconhece raiz + 2 pacotes.                                                                |
| `turbo.json`                   | tasks `build` (outputs `.next/**`, inputs `.env*`), `lint` (`^lint`), `check-types` (`^check-types`), `dev` | Outputs e inputs específicos de Next.js; nomes divergem do plano (`typecheck`); sem `test`/`clean`.     |
| `@nativcode/eslint-config`     | presets `base`, `next-js`, `react-internal`; `only-warn` ativo                                              | Presets web/React fora do escopo (FR-016).                                                              |
| `@nativcode/typescript-config` | `base.json`, `nextjs.json`, `react-library.json`; base inclui `lib: DOM`                                    | Presets e `DOM` são específicos de runtime/framework.                                                   |
| `.npmrc`                       | vazio                                                                                                       | Sem função (ver §4).                                                                                    |
| `.gitignore`                   | `.env`, `.env.local`, `.env.*.local`, `*.pem`, `.claude/settings.local.json`, builds                        | `.env.staging`, `.env.production` etc. **não** são ignorados; faltam `*.key`, `*.p12`, `*.tsbuildinfo`. |
| `.gitattributes`               | ausente                                                                                                     | Finais de linha não normalizados (NFR-016).                                                             |
| `docs/`                        | ausente                                                                                                     | SECURITY.md já referencia `docs/security/` e `docs/adr/`.                                               |
| `pnpm audit`                   | 1 crítica, 4 altas, 4 moderadas                                                                             | **Todas** transitivas de `@nativcode/eslint-config` (ver §7).                                           |
| Branch                         | `main`; nenhuma branch criada pelo Spec Kit (sem `.specify/extensions.yml`)                                 | Ver plano, "Decisões pendentes".                                                                        |

## 2. Runtime: Node.js

- **Fatos** (schedule oficial): Node 22 "Jod": manutenção até 2027-04-30. Node 24 "Krypton":
  LTS desde 2025-10-28, **Maintenance LTS desde 2026-10-20**, EOL 2028-04-30 (última:
  `v24.23.0`, 2026-11-30). Node 26 "Lithium": **Active LTS desde 2026-10-28**, EOL 2029-04-30
  (última: `v26.14.0`). Node 27 está em alpha.
- **Decision**: Node **24 LTS** (`.nvmrc` = `24`; `engines.node` = `>=24 <25`).
- **Rationale**: candidato indicado pelo responsável; é LTS suportado por mais 17 meses;
  compatível com pnpm 11 (`engines.node >=22.13`), TypeScript 7 (`>=16.20`) e Turborepo
  (binário nativo). O limite superior evita que uma linha não validada seja usada sem
  decisão.
- **Alternatives**: Node 26 (Active LTS, suporte até 2029-04; exige confirmar
  compatibilidade com Next.js/Expo quando os produtos surgirem). Node 22 (já instalado, mas
  EOL em 2027-04 e abaixo do mínimo atual).
- **Impacto**: o ambiente local precisa de Node 24 antes da validação (bloqueio B1 no plano).

## 3. pnpm

- **Fatos**: `latest` = 12.25.1 (nova major); `latest-11` = 11.29.0; instalado 11.25.0.
- **Decision**: manter **pnpm 11.25.0** fixado em `packageManager`.
- **Rationale**: "não atualizar sem justificativa"; nenhuma necessidade atual exige 11.29 ou
  a major 12.
- **Alternatives**: 11.29.0 (só correções, sem necessidade); 12.x (major nova, risco sem
  benefício).

### Configuração (fonte: pnpm.io, `docs/settings.md` e `supply-chain-security.md`)

- "Only auth, registry, TLS, proxy, and `local-address` settings are read from `.npmrc`.
  All other settings are configured in `pnpm-workspace.yaml`." → **Decision**: as
  configurações do projeto ficam em `pnpm-workspace.yaml`; o `.npmrc` vazio é removido.
- Defaults de supply chain documentados: `strictDepBuilds` (ativo; falha se dependência
  tiver build script não permitido em `allowBuilds`), `blockExoticSubdeps` (ativo),
  `minimumReleaseAge` = 1440 min, `trustPolicy` = `off`.
- **Decision**: declarar explicitamente em `pnpm-workspace.yaml`: `minimumReleaseAge: 1440`,
  `trustPolicy: no-downgrade`, verificação estrita de engines e prefixo de versão exato.
  Os nomes exatos das chaves de engine e de prefixo DEVEM ser confirmados na documentação
  `version-11.x` durante a implementação (a consulta foi feita na documentação `main`) e
  verificados com `pnpm config get <chave>`.
- **Rationale**: tornar explícitos os controles de supply chain (OWASP A06/A08) e falhar cedo
  com Node incompatível.
- **Alternatives**: confiar nos defaults (invisível na revisão); `.npmrc` (não lido pelo
  pnpm 11 para essas chaves).

### Workspace globs

- **Decision**: manter `apps/*/*`, `packages/shared/*`, `packages/products/*/*`.
- **Rationale**: correspondem exatamente à estrutura da Constitution; validados pelo
  `pnpm ls -r`. Profundidade fixa: um pacote em outra profundidade não é reconhecido — a
  verificação de fronteiras (§6) sinaliza `package.json` fora das localizações válidas.

## 4. Turborepo

- **Fatos**: `latest` = 2.11.13 (instalado); canary 2.11.14 ignorada.
- **Decision**: manter 2.11.13, **fixado exatamente** (remover `^`).
- Tarefas: `build`, `lint`, `typecheck`, `test`, `dev`, `clean` (renomear `check-types` →
  `typecheck`, conforme o plano do responsável).
- **Decisions de configuração**:
  - `build`: `dependsOn: ["^build"]`, `outputs: ["dist/**"]` (saída genérica). Outputs de
    framework (`.next/**`, etc.) e `inputs: .env*` saem da raiz; cada aplicação os declara em
    seu próprio `turbo.json` (Package Configurations, `extends: ["//"]`).
  - `lint`, `typecheck`, `test`: sem `dependsOn` (remover `^lint`/`^check-types`, que são
    dependências artificiais). Se um pacote precisar de tipos gerados por build de outro,
    adiciona `dependsOn: ["^build"]` no seu `turbo.json`.
  - `dev`: `cache: false`, `persistent: true`. `clean`: `cache: false`.
  - Sem remote cache, sem `globalEnv`/`passThroughEnv` (modo de env estrito padrão do
    Turborepo 2 mantém variáveis fora do hash e do ambiente das tasks).
- **Telemetria**: o Turborepo coleta telemetria anônima. **Decision**: documentar o opt-out
  (`turbo telemetry disable` ou `TURBO_TELEMETRY_DISABLED=1`) no README e no ADR de
  segurança; não forçar por configuração.
- **`turbo boundaries`** — docs empacotadas: "Reference for the **experimental** `turbo
boundaries` command". **Rejeitado**: o responsável vetou recursos experimentais.

## 5. TypeScript

- **Fatos**: `latest` = 7.0.2 (2026-07-08); `rc` 7.0.1-rc; `beta` 7.1.0-beta.
  `typescript-eslint@8.74.0` declara peer `typescript >=4.8.4 <6.1.0` → **não suporta TS 7**
  (motivo de o ESLint atual usar `@babel/eslint-parser`).
- Teste real (diretório temporário, `tsc` 7.0.2): as opções `strict`, `noImplicitAny`,
  `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`,
  `forceConsistentCasingInFileNames`, `esModuleInterop`, `isolatedModules`,
  `resolveJsonModule`, `skipLibCheck`, `target ES2022`, `module/moduleResolution NodeNext`
  compilam sem erro. Sem arquivos de entrada, `tsc` falha com `TS18003` → **não** há
  `typecheck` na raiz.
- **Decision**: manter TS 7.0.2. Manter o pacote existente `@nativcode/typescript-config`
  apenas com `base.json` (remover `nextjs.json` e `react-library.json`). Base = opções acima
  - `lib: ["ES2022"]` (remove `DOM`, específico de runtime); remover `declaration`/
    `declarationMap` (opções de emissão, definidas por pacotes que emitem).
- **Rationale**: o pacote já existe e é consumido por `workspace:*`, sem caminho relativo
  entre workspaces; facilita extração (NFR-015).
- **Alternatives**: `tsconfig.base.json` na raiz (proposto pelo responsável) — rejeitado,
  pois exigiria `extends: "../../../tsconfig.base.json"` (caminho relativo para fora do
  workspace, vedado pelo próprio plano, §6) e dificulta a extração. Lint com type-check via
  typescript-eslint — indisponível para TS 7.

## 6. Fronteiras entre produtos (FR-013)

- **Decision**: script **sem dependências** (`scripts/check-boundaries.mjs`, só módulos
  nativos do Node), executado pelo `pnpm lint` antes do `turbo run lint`. Verifica:
  1. cada `package.json` está numa localização válida (`apps/<produto>/<app>`,
     `packages/products/<produto>/<modulo>`, `packages/shared/<nome>`);
  2. nomes únicos e com escopo `@nativcode/`;
  3. dependências internas declaradas com `workspace:`;
  4. regras de dependência (aplicação → próprio produto + shared; módulo de produto →
     próprio produto + shared, nunca aplicações; shared → só shared; nada depende de
     aplicação);
  5. ausência de ciclos entre pacotes do workspace;
  6. imports relativos em código-fonte que saem do diretório do pacote.
- Imports de pacotes **não declarados** são barrados pelo isolamento padrão do pnpm
  (`node_modules` sem hoisting de dependências não declaradas) na resolução em build/
  typecheck; isso é documentado, não reimplementado.
- Testes do script: `node:test` (nativo, zero dependências), criando workspaces fictícios em
  diretório temporário durante o teste — nada é versionado como aplicação de exemplo.
- **Alternatives**: `turbo boundaries` (experimental); `eslint-plugin-boundaries` ou
  `dependency-cruiser` (dependências novas, ferramentas de análise "complexas" que o plano
  pede para evitar); apenas convenção + revisão (rejeitado na clarificação Q1).

## 7. ESLint e auditoria de dependências

- `pnpm audit` (2026-12-02): todas as ocorrências vêm de `@nativcode/eslint-config`:
  - via `eslint-plugin-react-hooks`: `zod <4.6.6` (alta, GHSA-mrhx-c7xc-m3w5);
  - via `@next/eslint-plugin-next`: `picomatch <2.3.2` (alta GHSA-c2c7-rcm5-vvqj, moderada
    GHSA-3v7f-55p6-f55p);
  - via `eslint` 10.9.1: `cross-spawn >=7.0.0 <7.1.0` (**crítica**, Windows,
    GHSA-ghv9-86vm-4v8m), `flatted` (2 altas: GHSA-25h7-pfq9-p65f, GHSA-rf6f-7fwh-wjgh),
    `minimatch` (2 moderadas), `@humanfs/node` (moderada).
- **Decision**: (1) remover presets `next-js`/`react-internal` e suas dependências
  exclusivas (`@next/eslint-plugin-next`, `eslint-plugin-react-hooks`, `globals`) — elimina
  `zod` e `picomatch`; (2) reauditar; se persistirem as de `eslint`, atualizar `eslint` (e
  `@eslint/js` se necessário) para a última 10.x estável (`10.16.0` hoje) com justificativa
  de segurança; (3) se ainda persistirem, usar `overrides` do pnpm só para os transitivos
  corrigidos, registrado no ADR de dependências; (4) o que restar é documentado como risco
  aceito de ferramenta de desenvolvimento, sem ocultar o alerta.
- Remover `eslint-plugin-only-warn` (**aprovado em 2026-12-02**): hoje todo erro de lint vira aviso e o
  `lint` nunca falha, o que esvazia o gate de qualidade (Constitution VII).
- Manter `@babel/eslint-parser` + `@babel/preset-typescript` (única opção compatível com TS 7
  sem type-aware linting) e `eslint-plugin-turbo`.

## 8. Segurança e Git

- `.gitignore`: trocar as entradas específicas de `.env` por `.env` + `.env.*` com exceção
  `!.env.example`; adicionar `*.key`, `*.p12`, `*.pfx`, `*.tsbuildinfo`, `.eslintcache`.
- `.gitattributes`: `* text=auto eol=lf` (NFR-016).
- Varredura de secrets: sem ferramenta nova nesta fase; verificação por `git grep` de
  padrões e de arquivos sensíveis rastreados (quickstart). Recomendação ao responsável:
  ativar _secret scanning_ e _push protection_ do GitHub (configuração do repositório,
  fora do código). Automação fica para a spec de CI.
- Referência OWASP: **OWASP Top 10:2025** (A03 Software Supply Chain Failures, A02 Security
  Misconfiguration, A08 Software or Data Integrity Failures são os aplicáveis). Versão a
  confirmar em owasp.org pelo responsável no ADR de segurança; nenhuma conformidade integral
  é declarada.

## 9. Limitações da pesquisa

- A documentação do pnpm consultada é a da branch `main`; existe `version-11.x`. Nomes de
  chaves sem confirmação na 11.x estão marcados para verificação na implementação.
- Compatibilidade Windows/Linux não foi testada (só macOS disponível).
- A numeração OWASP 2025 foi informada de memória e deve ser confirmada na fonte oficial.
- Nenhuma validação de instalação foi feita com Node 24 (não instalado localmente).
