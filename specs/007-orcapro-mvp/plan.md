# Implementation Plan: OrçaPro MVP

**Branch**: `007-orcapro-mvp` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/007-orcapro-mvp/spec.md`

## Summary

Gerador de orçamentos em uma página: fornecedor, cliente, identificação, itens, desconto
e despesas, condições e personalização geram, ao vivo, a prévia de um orçamento A4 com
várias páginas, que pode ser baixado em PDF, impresso ou salvo num arquivo JSON editável
e reaberto depois, sem cadastro e sem que nenhum dado saia do dispositivo ou fique no
navegador. Abordagem: **Next.js com exportação estática** em `apps/orcapro/web` (nível A,
como Precifica e ReciboJá) e **nenhuma dependência nova**; contas em `bigint`; **um modelo
único paginado** (cada linha e bloco em mm, medidos com a tabela de larguras da fonte do
PDF gerada pelo próprio jsPDF) que alimenta prévia, impressão e PDF; jsPDF sob demanda
com limite de 20 s; arquivo JSON versionado e validado com as mesmas funções do
formulário; detecção de alterações não salvas com confirmações e aviso nativo de saída.
Publicação como quinta unidade da spec 005, métrica de visitas sem IP com o script de
contagem parametrizado e entrada no site institucional depois da verificação em
produção. Evidências de design geradas da própria aplicação por um teste Playwright
dedicado. Interface guiada pelo **modern-web-guidance** (`<details>` não exclusivos,
reordenação com foco estável e um anúncio, desfazer em linha em vez de toast,
`<dialog>`, tema com `light-dark()`, documento sempre claro). Detalhes em
[research.md](research.md); decisões propostas no
[ADR 0010](../../docs/adr/0010-orcapro-architecture.md).

## Technical Context

**Language/Version**: TypeScript da raiz, Node.js 24 (`.nvmrc`).

**Primary Dependencies** (nenhuma nova no repositório; mesmas versões do ReciboJá no
lockfile, research §2):

| Pacote                                                                                       | Versão              | Tipo | Uso no OrçaPro                           |
| -------------------------------------------------------------------------------------------- | ------------------- | ---- | ---------------------------------------- |
| `next`, `react`, `react-dom`                                                                 | 16.4.6, 19.3.1      | prod | Exportação estática                      |
| `jspdf`                                                                                      | 4.2.1               | prod | PDF sob demanda; métricas geradas no dev |
| `class-variance-authority`, `clsx`, `tailwind-merge`                                         | 0.7.1, 2.1.1, 3.7.3 | prod | Componentes no padrão shadcn/ui          |
| `tailwindcss`, `@tailwindcss/postcss`                                                        | 4.3.5               | dev  | Estilo                                   |
| `vitest`, `vite`                                                                             | 5.1.2, 8.4.1        | dev  | Domínio, paginação, arquivo, PDF         |
| `pdfjs-dist`                                                                                 | 6.5.438             | dev  | Texto do PDF nos testes                  |
| `@playwright/test`, `@axe-core/playwright`                                                   | 1.65.2, 4.14.1      | dev  | E2E, acessibilidade, evidências          |
| `eslint`, `eslint-plugin-react-hooks`, `@types/*`                                            | as do ReciboJá      | dev  | Lint e tipos                             |
| `@nativcode/eslint-config`, `@nativcode/typescript-config`, `@nativcode/shared-csp-estatica` | `workspace:*`       | dev  | Configs e CSP por página                 |

Não adotados: Zod, React Hook Form, `lucide-react`, Radix, drag and drop, toast, datas,
CPF/CNPJ, cor.

**Storage**: nenhum no servidor; no navegador, só `orcapro-tema`. O orçamento persiste
apenas no arquivo JSON que a pessoa baixa (FR-059).

**Testing**: Vitest (domínio, paginação, arquivo, métricas, PDF com `pdfjs-dist`),
Playwright + axe (Chromium, 320, 390 e 1440 px, build estático, porta 4176), projeto
Playwright `evidencias` sob demanda, `node:test` em `infra/`. Manuais: leitor de tela,
Safari, Firefox, Android, iOS, Lighthouse, usabilidade.

**Target Platform**: navegadores modernos (Baseline amplamente disponível; recursos
recentes só como melhoria progressiva), celular e computador; HTTPS.

**Project Type**: aplicação web de página única, nível A, mais duas páginas legais.

**Performance Goals**: prévia ≤ 100 ms com 20 itens; JS inicial ≤ 200 KB gzip (jsPDF e
fontes do PDF fora); PDF de 3 páginas ≤ 3 s em celular de referência; Lighthouse ≥ 95;
LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1.

**Constraints**: 0 requisições com dados; 0 recursos de terceiros; nada do orçamento no
armazenamento do navegador; paginação idêntica em prévia, impressão e PDF; 320 px sem
rolagem horizontal; WCAG 2.2 AA; CSP sem `unsafe-*` para scripts; arquivo aberto tratado
como entrada não confiável.

**Scale/Scope**: 3 rotas, 7 seções, ~30 campos fixos + até 100 itens, ~25 componentes,
domínio com ~25 funções; 1 unidade nova na publicação; 1 script de infra generalizado;
1 entrada no site.

Nenhum item ficou "NEEDS CLARIFICATION": as três dúvidas da spec foram resolvidas em
Clarifications e as escolhas técnicas estão em research.md.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio / regra                        | Situação        | Evidência no plano                                                                                                                                         |
| ---------------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Simplicidade (3 etapas, sem extras)   | ✅              | Uma página: preencher → conferir → baixar/imprimir; salvar/abrir em arquivo no lugar de conta, histórico ou nuvem                                          |
| II. Independência (INEGOCIÁVEL)          | ✅              | App próprio; Orange & Stone; unidade, Nginx e logrotate próprios; regras do ReciboJá reescritas, sem import                                                |
| III. Engenharia pragmática               | ✅              | Nenhuma dependência nova; funções puras; `useReducer`; script de visitas generalizado em vez de copiado                                                    |
| IV. Spec-driven                          | ✅              | Spec com 3 clarificações; plano; tarefas e análise a seguir                                                                                                |
| V. Segurança e privacidade (INEGOCIÁVEL) | ✅ com registro | OWASP Top 10:2025 e ASVS 5.0.0 (research §23); arquivo JSON como entrada não confiável; validação só no cliente justificada (ADR 0010)                     |
| VI. Design centrado no usuário           | ✅              | modern-web-guidance consultado (research §20); shadcn/ui; mobile-first; WCAG 2.2 AA; contraste dos tokens calculado (§19)                                  |
| VII. Qualidade verificável               | ✅              | Vitest, PDF extraído por página, Playwright + axe, `node:test`; lint, typecheck, testes, build                                                             |
| VII. CI identifica produtos afetados     | ✅              | `precisa-publicar.mjs` com a unidade `orcapro`                                                                                                             |
| VII. Rollback                            | ✅              | Mesmos mecanismos da spec 005; rollback de verificação em produção (contracts/publicacao.md, passo 11)                                                     |
| VIII. Experimentação comercial           | ✅              | Hipótese na spec; visitas por dia sem IP; salvar/abrir testa uso recorrente sem conta                                                                      |
| Stack: catálogo e necessidade atual      | ✅              | Só o catálogo e o jsPDF já adotado; nenhuma instalação nova                                                                                                |
| Monorepo: fronteiras e diretórios        | ✅              | `apps/orcapro/web`; sem `packages/shared` novo (paginação e arquivo são do OrçaPro; contas parecidas com as do ReciboJá divergem em quantidade/percentual) |
| ADRs                                     | ⏳ aceitação    | ADR 0010 proposto (arquitetura, paginação, sem armazenamento, arquivo, emenda de unidades ao 0008, script de visitas)                                      |
| DoD                                      | ✅ planejado    | Publicação, rollback, smoke e métrica na fase de produção; textos legais e evidências aprovados pelo responsável                                           |

**Resultado do gate (antes da Fase 0)**: aprovado, condicionado à aceitação do ADR 0010
(primeira tarefa). Nenhuma violação sem justificativa.

**Reavaliação após a Fase 1**: aprovado. O design não trouxe servidor, persistência,
dependência nova nem mudança na CSP compartilhada (logotipo como `data:` URL; download
por `Blob`). Mudanças fora do app, todas previstas pela spec: `infra/` e workflow
(FR-066, FR-068, FR-070, FR-071), troca de `visitas-reciboja.sh` por `visitas.sh`
(afeta o ReciboJá só no nome do comando de contagem), registro de produtos e ícone do
site (FR-069), `CLAUDE.md`/`README.md`. Ajuste na spec: nenhum.

## Project Structure

### Documentation (this feature)

```text
specs/007-orcapro-mvp/
├── spec.md
├── plan.md              # este arquivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   ├── ui.md            # página, seções, itens, mensagens, diálogos, estados, layout
│   ├── documento.md     # blocos, medidas e regras de paginação (prévia, impressão, PDF)
│   ├── dominio.md       # funções puras e garantias
│   ├── arquivo.md       # formato JSON v1, salvar, abrir, compatibilidade
│   └── publicacao.md    # unidade orcapro, smoke, Nginx, visitas.sh, servidor, site
├── checklists/requirements.md
├── evidencias/          # componentes.md; capturas e PDFs gerados sob demanda, não versionados (research §28)
├── tasks.md             # /speckit-tasks
└── validation.md        # implementação
```

### Source Code (repository root)

```text
apps/orcapro/web/                       # @nativcode/orcapro-web (novo)
├── package.json  next.config.ts  tsconfig.json  eslint.config.mjs  turbo.json
├── vitest.config.ts  playwright.config.ts  postcss.config.mjs  README.md
├── scripts/gerar-metricas.mjs          # dev: larguras da Inter do PDF via jsPDF → src/domain/metricas-inter.ts
├── public/fontes/                      # Inter-Regular.ttf, Inter-SemiBold.ttf (subconjunto), OFL.txt
├── src/app/
│   ├── layout.tsx  page.tsx  not-found.tsx  globals.css
│   ├── fonts/InterVariable.woff2
│   ├── privacidade/page.tsx  termos/page.tsx
│   └── robots.ts  sitemap.ts  icon.svg  apple-icon.png  opengraph-image.png
├── src/components/
│   ├── gerador.tsx                     # estado (useReducer), alterações não salvas, composição
│   ├── barra-orcamento.tsx             # novo, abrir, salvar, selo, retorno
│   ├── secoes/                         # sete <details>, campos, itens, desconto, personalização
│   ├── previa/                         # folhas paginadas, controles, ampliação
│   ├── acoes.tsx  confirmar.tsx  theme-toggle.tsx  theme-script.ts  icones.tsx  marca.tsx
│   └── ui/                             # Button, Input, Label, Textarea, Checkbox, Radio (shadcn/ui, sem Radix)
├── src/domain/                         # numeros, contas, datas, documento, contato, texto, cor, imagem,
│                                       # orcamento, paginar, metricas-inter, arquivo, salvamento (+ .test.ts)
├── src/lib/                            # logotipo (canvas), pdf (jsPDF sob demanda, limite 20 s), baixar, ler-arquivo, saida
└── e2e/                                # us1–us11, arquivo, saída, privacidade, csp, a11y, evidencias, fixtures/, serve-static.mjs

infra/                                  # alterado
├── ci/precisa-publicar.mjs  empacotar.mjs  smoke.mjs  (+ testes, workflow.test.mjs)   # unidade orcapro
├── servidor/publicar.mjs (+ teste)                                                   # unidade orcapro
├── servidor/visitas.sh (+ visitas.test.mjs)                                          # substitui visitas-reciboja.sh
├── servidor/logrotate-orcapro                                                        # novo
├── nginx/orcapro.nativcode.com.br.conf                                               # novo
└── README.md                                                                         # seção do OrçaPro; comando de visitas
.github/workflows/principal.yml                                                       # E2E, pacote, publicar-orcapro, dispatch, shellcheck
apps/site/web/src/content/produtos.ts (+ ícone e testes)                              # entrada do OrçaPro (último passo)
docs/adr/0010-orcapro-architecture.md  docs/adr/README.md                             # ADR proposto
README.md  CLAUDE.md                                                                  # estrutura, comandos, porta 4176, visitas.sh
```

**Structure Decision**: um app novo em `apps/orcapro/web`, sem pacote compartilhado.
CPF/CNPJ, entrada monetária, logotipo e tema repetem decisões do ReciboJá, mas são
reescritos no app: extrair para `packages/shared` agora exigiria mexer no ReciboJá em
produção sem necessidade atual e as regras já divergem (quantidade, percentual, logotipo
de 800 px). Se um terceiro produto precisar das mesmas regras, a extração é proposta
então, com ADR. O `csp-estatica` é reutilizado como já é.

## Identidade visual

Tokens Orange & Stone da spec com `light-dark()` e fallback, mais os tokens
complementares e o token **Input** para bordas de campos (research §19: Border não
atinge 3:1). Inter, ícones Lucide em SVG inline, raio 8–12 px, sombras mínimas, sem
gradientes. Primário cheio só em "Baixar PDF", foco e seleção; Highlight só decorativo.
Logotipo próprio em SVG (research §14). Documento com `color-scheme: only light` e a cor
de destaque escolhida isolada numa variável do documento (FR-030). A referência visual é
seguida com as diferenças decididas na spec (conflito 2).

## Estratégia de testes

| Camada         | O quê                                                                                                    | Ferramenta             |
| -------------- | -------------------------------------------------------------------------------------------------------- | ---------------------- |
| Domínio        | números, contas, datas, documentos, contato, texto, cor, imagem, montagem (contracts/dominio.md)         | Vitest                 |
| Paginação      | 1/20/100 itens, pior caso de limites, itens inteiros, totais e assinaturas inteiros, continuação, rodapé | Vitest                 |
| Arquivo        | ida e volta idêntica; cada recusa de contracts/arquivo.md; `__proto__`; versão futura                    | Vitest + fixtures      |
| Salvamento     | referência, PDF não marca, abrir/novo redefinem                                                          | Vitest                 |
| PDF            | páginas = modelo, A4, texto por página, acentos, sem exemplo, metadados, nome do arquivo                 | Vitest + `pdfjs-dist`  |
| Fluxo          | US1–US11 em 320/390/1440 px                                                                              | Playwright             |
| Arquivo (E2E)  | salvar (download real), novo, abrir, inválidos, confirmação de substituição, cancelar                    | Playwright             |
| Saída          | `beforeunload` com e sem alterações; depois de salvar não avisa                                          | Playwright             |
| Privacidade    | requisições sem dados no fluxo completo; armazenamento só com o tema                                     | Playwright             |
| Segurança web  | CSP sem violações; texto com `<script>` literal; arquivos maliciosos recusados                           | Playwright + fixtures  |
| Acessibilidade | axe nos estados de contracts/ui.md (inicial, erros, itens, diálogos, ampliação, tema escuro)             | `@axe-core/playwright` |
| Evidências     | capturas e PDFs dos entregáveis (sob demanda)                                                            | Playwright             |
| Publicação     | unidade `orcapro` nos testes de `infra/`; `visitas.sh` com duas unidades; log sem IP                     | `node:test`            |
| Regressão      | E2E do Precifica, do ReciboJá e do site inalterados                                                      | Playwright             |

Testes escritos antes do código de cada parte, como nas specs anteriores.

## Segurança

OWASP Top 10:2025 aplicado em research §23. Pontos de atenção: texto do usuário e do
arquivo nunca como HTML; cor só `#RRGGBB`; arquivo JSON com tamanho antes de ler,
validação completa e construção campo a campo; imagem validada antes de decodificar;
nenhum dado em armazenamento do navegador, URL, console ou rede; CSP por página;
`pnpm audit`; registro de acesso sem IP.

## Hipótese comercial

Spec, "Hipótese comercial". Métrica: visitas por dia, `sudo bash visitas.sh orcapro`,
sem identificar visitantes; revisão pelo responsável após 30 e 90 dias no ar.

## ADRs planejados

- **ADR 0010** (proposto neste plano): arquitetura do OrçaPro, modelo único paginado,
  sem armazenamento do orçamento, arquivo JSON versionado, emenda à lista de unidades do
  ADR 0008, script de visitas parametrizado. Aceitação do responsável é a primeira
  tarefa; sem ela, a implementação não começa.

## Estratégia de implementação (etapas → tarefas)

1. **Fundação**: ADR 0010 aceito; app criado (configs, scripts, Turbo, CSP no build, E2E
   servindo `out/` na porta 4176); fontes copiadas com SHA-256; métricas geradas;
   `validation.md`.
2. **Domínio (testes primeiro)**: números e contas, datas, documentos, contato, texto,
   cor, montagem, paginação, arquivo, salvamento.
3. **US1–US4 (P1)**: seções, campos, itens, desconto e despesas, prévia paginada,
   documento HTML, PDF (jsPDF, limite de 20 s).
4. **US5–US6 (P1)**: layout de celular e barra fixa; privacidade, armazenamento e aviso
   de saída.
5. **US7–US10 (P2)**: salvar e abrir; personalização (logotipo, cor, assinaturas);
   impressão; novo orçamento.
6. **US11 (P3)**: tema.
7. **Páginas legais, SEO e marca**: textos (aprovação do responsável), metadados,
   logotipo do produto.
8. **Evidências de design**: teste `evidencias`, `componentes.md`, aprovação visual.
9. **Publicação**: `infra/`, workflow, Nginx, logrotate, `visitas.sh`, README;
   preparação do servidor, primeira publicação e rollback de verificação (responsável).
10. **Site**: entrada no registro depois da verificação em produção.
11. **Final**: documentação, verificação completa, cobertura da spec, DoD.

## Riscos

1. **Paginação idêntica** (maior risco): modelo único, métricas do jsPDF, teste de texto
   por página e teste de transbordamento da prévia; fazer cedo (etapa 2).
2. **Lighthouse ≥ 95**: mesma base do ReciboJá (191 KB) mais métricas e mais
   componentes; medir no fim da etapa 3 e registrar.
3. **Desempenho da prévia com 100 itens**: medir; `useDeferredValue` se preciso.
4. **Arquivo JSON**: formato é interface pública; versionar desde o início e manter
   fixtures da versão 1.
5. **Aviso de saída no celular**: limitação de navegador; aviso permanente na interface.
6. **Geração presa** (spec 006): limite de 20 s testado com fontes bloqueadas no E2E.
7. **Ordem da publicação**: `publicar.mjs` no servidor antes do merge com a unidade nova;
   troca do script de visitas comunicada no README.

## Complexity Tracking

Nenhuma violação da Constitution a justificar.
