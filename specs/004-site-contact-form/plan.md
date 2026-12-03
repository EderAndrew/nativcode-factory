# Implementation Plan: Formulário de contato do site institucional

**Branch**: `004-site-contact-form` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/004-site-contact-form/spec.md`

## Summary

A seção "Vamos conversar?" troca o link de e-mail por um formulário (e-mail, título,
mensagem) que envia sem sair do site. O site continua **exportação estática**; o envio vai
por `POST /api/contato` (mesmo domínio) a um **serviço Node pequeno e separado**,
`apps/site/api`, que roda no servidor existente sob o pm2, atrás do Nginx, valida com
**Zod**, protege com isca e limites em memória e repassa por **SMTP (Nodemailer)** ao
destino guardado só em variável de ambiente. Funciona sem JavaScript (redireciona para
páginas estáticas de resultado) e com JavaScript (resposta no lugar, acessível). Detalhes
em [research.md](research.md); decisão estrutural no
[ADR 0007](../../docs/adr/0007-site-contact-service.md) (proposto).

## Technical Context

**Language/Version**: TypeScript 7.0.2 (raiz), Node.js 24 LTS (`.nvmrc`). O serviço
executa `.ts` direto (remoção de tipos nativa), sem build.

**Primary Dependencies**:

| Pacote              | Onde                  | Versão        | Tipo | Justificativa                                     |
| ------------------- | --------------------- | ------------- | ---- | ------------------------------------------------- |
| `nodemailer`        | `@nativcode/site-api` | 10.6.3        | prod | Envio SMTP (research §4); MIT-0, sem dependências |
| `zod`               | `@nativcode/site-api` | 4.6.7         | prod | Validação na fronteira (research §6); = Precifica |
| `@types/node`       | `@nativcode/site-api` | 24.19.4       | dev  | Tipos do Node (= site)                            |
| `vitest`, `vite`    | `@nativcode/site-api` | 5.1.2, 8.4.1  | dev  | Testes (= site)                                   |
| `eslint`            | `@nativcode/site-api` | 10.16.0       | dev  | Lint (= site)                                     |
| configs da fundação | `@nativcode/site-api` | `workspace:*` | dev  | ESLint e TypeScript                               |

O site (`@nativcode/site-web`) não ganha dependências. Não adotados: NestJS, Fastify,
Express, React Hook Form, captcha, biblioteca de logs, `tsx` (research §2, §3, §6, §10).
Reconferir a regra das 24 h do ADR 0003 na instalação.

**Storage**: nenhum. Contagens de envio só em memória (janela de 1 h).

**Testing**: Vitest no serviço (unidade + integração HTTP com transporte de teste);
Vitest e Playwright + axe no site, com o serviço real e transporte em arquivo nos E2E;
envio real ao Gmail como verificação manual (quickstart §5).

**Target Platform**: site como arquivos estáticos (navegadores modernos); serviço em
Linux com Node 24, pm2 e Nginx (servidor do responsável na Hostinger).

**Project Type**: site estático + serviço HTTP mínimo (1 endpoint + saúde).

**Performance Goals**: resposta ao visitante ≤ 10 s (NFR-005); JavaScript do site dentro
do orçamento da spec 003 (≤ 190 KB gzip em `out/index.html`); serviço com memória
estável para não competir com o sistema existente: crescimento de até 30 MB depois de 100
envios e total abaixo de 160 MB (medido na implementação: ~113 MB na partida, dos quais
~43 MB são o Node vazio, ~35 MB Nodemailer e Zod e o restante a remoção de tipos do
TypeScript).

**Constraints**: destino nunca no navegador, repositório ou logs; 0 requisições a outros
domínios; 0 requisições antes do envio; WCAG 2.2 AA; funciona sem JavaScript; serviço só em
`127.0.0.1`.

**Scale/Scope**: 1 formulário, 3 páginas estáticas de resultado, 1 serviço (~5 módulos),
volume esperado de poucas mensagens por dia.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio / regra                        | Situação        | Evidência no plano                                                                                                               |
| ---------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| I. Simplicidade                          | ✅              | 3 campos; sem persistência, painel, captcha; serviço sem framework                                                               |
| II. Independência (INEGOCIÁVEL)          | ✅              | `apps/site/api` não importa o site nem o Precifica; o site só chama a URL; limites duplicados, não compartilhados                |
| III. Engenharia pragmática               | ✅              | Funções puras testáveis + servidor fino; sem camadas nem abstrações                                                              |
| IV. Spec-driven                          | ✅              | Spec 004 com mudanças da 003 explícitas e aprovadas; plano; tarefas a seguir                                                     |
| V. Segurança e privacidade (INEGOCIÁVEL) | ✅ com registro | Validação no servidor, isca, limites, origem, segredos fora do repo, logs sem dados; OWASP em research §15                       |
| VI. Design centrado no usuário           | ✅              | modern-web-guidance (`forms`, `accessible-error-announcement`, `validate-input-after-interaction`); WCAG 2.2 AA; sem JS funciona |
| VII. Qualidade verificável               | ✅              | Vitest nos dois pacotes, Playwright + axe; lint, typecheck, testes, build                                                        |
| VII. CI identifica produtos afetados     | ⏳ dependência  | Spec de CI pendente (ADR 0002), como 002 e 003                                                                                   |
| VIII. Experimentação comercial           | ✅              | Hipótese e métrica (mensagens/mês na caixa de entrada) sem rastrear visitantes                                                   |
| Stack: catálogo e necessidade atual      | ⚠️ desvio       | Serviço sem NestJS (catálogo: "API dedicada... que justifique"); Nodemailer fora do catálogo. ADR 0007                           |
| Níveis de arquitetura                    | ⚠️ registrado   | O site deixa de ser só nível A: uma parte com servidor, isolada. ADR 0007                                                        |
| Monorepo: `apps/<produto>/api`           | ⚠️ exceção      | `apps/site/api` estende a exceção de nomenclatura do ADR 0006. ADR 0007                                                          |
| ADRs                                     | ⏳ proposto     | ADR 0007 proposto; implementação só depois de aceito pelo responsável                                                            |
| DoD                                      | ⏳              | Publicação, rollback e smoke test na spec de publicação; métricas: contagem manual na caixa de entrada                           |

**Resultado do gate (antes da Fase 0)**: aprovado com os desvios justificados em
Complexity Tracking e condicionado à aceitação do ADR 0007.

**Reavaliação após a Fase 1**: aprovado. O design não adicionou persistência, terceiros
no navegador nem dependência além de Nodemailer e Zod; o envio sem JavaScript usa páginas
estáticas, mantendo o site como exportação estática.

## Project Structure

### Documentation (this feature)

```text
specs/004-site-contact-form/
├── spec.md
├── plan.md              # este arquivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   ├── api.md           # POST /api/contato, saúde, scripts, logs
│   └── ui.md            # formulário, mensagens, páginas de resultado, Política
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (não criado aqui)
docs/adr/0007-site-contact-service.md   # proposto
```

### Source Code (repository root)

```text
apps/site/api/                        # @nativcode/site-api (novo)
├── package.json                      # start, verificar, enviar-teste, lint, typecheck, test, clean
├── tsconfig.json                     # base + erasableSyntaxOnly, allowImportingTsExtensions, noEmit
├── eslint.config.mjs
├── vitest.config.ts
├── .env.example                      # nomes das variáveis, sem valores
├── README.md                         # operação: pm2, exemplo de Nginx, scripts
├── scripts/
│   ├── verificar.ts
│   └── enviar-teste.ts
└── src/
    ├── configuracao.ts (+ .test.ts)  # leitura e validação das variáveis
    ├── validacao.ts (+ .test.ts)     # schema Zod dos campos
    ├── limites.ts (+ .test.ts)       # janela por IP e total, relógio injetado
    ├── email.ts (+ .test.ts)         # monta a mensagem; cria o transporte
    ├── contato.ts (+ .test.ts)       # trata a requisição → resposta (sem HTTP)
    ├── servidor.ts                   # node:http, roteamento, leitura do corpo
    └── servidor.test.ts              # integração HTTP

apps/site/web/                        # @nativcode/site-web (alterado)
├── scripts/verify-release.mjs        # deixa de exigir contato.email (FR-020)
├── e2e/serve-static.mjs              # encaminha /api/contato ao serviço de teste
├── e2e/us6-contato.spec.ts           # reescrito para o formulário
├── e2e/contato-sem-js.spec.ts        # novo
├── e2e/us2-corrigir.spec.ts          # novo
├── e2e/us3-antispam.spec.ts          # novo
├── e2e/us3-acessar.spec.ts, privacidade-e-rede.spec.ts   # "nenhum outro formulário"
└── src/
    ├── components/contact.tsx        # seção com o formulário
    ├── components/contact-form.tsx   # componente cliente ("use client")
    ├── content/contato.ts (+ .test.ts) # textos e limites do formulário
    ├── content/site.ts               # remove contato.email
    ├── content/derive.ts             # remove linkDeContato e email do JSON-LD
    ├── components/site-footer.tsx    # sem e-mail
    ├── app/privacidade/page.tsx      # seção "Formulário de contato"
    ├── app/contato/{enviado,erro,aguarde}/page.tsx
    └── app/globals.css               # estilos do formulário na faixa escura
```

**Structure Decision**: nova aplicação `apps/site/api` ao lado de `apps/site/web` (glob
`apps/*/*` já cobre; verificador de fronteiras trata as duas como aplicação "site").
Nenhum pacote compartilhado: os limites dos campos ficam em `content/contato.ts` no site e
no schema do serviço, conferidos por um teste de cada lado contra contracts/api.md.

## Complexity Tracking

| Violation                                    | Why Needed                                                             | Simpler Alternative Rejected Because                                             |
| -------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Parte com servidor no site (além do nível A) | Destino e senha não podem ir ao navegador (FR-010, NFR-004)            | `mailto:` expõe o destino; terceiros recebem os dados                            |
| Serviço sem NestJS (catálogo)                | Um endpoint; NestJS traria dezenas de dependências e estrutura própria | NestJS é desproporcional; servidor Next.js tiraria o site da exportação estática |
| Nodemailer (fora do catálogo)                | Envio SMTP correto e seguro                                            | SMTP à mão é arriscado; API de provedor exige DNS e conta em terceiro            |
| `apps/site/api` (exceção de nomenclatura)    | Mesma aplicação "site" do ADR 0006, agora com parte servidor           | Pasta de produto fictício confundiria; mudar o glob afetaria todo o workspace    |
