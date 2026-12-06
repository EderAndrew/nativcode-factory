# Implementation Plan: ReciboJá MVP

**Branch**: `006-reciboja-mvp` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/006-reciboja-mvp/spec.md`

## Summary

Gerador de recibos de pagamento em uma página: emitente, pagador e dados do pagamento
geram, ao vivo, a prévia de um recibo A4, que pode ser baixado em PDF ou impresso, sem
cadastro e sem que nenhum dado saia do dispositivo. Abordagem: **Next.js com exportação
estática** em `apps/reciboja/web` (nível A, como o Precifica), regras em funções puras
(centavos em `bigint`, extenso, CPF/CNPJ inclusive alfanumérico, datas locais), **um
modelo do recibo** renderizado em HTML/CSS para prévia e impressão e desenhado em PDF
com **jsPDF** carregado sob demanda e fonte **Inter** embutida. Logotipo validado pela
assinatura e reencodado no dispositivo. Publicação como quarta unidade da spec 005,
métrica de visitas por um registro de acesso do Nginx sem IP, e entrada no site
institucional depois de verificado em produção. Interface guiada pelo
**modern-web-guidance** (formulários, validação após interação, `<dialog>`, tema com
`light-dark()`, documento sempre claro). Detalhes e alternativas em
[research.md](research.md); decisões propostas no
[ADR 0009](../../docs/adr/0009-reciboja-architecture.md).

## Technical Context

**Language/Version**: TypeScript 7.0.2 (raiz), Node.js 24 (`.nvmrc`).

**Primary Dependencies** (conferidas em 2026-12-05; regra das 24 h reconferida na
instalação):

| Pacote                                                                                       | Versão                  | Tipo | Justificativa                                                  |
| -------------------------------------------------------------------------------------------- | ----------------------- | ---- | -------------------------------------------------------------- |
| `next`                                                                                       | 16.4.6                  | prod | Mesma base e exportação estática do Precifica                  |
| `react`, `react-dom`                                                                         | 19.3.1                  | prod | Exigidos pelo Next.js                                          |
| `jspdf`                                                                                      | 4.2.1                   | prod | PDF no navegador com fonte embutida e texto real (research §2) |
| `class-variance-authority`, `clsx`, `tailwind-merge`                                         | 0.7.1, 2.1.1, 3.7.3     | prod | Componentes no padrão shadcn/ui (como o Precifica)             |
| `tailwindcss`, `@tailwindcss/postcss`                                                        | 4.3.5                   | dev  | Estilo do catálogo                                             |
| `@types/react`, `@types/react-dom`, `@types/node`                                            | 19.3.3, 19.3.0, 24.19.4 | dev  | Tipos                                                          |
| `vitest`, `vite`                                                                             | 5.1.2, 8.4.1            | dev  | Testes do domínio e do PDF                                     |
| `pdfjs-dist`                                                                                 | 6.5.438                 | dev  | Extrair o texto do PDF nos testes (SC-007)                     |
| `@playwright/test`, `@axe-core/playwright`                                                   | 1.65.2, 4.14.1          | dev  | E2E e acessibilidade                                           |
| `eslint`, `eslint-plugin-react-hooks`                                                        | 10.16.0, 7.1.1          | dev  | Lint                                                           |
| `@nativcode/eslint-config`, `@nativcode/typescript-config`, `@nativcode/shared-csp-estatica` | `workspace:*`           | dev  | Configs e CSP por página                                       |

Não adotados (research): Zod, React Hook Form, `lucide-react`, Radix, `pdf-lib`,
`pdfmake`, `@react-pdf/renderer`, bibliotecas de extenso, de datas ou de CPF/CNPJ.
`pnpm-workspace.yaml` ganha `ignoredOptionalDependencies` para as opcionais do jsPDF.

**Storage**: nenhum no servidor; no navegador, só `reciboja-tema` (NFR-017).

**Testing**: Vitest (domínio; PDF com texto extraído por `pdfjs-dist`), Playwright + axe
(Chromium, 320 px e 1280 px, sobre o build estático, porta 4175), `node:test` em
`infra/`. Manuais: VoiceOver, Safari, Firefox, Android, iOS, Lighthouse, usabilidade.

**Target Platform**: navegadores modernos (Baseline amplamente disponível; fallbacks do
guia para `light-dark()`), celular e computador; HTTPS.

**Project Type**: aplicação web de página única, nível A, mais duas páginas legais.

**Performance Goals**: prévia ≤ 100 ms por alteração; JS inicial ≤ 200 KB gzip (jsPDF e
fontes do PDF fora, sob demanda); PDF ≤ 3 s em celular de referência; Lighthouse ≥ 95;
LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1.

**Constraints**: 0 requisições com dados do recibo; 0 recursos de terceiros; nada
persistido além do tema; recibo sempre em 1 página A4; 320 px sem rolagem horizontal;
WCAG 2.2 AA; CSP sem `unsafe-*` para scripts e sem mudar a política compartilhada.

**Scale/Scope**: 3 rotas, 13 campos, ~15 componentes, módulo de domínio com ~12
funções; 1 unidade nova na publicação; 1 entrada no site.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio / regra                        | Situação        | Evidência no plano                                                                                                     |
| ---------------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------- |
| I. Simplicidade (3 etapas, sem extras)   | ✅              | Uma página: preencher → conferir → baixar/imprimir; sem cadastro, menu ou histórico                                    |
| II. Independência (INEGOCIÁVEL)          | ✅              | App próprio; identidade Indigo & Slate; publicação e rollback próprios; regras do Precifica reescritas, sem import     |
| III. Engenharia pragmática               | ✅              | Funções puras, `useReducer`, sem libs de formulário, validação, ícones ou datas                                        |
| IV. Spec-driven                          | ✅              | Spec com 3 clarificações; plano; tarefas e análise a seguir                                                            |
| V. Segurança e privacidade (INEGOCIÁVEL) | ✅ com registro | OWASP Top 10:2025 e ASVS 5.0.0 (research §15); dados só no dispositivo; validação só no cliente justificada (ADR 0009) |
| VI. Design centrado no usuário           | ✅              | modern-web-guidance consultado; shadcn/ui como base; mobile-first; WCAG 2.2 AA                                         |
| VII. Qualidade verificável               | ✅              | Vitest, PDF extraído, Playwright + axe, `node:test` em `infra/`; lint, typecheck, testes, build                        |
| VII. CI identifica produtos afetados     | ✅              | `precisa-publicar.mjs` com a unidade `reciboja` (spec 005)                                                             |
| VII. Rollback                            | ✅              | Mesmos mecanismos da spec 005 para a nova unidade                                                                      |
| VIII. Experimentação comercial           | ✅              | Hipótese na spec; métrica de visitas por dia sem IP (clarificação, research §17)                                       |
| Stack: catálogo e necessidade atual      | ✅              | Só o catálogo + jsPDF (necessidade direta: PDF no cliente), com justificativa e alternativas                           |
| Monorepo: fronteiras e diretórios        | ✅              | `apps/reciboja/web`; sem `packages/shared` novo (nenhum segundo consumidor real)                                       |
| ADRs                                     | ⏳ aceitação    | ADR 0009 proposto (arquitetura, PDF, métrica, emenda de unidades ao 0008); implementação só após aceito                |
| DoD                                      | ✅ planejado    | Publicação, rollback, smoke e métrica na fase de produção; textos legais aprovados pelo responsável                    |

**Resultado do gate (antes da Fase 0)**: aprovado, condicionado à aceitação do ADR 0009
(primeira tarefa). Nenhuma violação sem justificativa.

**Reavaliação após a Fase 1**: aprovado. O design não trouxe servidor, persistência nem
mudança na CSP compartilhada (logotipo como `data:` URL). Mudanças fora do app,
todas previstas pela spec: `infra/` e workflow (FR-091, FR-093, FR-095),
`pnpm-workspace.yaml` (`ignoredOptionalDependencies`), registro de produtos e ícone do
site (FR-094). Ajuste na spec: CNPJ alfanumérico (research §7).

## Project Structure

### Documentation (this feature)

```text
specs/006-reciboja-mvp/
├── spec.md
├── plan.md              # este arquivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   ├── ui.md            # página, campos, mensagens, estados, layout, SEO
│   ├── documento.md     # blocos e medidas do recibo (prévia, impressão, PDF)
│   ├── dominio.md       # funções puras e garantias
│   └── publicacao.md    # unidade reciboja, smoke, Nginx, registros, servidor
├── checklists/requirements.md
├── tasks.md             # /speckit-tasks
└── validation.md        # implementação
```

### Source Code (repository root)

```text
apps/reciboja/web/                      # @nativcode/reciboja-web (novo)
├── package.json  next.config.ts  tsconfig.json  eslint.config.mjs  turbo.json
├── vitest.config.ts  playwright.config.ts  postcss.config.mjs  README.md
├── public/fontes/                      # Inter-Regular.ttf, Inter-SemiBold.ttf (subconjunto), OFL.txt
├── src/app/
│   ├── layout.tsx  page.tsx  not-found.tsx  globals.css
│   ├── fonts/InterVariable.woff2       # página (OFL)
│   ├── privacidade/page.tsx  termos/page.tsx
│   ├── robots.ts  sitemap.ts  icon.svg  apple-icon.png  opengraph-image.png
├── src/components/
│   ├── gerador.tsx                     # estado (useReducer) e composição
│   ├── formulario/                     # blocos 01–03, campos, logotipo
│   ├── previa/                         # documento HTML + selo de exemplo
│   ├── acoes.tsx  confirmar-limpeza.tsx  theme-toggle.tsx  theme-script.ts  icones.tsx
│   └── ui/                             # Button, Input, Label, Select, Textarea (shadcn/ui, sem Radix)
├── src/domain/                         # valor, extenso, documento, texto, data, imagem, recibo, layout (+ .test.ts)
├── src/lib/                            # logotipo (decodificar/reencode), pdf (jsPDF sob demanda), baixar
└── e2e/                                # fluxo, logotipo, impressão, limpeza, tema, privacidade, csp, a11y, serve-static.mjs

infra/                                  # alterado
├── ci/precisa-publicar.mjs  empacotar.mjs  smoke.mjs  (+ testes)   # unidade reciboja; UA do smoke
├── servidor/publicar.mjs (+ teste)                                 # unidade reciboja
├── servidor/visitas-reciboja.sh  logrotate-reciboja  (+ teste)     # novos
├── nginx/reciboja.nativcode.com.br.conf                            # novo
└── README.md                                                       # seção do ReciboJá
.github/workflows/principal.yml                                     # E2E, pacote, job publicar-reciboja, dispatch
pnpm-workspace.yaml                                                 # ignoredOptionalDependencies
apps/site/web/src/content/produtos.ts (+ ícone e testes)            # entrada do ReciboJá (último passo)
docs/adr/0009-reciboja-architecture.md  docs/adr/README.md          # ADR proposto
README.md  CLAUDE.md                                                # estrutura e comandos
```

**Structure Decision**: um app novo em `apps/reciboja/web`, sem pacote compartilhado:
as regras parecidas com as do Precifica (valor em centavos) são reescritas, porque só há
um consumidor de cada versão e as regras divergem (milhar aceito no ReciboJá). O
`csp-estatica` é reutilizado como já é (`--form-action none`).

## Identidade visual

Tokens da spec com `light-dark()` (fallback do guia para navegadores sem suporte),
Inter, ícones Lucide em SVG inline, raio 8–12 px, bordas `Border`, sombras mínimas.
Primário `#4F46E5` só em ações principais, numeração dos blocos e foco; o documento em
`color-scheme: only light`. Contraste verificado nos dois temas antes da implementação
dos componentes (NFR-009); ajustes registrados. A referência visual é seguida com as
diferenças decididas na spec (conflito 1).

## Estratégia de testes

| Camada         | O quê                                                                                         | Ferramenta             |
| -------------- | --------------------------------------------------------------------------------------------- | ---------------------- |
| Domínio        | valor, extenso, CPF/CNPJ, texto, datas, imagem, montagem, layout (contracts/dominio.md)       | Vitest                 |
| PDF            | 1 página A4, texto e acentos, sem exemplo, nome do arquivo, metadados sem dados pessoais      | Vitest + `pdfjs-dist`  |
| Fluxo          | US1–US10 nos dois tamanhos de tela                                                            | Playwright             |
| Privacidade    | todas as requisições do fluxo sem dados; armazenamento só com o tema; recarregar não recupera | Playwright             |
| Segurança web  | CSP sem violações; texto com `<script>` aparece literal; arquivos maliciosos recusados        | Playwright + fixtures  |
| Acessibilidade | axe nos estados principais (inicial, erros, logotipo, diálogo, tema escuro)                   | `@axe-core/playwright` |
| Publicação     | unidade `reciboja` nos testes de `infra/`; log sem IP; script só leitura                      | `node:test`            |
| Regressão      | E2E do Precifica e do site inalterados                                                        | Playwright             |

Testes escritos antes do código de cada parte, como nas specs anteriores.

## Segurança

OWASP Top 10:2025 aplicado em research §15. Pontos de atenção: texto do usuário nunca
como HTML; arquivo validado antes de decodificar; nenhum dado em `localStorage`, URL,
console ou rede; CSP por página; dependências com auditoria e regra das 24 h; registro de
acesso sem IP.

## Hipótese comercial

Spec, "Hipótese comercial". Métrica: visitas por dia, pelo script
`visitas-reciboja.sh`, sem identificar visitantes; revisão pelo responsável após 30 e 90
dias no ar.

## ADRs planejados

- **ADR 0009** (proposto neste plano): arquitetura do ReciboJá, PDF no cliente, métrica
  sem IP, emenda à lista de unidades do ADR 0008. Aceitação do responsável é a primeira
  tarefa; sem ela, a implementação não começa.

## Estratégia de implementação (etapas → tarefas)

1. **Fundação**: ADR 0009 aceito; app criado (configs, scripts, Turbo, CSP no build,
   E2E servindo `out/` na porta 4175); `validation.md`.
2. **Domínio (testes primeiro)**: valor, extenso, documento, texto, data, montagem.
3. **US1–US4 (P1)**: formulário, prévia, documento HTML, PDF (jsPDF, fontes, layout).
4. **US5–US6 (P1)**: layout de celular; testes de privacidade.
5. **US7–US9 (P2)**: logotipo, impressão, limpeza.
6. **US10 (P3)**: tema.
7. **Páginas legais, SEO e institucional**: textos (aprovação do responsável), metadados.
8. **Publicação**: `infra/`, workflow, Nginx, logrotate, script de visitas, README;
   preparação do servidor e primeira publicação (responsável).
9. **Site**: entrada no registro depois da verificação em produção.
10. **Final**: documentação, verificação completa, cobertura da spec, DoD.

## Riscos

1. **Lighthouse ≥ 95 com Next + React** (~175 KB de base): jsPDF fora do carregamento,
   sem Zod; medir cedo (fim da etapa 3) e registrar.
2. **Prévia × PDF**: dois renderizadores; mitigado pelo modelo único e pela comparação de
   texto.
3. **Uma página A4**: limites podem precisar baixar; teste com todos no máximo.
4. **jsPDF e fontes**: tamanho do chunk; subconjunto de fonte; conferir build sem as
   opcionais.
5. **Download/impressão no iOS**: comportamento do navegador; registrar como limitação.
6. **Ordem da publicação**: `publicar.mjs` no servidor antes do merge com a unidade nova.
7. **Registro do Nginx**: `map`/`log_format` no contexto `http` de um arquivo incluído em
   `sites-enabled`; `nginx -t` antes de recarregar e hash do `nginx -T` comparado.

## Complexity Tracking

Nenhuma violação da Constitution a justificar.
