# Implementation Plan: LucroMarket MVP

**Branch**: `009-lucromarket-mvp` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/009-lucromarket-mvp/spec.md`

## Summary

Calculadora de lucro para vendedores de marketplace em uma página, com três modos:
"Quanto eu lucro" (lucro, margem, total de despesas e preço de equilíbrio), "Que preço
cobrar" (preço sugerido pela margem desejada) e "Comparar marketplaces" (2 ou 3 cenários
com preço e custo comuns), composição do preço por grupos, cópia do resumo, exemplo
inicial e tema claro/escuro, mais as páginas Perguntas frequentes, Privacidade e Termos.
Abordagem: **Next.js com exportação estática** em `apps/lucromarket/web` (nível A, como
os quatro produtos no ar) e **nenhuma dependência nova**; contas em **inteiros seguros**
(centavos, pontos-base, décimos de ponto) com divisão por quociente e resto; preço de
equilíbrio e preço sugerido como "menor preço a partir do qual" a condição vale, por uma
busca curta entre cotas provadas (research §4); `useReducer` com funções puras; troca de
modo por grupo de rádios nativo. Publicação como sétima unidade da spec 005 pelo padrão do
PrintCost (visitas sem IP e sinal anônimo `GET /uso/calculo`) e entrada no site depois da
verificação em produção. Interface guiada pela **modern-web-guidance** e pela
**gemini-frontend-design**, sobre a referência visual aprovada. Detalhes em
[research.md](research.md); decisões no ADR 0013 (aceito em 2026-12-10).

## Technical Context

**Language/Version**: TypeScript da raiz, Node.js 24 (`.nvmrc`).

**Primary Dependencies** (nenhuma nova; mesmas versões do PrintCost no lockfile,
research §2):

| Pacote                                                                                       | Versão              | Tipo | Uso                             |
| -------------------------------------------------------------------------------------------- | ------------------- | ---- | ------------------------------- |
| `next`, `react`, `react-dom`                                                                 | 16.4.6, 19.3.1      | prod | Exportação estática             |
| `class-variance-authority`, `clsx`, `tailwind-merge`                                         | 0.7.1, 2.1.1, 3.7.3 | prod | Componentes no padrão shadcn/ui |
| `tailwindcss`, `@tailwindcss/postcss`                                                        | 4.3.5               | dev  | Estilo                          |
| `vitest`, `vite`                                                                             | 5.1.2, 8.4.1        | dev  | Domínio                         |
| `@playwright/test`, `@axe-core/playwright`                                                   | 1.65.2, 4.14.1      | dev  | E2E e acessibilidade            |
| `eslint`, `eslint-plugin-react-hooks`, `@types/*`                                            | as do PrintCost     | dev  | Lint e tipos                    |
| `@nativcode/eslint-config`, `@nativcode/typescript-config`, `@nativcode/shared-csp-estatica` | `workspace:*`       | dev  | Configs e CSP por página        |

Não adotados: Zod, React Hook Form, Radix, biblioteca decimal, de gráfico, de toast,
`lucide-react`, polyfill de `focusgroup`.

**Storage**: nenhum no servidor. No navegador, só `lucromarket-tema` (valor `dark`).
Nenhum valor da simulação, no armazenamento ou no endereço.

**Testing**: Vitest (inteiros, entrada, cálculo com propriedades por força bruta,
formatação, resumo, sinal), Playwright + axe (Chromium, 320, 390 e 1440 px, temas claro e
escuro, build estático, porta 4178), `node:test` em `infra/`. Manuais: leitor de tela,
Safari, Firefox, Android, iOS, usabilidade (SC-002).

**Target Platform**: navegadores modernos (Baseline amplamente disponível; `priority` do
`fetch` e `light-dark()` como melhoria progressiva com fallback), celular e computador;
HTTPS.

**Project Type**: aplicação web estática, nível A: a calculadora numa página e três
páginas de texto pelo rodapé.

**Performance Goals**: resultado ≤ 100 ms após alteração com CPU 4× (SC-012); JS inicial ≤
200 KB gzip; LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 (NFR-016).

**Constraints**: nenhum valor em requisição, endereço, registro ou armazenamento; única
requisição de uso é o sinal sem dados; 0 recursos de terceiros; 320 px sem rolagem
horizontal; WCAG 2.2 AA nos dois temas; CSP sem `unsafe-*` para scripts.

**Scale/Scope**: 4 rotas (+404), 3 modos, 11 campos por simulação (até 24 na comparação),
~20 componentes, domínio com ~15 funções; 1 unidade nova na publicação; 1 `location` de
sinal; 1 unidade nova no `visitas.sh`; 1 entrada no site.

Nenhum item ficou "NEEDS CLARIFICATION": a spec não tem marcadores (29 decisões em
Clarifications) e as escolhas técnicas estão em research.md.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio / regra                        | Situação        | Evidência no plano                                                                                                                                    |
| ---------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Simplicidade (3 etapas, sem extras)   | ✅              | Informar preço e custos → taxas → resultado ao vivo, sem botão de calcular; sem conta, histórico nem exportação                                       |
| II. Independência (INEGOCIÁVEL)          | ✅              | App, marca, tokens, unidade, Nginx e logrotate próprios; regras de entrada e arredondamento reescritas, sem import do Precifica ou do PrintCost       |
| III. Engenharia pragmática               | ✅              | Nenhuma dependência nova; inteiros em vez de frações ou biblioteca; rádios nativos em vez de abas com polyfill; `visitas.sh` estendido                |
| IV. Spec-driven                          | ✅              | Spec com 29 decisões registradas; plano; tarefas e análise a seguir                                                                                   |
| V. Segurança e privacidade (INEGOCIÁVEL) | ✅ com registro | OWASP Top 10:2025 (research §22); nada guardado além do tema; sinal sem dados; validação só no cliente (ADR 0013)                                     |
| VI. Design centrado no usuário           | ✅              | modern-web-guidance e gemini-frontend-design consultadas (research §24); referência aprovada; mobile-first; WCAG 2.2 AA; contraste calculado (§15)    |
| VII. Qualidade verificável               | ✅              | Vitest com os 31 cenários e propriedades por força bruta, Playwright + axe, `node:test`; lint, typecheck, testes, build                               |
| VII. CI identifica produtos afetados     | ✅              | `precisa-publicar.mjs` e `apps-e2e.mjs` com a unidade `lucromarket` (ADR 0012)                                                                        |
| VII. Rollback                            | ✅              | Mecanismos da spec 005; rollback de verificação em produção (contracts/publicacao.md)                                                                 |
| VIII. Experimentação comercial           | ✅              | Hipótese na spec; visitas e carregamentos com cálculo por dia, sem IP (FR-056, FR-057)                                                                |
| Stack: catálogo e necessidade atual      | ✅              | Só o catálogo; nenhuma instalação nova                                                                                                                |
| Monorepo: fronteiras e diretórios        | ✅              | `apps/lucromarket/web`; sem `packages/shared` novo (§ "Structure Decision")                                                                           |
| ADRs                                     | ✅              | ADR 0013 aceito (2026-12-10): arquitetura, aritmética, limites "a partir do qual", sinal (padrão do 0011), script de tema, emenda de unidades ao 0008 |
| DoD                                      | ✅ planejado    | Publicação, rollback, smoke e métricas na fase de produção; textos das páginas aprovados pelo responsável                                             |

**Resultado do gate (antes da Fase 0)**: aprovado; ADR 0013 aceito em 2026-12-10.
(primeira tarefa). Nenhuma violação sem justificativa.

**Reavaliação após a Fase 1**: aprovado. O design não trouxe servidor de aplicação,
dependência nova nem mudança na CSP compartilhada (`connect-src 'self'` já cobre o
sinal). Mudanças fora do app, todas previstas pela spec: `infra/` e workflow (FR-055 a
FR-057), registro de produtos do site (FR-058), `CLAUDE.md`, `README.md` e índice de ADRs.
Decisão sem orientação explícita na spec, dentro do que ela já diz ("resultado acima do
limite não é exibido"): o preço de equilíbrio acima de R$ 1.000.000,00 também não é
exibido (contracts/dominio.md, regra 3). Ajuste na spec: nenhum.

## Project Structure

### Documentation (this feature)

```text
specs/009-lucromarket-mvp/
├── spec.md
├── referencia-visual.png
├── plan.md              # este arquivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   ├── ui.md            # páginas, campos, mensagens, estados, resumo copiável
│   ├── dominio.md       # inteiros, entrada, cálculo, limites, comparação, formatação, sinal
│   └── publicacao.md    # unidade lucromarket, smoke, Nginx com o sinal, visitas.sh, servidor, site
├── checklists/requirements.md
├── tasks.md             # /speckit-tasks
└── validation.md        # implementação
```

### Source Code (repository root)

```text
apps/lucromarket/web/                   # @nativcode/lucromarket-web (novo)
├── package.json  next.config.ts  tsconfig.json  eslint.config.mjs  turbo.json
├── vitest.config.ts  playwright.config.ts  postcss.config.mjs  README.md
├── src/app/
│   ├── layout.tsx  page.tsx  not-found.tsx  globals.css  metadados.ts
│   ├── perguntas-frequentes/page.tsx  privacidade/page.tsx  termos/page.tsx
│   ├── fonts/InterVariable.woff2
│   └── robots.ts  sitemap.ts  icon.svg  apple-icon.png  opengraph-image.png
├── src/components/
│   ├── calculadora.tsx                 # estado (useReducer), modo, sinal
│   ├── modo.tsx                        # grupo de rádios
│   ├── formulario/                     # cartoes (marketplace, taxas, custos, margem), campo-numerico, cenario
│   ├── resultado/                      # painel, composicao, equilibrio, comparacao, copiar, nota
│   ├── cabecalho.tsx  rodape.tsx  marca.tsx  icones.tsx  pagina-de-texto.tsx
│   ├── theme-toggle.tsx  theme-script.ts
│   └── ui/                             # Button, Input, Label, Select (shadcn/ui, sem Radix)
├── src/content/paginas.ts             # textos de Perguntas frequentes, Privacidade e Termos (aprovados pelo responsável)
├── src/domain/                         # inteiros, entrada, calcular, comparar, formatar, resumo, exemplo, sinal, tipos (+ .test.ts)
├── src/lib/                            # tema (armazenamento com try/catch), sinal (fetch), copiar
└── e2e/                                # us1–us8, inicial, paginas, privacidade, csp, tema, desempenho, serve-static.mjs (axe em cada um)

infra/                                  # alterado (skill nova-unidade-estatica)
├── ci/precisa-publicar.mjs  empacotar.mjs  smoke.mjs  apps-e2e.mjs (+ testes, workflow.test.mjs)
├── servidor/publicar.mjs (+ teste)  visitas.sh (+ visitas.test.mjs)  logrotate-lucromarket
├── nginx/lucromarket.nativcode.com.br.conf (+ teste)
└── README.md                                                                          # seção do LucroMarket
.github/workflows/principal.yml                                                        # E2E, pacote, publicar-lucromarket, dispatch
apps/site/web/src/content/produtos.ts (+ ícone e testes)                               # entrada (último passo)
docs/adr/0013-lucromarket-architecture.md  docs/adr/README.md                          # ADR proposto
README.md  CLAUDE.md                                                                   # estrutura, comandos, porta 4178, visitas.sh
```

**Structure Decision**: um app novo em `apps/lucromarket/web`, sem pacote compartilhado. A
entrada numérica, o arredondamento e o padrão de tema e sinal repetem decisões do Precifica
e do PrintCost, mas são reescritos: o LucroMarket usa inteiros (não frações), margem com
uma casa e limites "a partir do qual", e extrair agora exigiria alterar produtos no ar sem
necessidade atual. Se um próximo produto precisar exatamente das mesmas funções, a
extração para `packages/shared` é proposta então, com ADR. O `csp-estatica` é reutilizado
como já é.

## Identidade visual

Tokens semânticos da research §15 com `light-dark()` e fallback (FR-006): verde como marca
(`#2F7A57` / `#6CCB98`), cartão principal verde-escuro para lucro, vermelho-escuro para
prejuízo e ardósia para equilíbrio, Inter em uma família, título pesado com tracking
fechado, três tamanhos no corpo, `tabular-nums`, raio 12 px, sombras mínimas, sem
gradientes; marca própria em SVG. A referência visual é seguida com as "Diferenças
deliberadas" da spec; os selos e o sobretítulo ficam por decisão da spec (research §24).

## Estratégia de testes

| Camada         | O quê                                                                                                    | Ferramenta             |
| -------------- | -------------------------------------------------------------------------------------------------------- | ---------------------- |
| Inteiros       | divisões meio para cima, longe do zero e teto; recusa de inteiros inseguros                              | Vitest                 |
| Entrada        | 16 cenários de entrada, cada código de erro, limites ±1 na última casa, regras por campo                 | Vitest                 |
| Cálculo        | 15 cenários de cálculo; garantias 1–7 de contracts/dominio.md, com força bruta e semente fixa            | Vitest                 |
| Comparação     | maior lucro, empate (2 e 3), menor prejuízo, empate no prejuízo, pendente, comuns inválidos              | Vitest                 |
| Resumo         | texto dos três modos, prejuízo, equilíbrio, sem marketplace, exemplo                                     | Vitest                 |
| Fluxo          | US1–US8 em 320/390/1440 px; troca de modo preservando valores; limpar; acrescentar/remover cenário       | Playwright             |
| Exemplo        | estado inicial no HTML exportado (sem JS), selo some ao editar, limpar não volta                         | Playwright             |
| Privacidade    | requisições do fluxo completo (só `/uso/calculo`, uma vez, nunca com o exemplo); armazenamento por chave | Playwright             |
| Copiar         | sucesso e falha (`writeText` rejeitando) com `<textarea>`                                                | Playwright             |
| Tema           | claro sem escolha, escuro guardado, sem piscar ao recarregar, sem armazenamento                          | Playwright             |
| Segurança web  | CSP sem violações nas quatro páginas; texto com `<script>` digitado em campos                            | Playwright             |
| Acessibilidade | axe nos estados de contracts/ui.md nos dois temas; foco; anúncios; rádios do modo com setas              | `@axe-core/playwright` |
| Desempenho     | atualização ≤ 100 ms com CPU 4×; tamanho do JS inicial                                                   | Playwright + script    |
| Publicação     | unidade `lucromarket` nos testes de `infra/`; Nginx sem IP e com o sinal; `visitas.sh` com a unidade     | `node:test`            |
| Regressão      | E2E dos demais apps inalterados; site com cinco produtos no último passo                                 | Playwright             |

Testes escritos antes do código de cada parte, como nas specs anteriores.

## Segurança

OWASP Top 10:2025 aplicado em research §22. Pontos de atenção: nenhum texto do usuário
como HTML; números só pelas funções de entrada; marketplace só da lista fechada; sinal sem
corpo, consulta ou credenciais; nenhum valor em URL, console, rede ou armazenamento; CSP
por página; `pnpm audit`; registro de acesso sem IP; `location` do sinal sem `deny`/
`limit_req`.

## Hipótese comercial

Spec, "Hipótese comercial". Métricas: `sudo bash visitas.sh lucromarket` (visitas e
carregamentos com cálculo por dia), sem identificar visitantes; a razão cálculos/visitas
indica uso efetivo; comparar com o Precifica para observar a sobreposição (spec,
"Conflitos", item 1). Revisão pelo responsável após 30 e 90 dias no ar; SC-002 com pessoas
reais depois da publicação.

## ADRs planejados

- **ADR 0013** (aceito em 2026-12-10): arquitetura do LucroMarket (nível A, inteiros
  seguros), taxas por linha e limites "a partir do qual", adoção do sinal anônimo do ADR
  0011 sem mudança, nada guardado além do tema, exceção do script de tema, emenda à lista
  de unidades do ADR 0008 e `visitas.sh` com a unidade. Aceito pelo responsável antes da
  implementação.

## Estratégia de implementação (etapas → tarefas)

1. **Fundação**: app criado (configs, scripts, Turbo, CSP no build, E2E
   servindo `out/` na porta 4178); fonte copiada com SHA-256; `validation.md`.
2. **Domínio (testes primeiro)**: inteiros, entrada, cálculo e limites (cenários e
   propriedades), comparação, formatação, resumo, exemplo, sinal.
3. **US1 + US3 (P1)**: modo "Quanto eu lucro", painel nos três estados, composição,
   equilíbrio, estados e anúncios; exemplo inicial.
4. **US2 (P1)**: modo "Que preço cobrar" e troca de modo preservando valores.
5. **US6 e US8 (P1)**: "Limpar"; layout de celular e computador, teclado, leitor de tela.
6. **US4 (P2)**: comparação com 2 e 3 cenários e classificação.
7. **US5 (P2)**: copiar nos três modos.
8. **US7 (P3) e páginas**: ajudas dos campos; Perguntas frequentes, Privacidade e Termos
   (textos aprovados pelo responsável).
9. **Tema, marca, SEO e sinal**: tema (FR-006), marca e imagens, metadados, sinal (FR-057).
10. **Publicação**: skill `nova-unidade-estatica` (`infra/`, workflow, Nginx, logrotate,
    `visitas.sh`, README, roteiro do servidor); preparação do servidor, primeira publicação
    e rollback de verificação (responsável).
11. **Site**: entrada no registro depois da verificação em produção.
12. **Final**: documentação, verificação completa, pré-verificação de telas e velocidade
    pelo agente (CLAUDE.md), cobertura da spec, DoD.

## Riscos

1. **Regra de arredondamento por linha** (maior risco de produto): diverge de calculadoras
   que usam a fórmula contínua (A dá R$ 70,37, não R$ 70,38). Mitigação: explicação em
   Perguntas frequentes; propriedades por força bruta (research §4); composição que fecha
   ao centavo na tela.
2. **Muitos estados por modo** (vazio, inválido, impossível, custos zerados, acima do
   limite, prejuízo, empate): `calcular` e `comparar` puros com tabelas de teste; fazer
   cedo (etapa 2).
3. **Comparação no celular**: três cartões com oito campos cada deixam a página longa.
   Mitigação: classificação no topo, resultado no pé de cada cartão, medir em 320 px; se a
   usabilidade mostrar problema, propor mudança na spec.
4. **Sobreposição com o Precifica**: acompanhar pelas métricas; nenhuma ação técnica.
5. **Sinal de cálculo e contagem inflável**: mesmos limites aceitos no ADR 0011.
6. **Ordem da publicação**: `publicar.mjs` no servidor antes do merge com a unidade nova;
   `visitas.sh` atualizado no servidor.

## Complexity Tracking

Nenhuma violação da Constitution a justificar.
