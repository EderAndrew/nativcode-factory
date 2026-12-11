# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Monorepo da fábrica de produtos NativCode. Cada produto é independente, pequeno e resolve
uma dor principal.

## Fonte das regras

- **Constitution**: [`.specify/memory/constitution.md`](.specify/memory/constitution.md).
  Ela prevalece sobre este arquivo, planos, specs e templates. Em caso de conflito, siga a
  Constitution e aponte o conflito.
- **Especificações**: `specs/<feature>/` (`spec.md`, `plan.md`, `tasks.md`), geradas pelo
  Spec Kit.
- **Segurança**: [`SECURITY.md`](SECURITY.md) e [`docs/security/`](docs/security/README.md).
- **Decisões**: ADRs em [`docs/adr/`](docs/adr/README.md) (formato, estados e índice).
- **Stack**: catálogo na seção "Stack tecnológica e arquitetura progressiva" da
  Constitution (Next.js + shadcn/ui + Tailwind, Zod, TanStack Query, Drizzle + PostgreSQL,
  NestJS, Expo, Vitest/Playwright). É um catálogo de opções, não uma lista de instalações:
  cada dependência entra só quando houver necessidade atual.
- **Turborepo**: siga [`AGENTS.md`](AGENTS.md) antes de alterar configuração ou comandos do
  Turborepo.

@AGENTS.md

## Fluxo de trabalho (Spec Kit)

Nenhuma implementação sem spec aprovada. Ordem:

1. `/speckit-specify`: dor, público, escopo mínimo, exclusões, critérios de aceitação,
   hipótese comercial.
2. `/speckit-clarify`: quando houver ambiguidades relevantes.
3. `/speckit-plan`: arquitetura mínima (nível A, B ou C), riscos de segurança, testes,
   identidade do produto.
4. `/speckit-tasks`, depois `/speckit-analyze` antes de implementar.
5. `/speckit-implement`: incremental, com lint, typecheck, testes e build.

Mudança de escopo durante a implementação: pare e atualize a spec antes de continuar.

Níveis de arquitetura (Constitution):

- **A — Micro App**: Next.js, UI e regras locais; sem backend dedicado nem banco por padrão.
- **B — Micro-SaaS**: Next.js com server-side e persistência quando necessários; NestJS
  só se uma API dedicada se justificar.
- **C — Multiplataforma**: Expo quando a necessidade nativa for validada.

Subir de nível não é obrigatório; comece pelo menor nível que resolve a dor.

## Regras para agentes

- Não inventar requisitos, ampliar escopo ou declarar testes executados sem evidência
  (saída real dos comandos).
- Não criar diretórios, pacotes, abstrações ou dependências antes de uma necessidade atual.
- Produtos não importam código interno de outros produtos; `packages/shared/*` nunca
  depende de produtos.
- Não acessar secrets sem necessidade; nunca registrar secrets ou dados pessoais em código,
  logs, commits ou specs.
- Não publicar, fazer deploy, alterar bancos remotos ou executar ações destrutivas sem
  autorização explícita.
- Não enviar dados pessoais ou código confidencial a serviços externos sem permissão.
- Decisões que exigem ADR (arquitetura, autenticação, persistência, pagamentos, deploy,
  exceções etc.) devem ser propostas como ADR, não aplicadas silenciosamente.
- **Interface web**: sempre que for criar ou alterar uma tela (página, rota, modal,
  formulário, componente visível), inclusive dentro de uma feature nova, de uma correção
  ou de um ajuste de layout, consulte antes a skill `modern-web-guidance` e aplique as
  recomendações que se encaixam no caso. Vale para qualquer produto e em qualquer etapa do
  Spec Kit em que a interface for desenhada ou implementada (`/speckit-plan`,
  `/speckit-implement`). Se a skill não estiver disponível, avise antes de continuar.
  Instalação (global, sem telemetria), fora do repositório:
  `DISABLE_TELEMETRY=1 npx modern-web-guidance@latest install -g -a claude-code -y`.
- **Direção visual**: a skill `gemini-frontend-design` (versionada em
  `.claude/skills/`) complementa a `modern-web-guidance`, sem substituí-la: use as duas
  juntas ao criar ou alterar uma tela. A `gemini-frontend-design` orienta a estética
  (direção visual, tipografia, cor, composição, movimento); a `modern-web-guidance`
  prevalece em acessibilidade, recursos da plataforma e implementação. Nenhuma das duas
  prevalece sobre a Constitution, a spec, os contratos ou a referência visual aprovada de
  um produto: quando a skill recomendar algo que contraria uma decisão registrada (ex.:
  seções numeradas, selos ou o travessão do título do PrintCost), siga a decisão e, se
  a recomendação parecer melhor, proponha a mudança na spec. Reinstalação:
  `npx ctx7@0.4.4 skills install /google-gemini/demolab gemini-frontend-design --claude`
  (o comando `skills` saiu do ctx7 a partir da 0.4.5).

## Estrutura

Criada incrementalmente, conforme os produtos avançam. Hoje existe:

```text
apps/precifica/web                 # @nativcode/precifica-web (Next.js, exportação estática; ADR 0005)
apps/reciboja/web                  # @nativcode/reciboja-web (Next.js, exportação estática, PDF no navegador; ADR 0009)
apps/orcapro/web                   # @nativcode/orcapro-web (Next.js, exportação estática, PDF com jsPDF sob demanda; ADR 0010, spec 007)
apps/printcost/web                 # @nativcode/printcost-web (Next.js, exportação estática, frações exatas; ADR 0011, spec 008; unidade `printcost`)
apps/lucromarket/web               # @nativcode/lucromarket-web (Next.js, exportação estática, inteiros seguros; ADR 0013, spec 009; unidade `lucromarket`)
apps/site/web                      # @nativcode/site-web (site institucional; exceção de nome, ADR 0006)
apps/site/api                      # @nativcode/site-api (envio do formulário de contato; ADR 0007)
packages/shared/csp-estatica       # @nativcode/shared-csp-estatica (CSP por página no build; spec 005)
packages/shared/eslint-config      # @nativcode/eslint-config
packages/shared/typescript-config  # @nativcode/typescript-config
infra/                             # publicação em produção (não é pacote do workspace; ADR 0008)
.github/workflows/principal.yml    # única workflow: verificar + publicar/reverter por unidade
```

O `build` dos apps web roda `next build` e depois `csp-estatica out --form-action …`,
que grava a CSP de cada página exportada (hashes dos scripts inline). Por isso a CSP vale
só para o `out/` gerado pelo build completo, não para o `next dev`.

Publicação (spec 005, ADR 0008, `infra/README.md`): em PR para `main` roda só a verificação,
que nunca lê segredos (ADR 0012): `checagens` (lint, typecheck, testes, build, pacotes),
`e2e` (um runner por app, sobre o pacote que será publicado; em PR só os apps afetados,
`infra/ci/apps-e2e.mjs`) e o `verificar`, que junta tudo e é o check exigido na `main`. Em push na `main`, cada unidade (`site`, `site-api`,
`precifica`, `reciboja`, `orcapro`, `printcost`, `lucromarket`) é empacotada (`infra/ci/empacotar.mjs`) e publicada apenas se mudou desde a
versão no ar (`infra/ci/precisa-publicar.mjs`); depois roda o smoke test
(`infra/ci/smoke.mjs`), e uma falha reverte a unidade. O `workflow_dispatch` aceita
`publicar` ou `reverter`. No servidor, a chave da CI só executa
`infra/servidor/publicar.mjs` (comando forçado). Nginx, pm2 e a conta são configurados à
mão: a CI nunca aplica `infra/` no servidor. As actions ficam fixadas pelo SHA (regra das
24 h, ADR 0003). A unidade `reciboja` emenda o ADR 0008 (ADR 0009) e grava um registro
de visitas sem IP; as unidades `orcapro` (spec 007, ADR 0010), `printcost` (spec 008, ADR 0011) e
`lucromarket` (spec 009, ADR 0013) seguem o mesmo padrão. A contagem diária das quatro é
`infra/servidor/visitas.sh <reciboja|orcapro|printcost|lucromarket> [dias]` (no PrintCost
e no LucroMarket, com a coluna dos cálculos, sinal `GET /uso/calculo`).

Destino de cada coisa nova:

- App de produto: `apps/<produto>/web | api | mobile`
- Módulos de produto: `packages/products/<produto>/<modulo>`
- Biblioteca compartilhada comprovadamente reutilizável: `packages/shared/<nome>`

Pacotes usam o escopo `@nativcode/`; pacotes de produto usam `@nativcode/<produto>-<modulo>`.
Os globs de `pnpm-workspace.yaml` (`apps/*/*`, `packages/shared/*`,
`packages/products/*/*`) exigem exatamente essa profundidade de diretório.

Configs compartilhadas (adicione como dependência `workspace:*`):

- ESLint (flat config, ESM): `@nativcode/eslint-config/base` (único preset). Erros de lint
  falham a tarefa.
- TypeScript: estenda `@nativcode/typescript-config/base.json` (único preset): `strict`,
  `noUncheckedIndexedAccess`, `noImplicitOverride`, `lib` `ES2022` sem `DOM`,
  `module`/`moduleResolution` `NodeNext`. Cada aplicação acrescenta `DOM`, `jsx`,
  `Bundler` etc. no próprio `tsconfig.json` (README, "Bibliotecas compartilhadas").

## Comandos

Gerenciador: pnpm 11.25.0 (`packageManager`). Node 24 (`.nvmrc`; rode `nvm use`).

```sh
pnpm install --frozen-lockfile
pnpm lint && pnpm typecheck && pnpm test && pnpm build   # verificação completa
pnpm exec turbo run build --filter=<pacote>...           # um pacote e suas dependências
pnpm format:check                                        # Prettier em **/*.{ts,tsx,md}
pnpm format                                              # corrige a formatação
pnpm clean                                               # artefatos e .turbo/
```

Tasks do Turborepo (`turbo.json`): `build` (depende de `^build`, outputs `dist/**`),
`lint`, `typecheck` e `test` (sem dependências entre pacotes), `dev` (sem cache,
persistente) e `clean` (sem cache). Hoje `@nativcode/precifica-web`,
`@nativcode/reciboja-web`, `@nativcode/orcapro-web`, `@nativcode/printcost-web`,
`@nativcode/lucromarket-web` e `@nativcode/site-web` declaram essas tarefas; o `turbo.json` de cada um acrescenta os
outputs `.next/**` e `out/**` e a tarefa `test:e2e` (depende de `build`, sem cache).
`@nativcode/site-api` declara só `lint`, `typecheck`, `test` e `clean` (TypeScript
executado direto pelo Node, sem build).

`pnpm lint` roda antes `scripts/check-boundaries.mjs` (fronteiras entre produtos; regras
no README, seção "Fronteiras entre produtos"). `pnpm test` roda antes, com `node:test`, os testes dele
e os de `infra/**/*.test.mjs`; para rodar só um deles:
`node --test scripts/check-boundaries.test.mjs` ou
`node --test infra/ci/precisa-publicar.test.mjs`.

`infra/` (sem build nem dependências; servidor e GitHub só pelo responsável,
`infra/README.md`):

```sh
node --test "infra/**/*.test.mjs"                       # todos os testes de infra/
shellcheck infra/servidor/levantamento.sh               # também roda no job verificar
shellcheck infra/servidor/visitas.sh
node infra/ci/empacotar.mjs site apps/site/web/out /tmp/site.tar.gz   # + .sha256
```

Rollback: automático quando o smoke test falha; manual pelo `workflow_dispatch` com
`reverter` e uma unidade (sem `versao`, volta para a anterior) ou, sem a CI, pelo
servidor (`infra/README.md`, "Rollback").

Precifica (Vitest no domínio, Playwright + axe nos E2E):

```sh
pnpm --filter @nativcode/precifica-web exec vitest run src/domain/copy-text.test.ts -t "Cenário 2"
pnpm exec turbo run test:e2e --filter=@nativcode/precifica-web   # build + E2E (Chromium)
pnpm --filter @nativcode/precifica-web exec playwright test e2e/us5-copiar.spec.ts --project=celular
```

ReciboJá (Vitest no domínio e no PDF, com o texto extraído por `pdfjs-dist`; Playwright +
axe nos E2E, projetos `celular` 320 px e `computador`; porta 4175):

```sh
pnpm --filter @nativcode/reciboja-web exec vitest run src/domain/extenso.test.ts
pnpm exec turbo run test:e2e --filter=@nativcode/reciboja-web    # build + E2E (Chromium)
pnpm --filter @nativcode/reciboja-web exec playwright test e2e/us6-privacidade.spec.ts --project=celular
```

OrçaPro (Vitest no domínio, paginação, arquivo JSON e PDF; Playwright + axe nos E2E,
projetos `celular` 320 px, `celular-390` e `computador`; porta 4176). O projeto
`evidencias` (capturas e PDFs) fica fora do `test:e2e`. `src/domain/metricas-inter.ts` é
gerado: se as fontes do PDF em `public/fontes/` mudarem, rode `metricas` (o teste
`metricas-inter.test.ts` falha enquanto a tabela estiver desatualizada):

```sh
pnpm --filter @nativcode/orcapro-web exec vitest run src/domain/paginar.test.ts
pnpm exec turbo run test:e2e --filter=@nativcode/orcapro-web     # build + E2E (Chromium)
pnpm --filter @nativcode/orcapro-web evidencias                  # exige o build
pnpm --filter @nativcode/orcapro-web metricas
```

PrintCost (Vitest no domínio, ambiente Node; Playwright + axe nos E2E, projetos `celular`
320 px, `celular-390` e `computador`; porta 4177). O build usa `--form-action none`:

```sh
pnpm --filter @nativcode/printcost-web exec vitest run src/domain/calcular.test.ts
pnpm exec turbo run test:e2e --filter=@nativcode/printcost-web   # build + E2E (Chromium)
```

LucroMarket (Vitest no domínio, ambiente Node, em inteiros seguros; Playwright + axe nos
E2E, projetos `celular` 320 px, `celular-390` e `computador`; porta 4178). O build usa
`--form-action none`. No CI, `e2e/desempenho.spec.ts` roda num passo próprio
(`E2E_SEM_DESEMPENHO=1` o deixa fora do passo E2E paralelo):

```sh
pnpm --filter @nativcode/lucromarket-web exec vitest run src/domain/calcular.test.ts -t "REF"
pnpm exec turbo run test:e2e --filter=@nativcode/lucromarket-web # build + E2E (Chromium)
pnpm --filter @nativcode/lucromarket-web exec playwright test e2e/us4-comparar.spec.ts --project=celular
```

Site institucional (Vitest no conteúdo e na renderização, Playwright + axe nos E2E; porta
4174; os E2E sobem também o serviço de envio, porta 4311, gravando as mensagens em
arquivo). Antes de publicar, `verify:release` falha até receber `--envio-confirmado`
(dado por quem publica depois de `verificar` e `enviar-teste` no servidor):

```sh
pnpm --filter @nativcode/site-web exec vitest run src/content/derive.test.ts -t "secaoProdutos"
pnpm exec turbo run test:e2e --filter=@nativcode/site-web        # build + E2E (Chromium)
pnpm --filter @nativcode/site-web verify:release
```

Produtos entram no site só pelo registro `apps/site/web/src/content/produtos.ts`.

Serviço de envio do contato (`apps/site/api`, Vitest; variáveis, Gmail, pm2 e Nginx no
README dele). O destino e a senha SMTP ficam só em variáveis de ambiente fora do
repositório; testes usam `@exemplo.test`:

```sh
pnpm --filter @nativcode/site-api exec vitest run src/limites.test.ts
pnpm --filter @nativcode/site-api verificar        # variáveis + autenticação SMTP, sem enviar
pnpm --filter @nativcode/site-api enviar-teste     # envia a mensagem de teste ao destino
```

`test:e2e` **não** roda no `pnpm test` da raiz (exige build e navegador). Antes do primeiro
E2E: `pnpm --filter @nativcode/precifica-web exec playwright install chromium` (o mesmo
Chromium serve a todos os apps).

Antes de declarar uma tarefa concluída: lint, typecheck, testes e build do produto afetado,
com a saída real verificada.

## Testes de tela e de velocidade (MCP `chrome-devtools`)

Use o MCP `chrome-devtools` (instalado no escopo de usuário) para adiantar as tarefas
**(responsável)** que pedem olhar telas, como a revisão visual e as verificações manuais
(ex.: T054 e T071 da spec 008), e para medir a velocidade. O agente produz evidências
(capturas, números, problemas achados); a **aprovação** continua com o responsável. Não
marque essas tarefas como feitas: registre as evidências no `validation.md` da spec como
"pré-verificação pelo agente" e deixe a tarefa aberta.

Alvo: o build estático, não o `next dev` (a CSP e o desempenho só valem no `out/`). Rode o
`build` do app e sirva com `node apps/<produto>/web/e2e/serve-static.mjs <porta>` (dentro
de `apps/<produto>/web`; portas na seção Comandos), ou use a URL de produção quando a
unidade já estiver no ar. O servidor local **não comprime** (o Nginx de produção usa
gzip): com rede lenta, os tempos locais saem pessimistas. Declare isso junto dos números.

Telas: capture cada estado relevante (vazio, preenchido, erro, exemplo, resultado copiado)
nos dois temas, em 320, 390 e 1440 px, e confira contra a referência visual e as
"Diferenças deliberadas" da spec. Confira também console sem erros e sem violação de CSP, e
rede sem requisições inesperadas (privacidade).

Velocidade: para cada perfil, recarregue com o cache desativado e registre LCP, CLS, INP
(ou o tempo da interação principal, ex.: digitar → novo resultado) e o JS transferido:

| Perfil                | Viewport | Rede       | CPU |
| --------------------- | -------- | ---------- | --- |
| Computador atual      | 1440 px  | sem limite | 1×  |
| Computador antigo     | 1440 px  | Fast 4G    | 4×  |
| Celular intermediário | 390 px   | Slow 4G    | 4×  |
| Celular antigo        | 320 px   | 3G (Slow)  | 6×  |

As metas são as da spec ou do plano do produto (ex.: spec 008: LCP ≤ 2,5 s, INP ≤ 200 ms,
CLS ≤ 0,1, atualização ≤ 100 ms com CPU 4×). Um perfil acima da meta vira achado no
`validation.md`, não correção silenciosa. O que o Chrome não cobre (leitor de tela, Safari,
Firefox, iOS, aparelho real, usabilidade com pessoas) fica com o responsável.

## Infraestrutura na Hostinger (MCP `hostinger`)

O MCP `hostinger` (`https://mcp.hostinger.com`, escopo local) é o caminho para o que a
API da Hostinger cobre. A conta tem um só VPS (KVM 2, Ubuntu 24.04) para todas as
unidades e para o outro sistema; não há plano de hospedagem web.

- **Publicação: continua pela CI** (ADR 0008, `infra/README.md`). Não publique pelo MCP
  (`hosting_deploy`, `vps_docker_create` etc.): o VPS não usa Docker nem hospedagem web,
  e o deploy pelo MCP pularia `verificar`, smoke test e rollback. Mudar isso exige ADR.
- **Pelo MCP**: DNS (registros `A` dos subdomínios novos, sempre sem `AAAA`), consultas ao
  VPS (estado, ações, firewall, chaves), e snapshot do VPS antes de um passo do
  responsável que mexa no servidor (ex.: Nginx), como apoio ao **Desfazer**.
- Leitura (`execute-read`) pode ser usada para conferir passos e registrar evidência no
  `validation.md`, sem IP. Escrita ou operação destrutiva (DNS, snapshot, firewall) só
  com autorização explícita do responsável para aquela ação. O MCP não roda comandos
  dentro do VPS: os passos no servidor (Nginx, certbot, pastas, `publicar.mjs`) são feitos
  por SSH de administrador, pelo responsável ou pelo agente quando ele liberar o acesso
  (como na T082 da spec 007).
