# Implementation Plan: PrintCost MVP

**Branch**: `008-printcost-mvp` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/008-printcost-mvp/spec.md`

## Summary

Calculadora de custo e preço de impressão 3D (FDM) em uma página: material, tempo e
energia, desgaste e custos adicionais opcionais, margem e taxas geram, ao vivo, o custo
total com cada componente (ou o motivo de não estar considerado), o preço sugerido, as
taxas, o lucro e a margem efetiva, com composição visual, cópia do resumo, exemplo e
configurações lembradas por opção. Abordagem: **Next.js com exportação estática** em
`apps/printcost/web` (nível A, como Precifica, ReciboJá e OrçaPro) e **nenhuma
dependência nova**; contas em **frações exatas de `bigint`**, com um único arredondamento
do custo total antes de aplicar a regra de preço do Precifica (reescrita); `useReducer`
com funções puras de interpretação e cálculo; preferências e tema em `localStorage`
validados como entrada não confiável. Publicação como sexta unidade da spec 005, contagem
de visitas e de carregamentos com cálculo válido por um pedido anônimo `GET
/uso/calculo` registrado sem IP, e entrada no site institucional depois da verificação em
produção. Interface guiada pelo **modern-web-guidance** (`<details>` não exclusivos,
validação após interação, botão de copiar com status, checkbox em vez de `switch`,
`<dialog>`, tema com `light-dark()` sem piscar, `fetch` de baixa prioridade). Detalhes em
[research.md](research.md); decisões propostas no ADR 0011 (primeira tarefa).

## Technical Context

**Language/Version**: TypeScript da raiz, Node.js 24 (`.nvmrc`).

**Primary Dependencies** (nenhuma nova; mesmas versões do OrçaPro no lockfile, research
§2):

| Pacote                                                                                       | Versão              | Tipo | Uso                             |
| -------------------------------------------------------------------------------------------- | ------------------- | ---- | ------------------------------- |
| `next`, `react`, `react-dom`                                                                 | 16.4.6, 19.3.1      | prod | Exportação estática             |
| `class-variance-authority`, `clsx`, `tailwind-merge`                                         | 0.7.1, 2.1.1, 3.7.3 | prod | Componentes no padrão shadcn/ui |
| `tailwindcss`, `@tailwindcss/postcss`                                                        | 4.3.5               | dev  | Estilo                          |
| `vitest`, `vite`                                                                             | 5.1.2, 8.4.1        | dev  | Domínio                         |
| `@playwright/test`, `@axe-core/playwright`                                                   | 1.65.2, 4.14.1      | dev  | E2E e acessibilidade            |
| `eslint`, `eslint-plugin-react-hooks`, `@types/*`                                            | as do OrçaPro       | dev  | Lint e tipos                    |
| `@nativcode/eslint-config`, `@nativcode/typescript-config`, `@nativcode/shared-csp-estatica` | `workspace:*`       | dev  | Configs e CSP por página        |

Não adotados: Zod, React Hook Form, Radix, biblioteca decimal, de gráfico, de toast,
`lucide-react`, polyfill de `switch`.

**Storage**: nenhum no servidor. No navegador: `printcost-tema` e, só com a opção
marcada, `printcost-configuracoes` (sete configurações, versão 1). Dados da peça nunca.

**Testing**: Vitest (frações, entrada, cálculo, formatação, resumo, configurações, sinal),
Playwright + axe (Chromium, 320, 390 e 1440 px, temas claro e escuro, build estático,
porta 4177), `node:test` em `infra/`. Manuais: leitor de tela, Safari, Firefox, Android,
iOS, Lighthouse, usabilidade.

**Target Platform**: navegadores modernos (Baseline amplamente disponível; `priority` do
`fetch` e `light-dark()` como melhoria progressiva com fallback), celular e computador;
HTTPS.

**Project Type**: aplicação web estática, nível A: a calculadora numa página e três páginas de texto (FR-021, Clarifications 2026-12-09).

**Performance Goals**: resultado ≤ 100 ms após alteração (SC-006); JS inicial ≤ 200 KB
gzip; Lighthouse ≥ 95; LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1.

> **Revisão da meta de JS (2026-12-08, decisão do responsável, T030)**: a meta original
> era 150 KB. A linha de base do Next.js 16 + React 19 com Turbopack já soma ~174 KB gzip
> sem código do produto (spec 002); a US1 mediu 185,6 KB. A meta passou a 200 KB, igual à
> do ReciboJá e do OrçaPro, com o LCP (≤ 2,5 s) como critério de experiência. Evidências
> em `validation.md`, T030.

**Constraints**: nenhum valor em requisição, endereço ou registro; única requisição de
uso é o sinal sem dados; 0 recursos de terceiros; 320 px sem rolagem horizontal; WCAG 2.2
AA nos dois temas; CSP sem `unsafe-*` para scripts; armazenamento tratado como entrada
não confiável.

**Scale/Scope**: 1 rota (+404), 4 seções, 16 campos, ~15 componentes, domínio com ~20
funções; 1 unidade nova na publicação; 1 `location` novo no Nginx do domínio; 1 unidade
nova no `visitas.sh`; 1 entrada no site.

Nenhum item ficou "NEEDS CLARIFICATION": as duas dúvidas da spec foram resolvidas em
Clarifications e as escolhas técnicas estão em research.md.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio / regra                        | Situação        | Evidência no plano                                                                                                                                          |
| ---------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Simplicidade (3 etapas, sem extras)   | ✅              | Uma página: informar → resultado ao vivo; sem conta, histórico, dashboard nem páginas extras; avançados recolhidos                                          |
| II. Independência (INEGOCIÁVEL)          | ✅              | App, marca, tokens, unidade, Nginx e logrotate próprios; regra de preço do Precifica reescrita, sem import                                                  |
| III. Engenharia pragmática               | ✅              | Nenhuma dependência nova; funções puras; `useReducer`; frações com quatro operações em vez de biblioteca; `visitas.sh` estendido                            |
| IV. Spec-driven                          | ✅              | Spec com 2 clarificações; plano; tarefas e análise a seguir                                                                                                 |
| V. Segurança e privacidade (INEGOCIÁVEL) | ✅ com registro | OWASP Top 10:2025 e ASVS 5.0.0 (research §22); armazenamento como entrada não confiável; sinal sem dados; validação só no cliente (ADR 0011)                |
| VI. Design centrado no usuário           | ✅              | modern-web-guidance consultado (research §24); shadcn/ui; mobile-first; WCAG 2.2 AA; contraste dos tokens calculado nos dois temas (§15)                    |
| VII. Qualidade verificável               | ✅              | Vitest com C1–C13 e E1–E15, Playwright + axe, `node:test`; lint, typecheck, testes, build                                                                   |
| VII. CI identifica produtos afetados     | ✅              | `precisa-publicar.mjs` com a unidade `printcost`                                                                                                            |
| VII. Rollback                            | ✅              | Mecanismos da spec 005; rollback de verificação em produção (contracts/publicacao.md, passo 11)                                                             |
| VIII. Experimentação comercial           | ✅              | Hipótese na spec; visitas e carregamentos com cálculo por dia, sem IP (FR-024, FR-025)                                                                      |
| Stack: catálogo e necessidade atual      | ✅              | Só o catálogo; nenhuma instalação nova                                                                                                                      |
| Monorepo: fronteiras e diretórios        | ✅              | `apps/printcost/web`; sem `packages/shared` novo (frações e entrada divergem das do Precifica em casas e escalas; extrair exigiria mexer em produtos no ar) |
| ADRs                                     | ⏳ aceitação    | ADR 0011 proposto: arquitetura, preferências opt-in, sinal de cálculo, emenda de unidades ao 0008, `visitas.sh` com três colunas                            |
| DoD                                      | ✅ planejado    | Publicação, rollback, smoke e métricas na fase de produção; textos do conteúdo explicativo aprovados pelo responsável                                       |

**Resultado do gate (antes da Fase 0)**: aprovado, condicionado à aceitação do ADR 0011
(primeira tarefa). Nenhuma violação sem justificativa.

**Reavaliação após a Fase 1**: aprovado. O design não trouxe servidor de aplicação,
dependência nova nem mudança na CSP compartilhada (`connect-src 'self'` já cobre o
sinal). Mudanças fora do app, todas previstas pela spec: `infra/` e workflow (FR-023,
FR-026, FR-027, FR-029), `visitas.sh` (saída de `reciboja` e `orcapro` inalterada),
registro de produtos e ícone do site (FR-028), `CLAUDE.md`/`README.md`. Ajuste na spec:
nenhum; decisões sem orientação explícita registradas em research §4 (potência > 0;
tarifa e valor da impressora aceitam 0).

## Project Structure

### Documentation (this feature)

```text
specs/008-printcost-mvp/
├── spec.md
├── plan.md              # este arquivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   ├── ui.md            # página, campos, mensagens, estados, resumo copiável, diálogo
│   ├── dominio.md       # frações, entrada, cálculo, formatação, resumo, configurações, sinal
│   └── publicacao.md    # unidade printcost, smoke, Nginx com o sinal, visitas.sh, servidor, site
├── checklists/requirements.md
├── tasks.md             # /speckit-tasks
└── validation.md        # implementação
```

### Source Code (repository root)

```text
apps/printcost/web/                     # @nativcode/printcost-web (novo)
├── package.json  next.config.ts  tsconfig.json  eslint.config.mjs  turbo.json
├── vitest.config.ts  playwright.config.ts  postcss.config.mjs  README.md
├── src/app/
│   ├── layout.tsx  page.tsx  not-found.tsx  globals.css  metadados.ts
│   ├── fonts/InterVariable.woff2
│   └── robots.ts  sitemap.ts  icon.svg  apple-icon.png  opengraph-image.png
├── src/components/
│   ├── calculadora.tsx                 # estado (useReducer), configurações, sinal, composição
│   ├── secoes/                         # material, impressao, avancados, precificacao, campo-numerico
│   ├── resultado/                      # painel, composicao, copiar
│   ├── acoes.tsx  aviso-exemplo.tsx  confirmar.tsx  conteudo.tsx
│   ├── cabecalho.tsx  rodape.tsx  marca.tsx  icones.tsx  theme-toggle.tsx  theme-script.ts
│   └── ui/                             # Button, Input, Label, Checkbox (shadcn/ui, sem Radix)
├── src/domain/                         # fracao, entrada, calcular, formatar, resumo, configuracoes, sinal (+ .test.ts)
├── src/lib/                            # armazenamento (try/catch), sinal (fetch), copiar
└── e2e/                                # us1–us7, privacidade, csp, a11y, desempenho, serve-static.mjs

infra/                                  # alterado
├── ci/precisa-publicar.mjs  empacotar.mjs  smoke.mjs  (+ testes, workflow.test.mjs)   # unidade printcost
├── servidor/publicar.mjs (+ teste)                                                   # unidade printcost
├── servidor/visitas.sh (+ visitas.test.mjs)                                          # unidade printcost, 3 colunas
├── servidor/logrotate-printcost                                                      # novo
├── nginx/printcost.nativcode.com.br.conf (+ teste)                                   # novo, com /uso/calculo
└── README.md                                                                         # seção do PrintCost
.github/workflows/principal.yml                                                       # E2E, pacote, publicar-printcost, dispatch
apps/site/web/src/content/produtos.ts (+ ícone e testes)                              # entrada do PrintCost (último passo)
docs/adr/0011-printcost-architecture.md  docs/adr/README.md                           # ADR proposto
README.md  CLAUDE.md                                                                  # estrutura, comandos, porta 4177, visitas.sh
```

**Structure Decision**: um app novo em `apps/printcost/web`, sem pacote compartilhado. A
regra de preço e a entrada numérica repetem decisões do Precifica, mas são reescritas:
o PrintCost trabalha com frações (componentes com divisões) e casas por campo (tarifa
com 6), e extrair agora exigiria alterar o Precifica no ar sem necessidade atual. Se um
terceiro produto precisar da mesma regra, a extração é proposta então, com ADR. O
`csp-estatica` é reutilizado como já é.

## Identidade visual

Tokens semânticos da research §15 com `light-dark()` e fallback (FR-022): verde-petróleo
como marca, painel de resultado escuro nos dois temas, Inter, ícones SVG inline, raio
12 px, sombras mínimas, sem gradientes; marca própria em SVG (camadas). A referência
visual é seguida com as diferenças decididas na spec ("Diferenças deliberadas").

## Estratégia de testes

| Camada         | O quê                                                                                                  | Ferramenta             |
| -------------- | ------------------------------------------------------------------------------------------------------ | ---------------------- |
| Frações        | operações exatas, arredondamento meio para cima, teto                                                  | Vitest                 |
| Entrada        | E1–E15, cada código de erro, limites ±1 na última casa, regras por campo                               | Vitest                 |
| Cálculo        | C1–C13; garantias 1–11 de contracts/dominio.md; teste combinatório sem NaN/infinito/negativo           | Vitest                 |
| Resumo         | texto completo, não considerados, sem preço, margem 0%                                                 | Vitest                 |
| Configurações  | ida e volta; JSON inválido, versão, campo inválido, `__proto__`, > 2 KB                                | Vitest                 |
| Fluxo          | US1–US7 em 320/390/1440 px                                                                             | Playwright             |
| Privacidade    | requisições do fluxo completo (só `/uso/calculo`, uma vez, nunca com exemplo); armazenamento por chave | Playwright             |
| Armazenamento  | bloqueado (`localStorage` lançando), corrompido, lembrar/desmarcar, restaurar                          | Playwright             |
| Copiar         | sucesso (permissão concedida) e falha (`writeText` rejeitando) com `<textarea>`                        | Playwright             |
| Tema           | sistema, escolha guardada, sem piscar ao recarregar, sem armazenamento                                 | Playwright             |
| Segurança web  | CSP sem violações; texto com `<script>` digitado em campos                                             | Playwright             |
| Acessibilidade | axe nos estados de contracts/ui.md nos dois temas; foco; anúncios                                      | `@axe-core/playwright` |
| Desempenho     | atualização ≤ 100 ms com CPU 4×; tamanho do JS inicial                                                 | Playwright + script    |
| Publicação     | unidade `printcost` nos testes de `infra/`; Nginx sem IP e com o sinal; `visitas.sh` com três unidades | `node:test`            |
| Regressão      | E2E do Precifica, ReciboJá, OrçaPro e site inalterados                                                 | Playwright             |

Testes escritos antes do código de cada parte, como nas specs anteriores.

## Segurança

OWASP Top 10:2025 aplicado em research §22. Pontos de atenção: nenhum texto do usuário
como HTML; números só pelas funções de entrada; configurações lidas como entrada não
confiável e validadas pelas mesmas regras do formulário; sinal sem corpo, consulta ou
credenciais; nenhum valor em URL, console ou rede; CSP por página; `pnpm audit`;
registro de acesso sem IP; `location` do sinal sem `deny`/`limit_req` (que gravariam IP).

## Hipótese comercial

Spec, "Hipótese comercial". Métricas: `sudo bash visitas.sh printcost` (visitas e
carregamentos com cálculo por dia), sem identificar visitantes; a razão cálculos/visitas
indica uso efetivo. Revisão pelo responsável após 30 e 90 dias no ar.

## ADRs planejados

- **ADR 0011** (proposto neste plano): arquitetura do PrintCost (nível A, frações
  exatas), preferências locais por opção explícita (diferença em relação ao Precifica),
  sinal anônimo de cálculo (primeiro pedido de uso de um produto da fábrica; limites de
  privacidade e verificação), exceção do script de tema, emenda à lista de unidades do
  ADR 0008 e `visitas.sh` com três colunas para a unidade. Aceitação do responsável é a
  primeira tarefa; sem ela, a implementação não começa.

## Estratégia de implementação (etapas → tarefas)

1. **Fundação**: ADR 0011 aceito; app criado (configs, scripts, Turbo, CSP no build, E2E
   servindo `out/` na porta 4177); fonte copiada com SHA-256; `validation.md`.
2. **Domínio (testes primeiro)**: frações, entrada, cálculo (C1–C13), formatação,
   resumo, configurações, sinal.
3. **US1–US2 (P1)**: seções 01, 02 e 04, painel de resultado, estados e anúncios.
4. **US7 (P1)**: layout de celular e computador, teclado, leitor de tela.
5. **US3 (P2)**: custos avançados, desgaste, composição visual.
6. **US4–US5 (P2)**: lembrar configurações, nova impressão, restaurar; copiar.
7. **US6 (P3)**: exemplo.
8. **Tema, marca, SEO e conteúdo**: tema (FR-022), marca e imagens, metadados, conteúdo
   explicativo e perguntas frequentes (aprovação do responsável), sinal (FR-025).
9. **Publicação**: `infra/`, workflow, Nginx, logrotate, `visitas.sh`, README;
   preparação do servidor, primeira publicação e rollback de verificação (responsável).
10. **Site**: entrada no registro depois da verificação em produção.
11. **Final**: documentação, verificação completa, cobertura da spec, DoD.

## Riscos

1. **Regras de dependência** (maior risco de produto): muitos estados (vazio, incompleto,
   inválido, desabilitado, tempo exigido só às vezes). Mitigação: `calcular` puro com
   teste combinatório e os 13 cenários; fazer cedo (etapa 2).
2. **Preferências repostas depois da primeira pintura**: o HTML estático aparece vazio
   até a hidratação; ler em `useLayoutEffect`, reservar a altura do painel, não anunciar
   a restauração e medir CLS (research §11).
3. **Sinal de cálculo**: primeiro pedido de uso; ADR e teste E2E que falha se algum outro
   pedido sair ou se o sinal levar dados.
4. **Contagem inflável**: endereço público sem limite (research §17); risco aceito e
   registrado, sem efeito para usuários.
5. **Ordem da publicação**: `publicar.mjs` no servidor antes do merge com a unidade nova;
   `visitas.sh` atualizado no servidor.
6. **Tarifa com 6 casas**: confirmar com contas reais na usabilidade; o limite é ajuste
   de uma regra.

## Complexity Tracking

Nenhuma violação da Constitution a justificar.
