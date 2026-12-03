# 0005 — Arquitetura do Precifica

- **Status**: Aceito (2026-12-03, aprovado pelo responsável pela NativCode)
- **Data**: 2026-12-03
- **Spec**: [002-precifica-mvp](../../specs/002-precifica-mvp/spec.md) (FR-007 a FR-026,
  NFR-007 a NFR-026); [plan.md](../../specs/002-precifica-mvp/plan.md) "ADRs planejados",
  item 1; [research.md](../../specs/002-precifica-mvp/research.md) §1 a §10

## Contexto

O Precifica é o primeiro produto da fábrica: uma calculadora de preço de venda a partir de
custos, margem e taxas. A spec exige cálculo local, nenhum valor transmitido a servidor ou
serviço (NFR-021), nada armazenado (NFR-022), 0 requisições depois do carregamento, valores
monetários exatos e WCAG 2.2 AA. A Constitution manda começar pelo menor nível de
arquitetura que resolve a dor, usar o catálogo de stack (Next.js, shadcn/ui, Tailwind, Zod)
só quando houver necessidade, e não confiar apenas em validação no cliente (V). O
TypeScript do monorepo é o 7.0.2 (ADR 0003), cuja API JavaScript clássica ainda não existe.

## Decisão

1. **Nível A (Micro App)**: uma aplicação Next.js 16.4.6 (App Router) em
   `apps/precifica/web`, com **exportação estática** (`output: "export"`). O build gera
   HTML, CSS e JS em `out/`, servidos por qualquer hospedagem estática. Uma rota (`/`).
   Sem servidor de aplicação, API, banco, autenticação nem recursos de terceiros (fontes,
   scripts, imagens, analytics).
2. **Sem persistência**: nada em `localStorage`, `sessionStorage`, cookies, IndexedDB ou
   URL; recarregar descarta os valores.
3. **Validação só no dispositivo**, como exceção justificada à Constitution V: não existe
   servidor que receba, processe ou guarde os valores, e o resultado só afeta a própria
   pessoa. A validação no dispositivo é a fronteira aplicável. **Reavaliar** esta decisão
   (com novo ADR) se surgir qualquer componente de servidor: API, persistência, conta,
   compartilhamento por link ou envio de dados.
4. **Aritmética inteira exata** com `bigint`: dinheiro em centavos, percentuais em
   centésimos de ponto percentual; preço com teto ao centavo; taxas e margem efetiva com
   arredondamento meio para cima; lucro = preço − custo − taxas. Formatação brasileira sem
   `Intl` e sem ponto flutuante.
5. **Componentes no padrão shadcn/ui adaptados à mão**, sem o CLI e sem Radix: Button,
   Input e Label sobre elementos nativos, com `class-variance-authority`, `clsx` e
   `tailwind-merge`; Tailwind CSS 4.3.5.
6. **Zod 4.6.7 (`zod/mini`) sem React Hook Form**: Zod interpreta os textos dos campos;
   o estado do formulário fica num `useReducer` (6 campos, sem envio).
7. **Testes**: Vitest 5.1.2 no domínio (ambiente Node) e Playwright 1.65.2 + axe-core
   4.14.1 no build estático, só Chromium, em 320 px e 1280 px. A tarefa `test:e2e` fica
   separada de `test` (exige build e navegador).
8. **TypeScript 7 com o checker por CLI do Next.js** (`experimental.useTypeScriptCli`,
   ativo por padrão), sem `ignoreBuildErrors`. A tarefa `typecheck` do pacote roda
   `tsc --noEmit` de forma independente do build.

## Alternativas

- **Next.js com servidor Node**: sem necessidade e com superfície de ataque maior.
- **Vite + React sem Next.js** ou **HTML/JS sem framework**: menores, mas fora do catálogo
  da Constitution e sem shadcn/ui.
- **`number` com `Math.ceil`**: erro de representação (por exemplo, 0,1 + 0,2) muda o
  centavo do preço.
- **CLI do shadcn**: baixa o registro remoto e instala `radix-ui`, `lucide-react` e
  `tw-animate-css`, desnecessários para três componentes.
- **React Hook Form + resolver**: dependência a mais para 6 campos sem envio.
- **TypeScript 6 só no app**: dois compiladores no monorepo, contra o ADR 0003.
  **`ignoreBuildErrors: true`**: esconde erros de tipo no build.
- **Testing Library + jsdom**: não verifica rede, layout, armazenamento nem contraste reais.

## Justificativa

A exportação estática torna a privacidade verificável por construção: sem servidor de
aplicação, não há para onde os valores irem além do download da página, e o E2E confirma 0
requisições depois do carregamento. Inteiros eliminam a classe de erros de arredondamento
que mais prejudicaria a confiança numa calculadora de preço. As escolhas de componentes e
validação usam o catálogo da Constitution com o mínimo de dependências (7 de produção).

## Consequências

- **Positivas**: hospedagem barata e simples; nenhum dado pessoal tratado; resultado
  determinístico, igual em Node e no navegador; testes cobrem os 12 cenários e o fluxo real.
- **Negativas**: o framework (Next.js + React) pesa mais que a página precisa. O JavaScript
  referenciado por `out/index.html` soma **204.146 bytes com gzip** (medido em 2026-12-03);
  sem o Zod, o restante já soma ~174 KB. A meta do plano foi revisada de 150 KB para 210 KB
  (decisão do responsável, 2026-12-03), com o LCP como critério de experiência: 2,0–2,1 s
  no Lighthouse em modo celular, com os arquivos comprimidos (meta ≤ 2,5 s).
- **Mais difícil**: qualquer recurso que precise de servidor (salvar, compartilhar,
  contas) exige um novo ADR e a reavaliação do item 3.

## Riscos

1. O checker por CLI do Next.js é experimental e pode quebrar com o TypeScript 7.
2. A validação só no dispositivo deixa de valer se um componente de servidor for
   acrescentado sem revisão.
3. Uma dependência nova poderia fazer requisições ou guardar dados sem ser percebida.
4. O tamanho do JavaScript pode piorar o LCP em celulares lentos.

## Controles

1. `typecheck` independente (`tsc --noEmit`); se o build falhar pelo checker, registrar e
   decidir em ADR, nunca `ignoreBuildErrors` silencioso.
2. Item 3 da decisão com gatilho explícito de reavaliação; `check-boundaries` e revisão de
   specs.
3. `e2e/privacidade.spec.ts`: 0 requisições após o carregamento, URL e armazenamento vazios;
   buscas do quickstart §5 por `fetch(`, `localStorage`, `document.cookie` etc.
4. Medir JS e LCP/CLS antes da publicação (plan.md, "Performance Goals").

## Forma de verificação

- `next.config.ts` com `output: "export"` e sem `ignoreBuildErrors`;
  `ls apps/precifica/web/out/index.html` encontra a página exportada.
- `pnpm exec turbo run lint typecheck test build test:e2e --filter=@nativcode/precifica-web`
  com código 0.
- **Checker por CLI do Next.js** (resultado real, 2026-12-03): `next build` com TypeScript
  7.0.2 da raiz terminou com código 0, com as linhas `Running TypeScript ...`,
  `Finished TypeScript in 1416ms ...` e `○ (Static) prerendered as static content`. O
  risco 1 não se materializou.
- `e2e/privacidade.spec.ts` (SC-008, SC-009) e `src/domain/*.test.ts` (Cenários 1–12,
  invariantes).
- `pnpm --filter @nativcode/precifica-web ls --depth 0` contra plan.md, "Dependências".

## Implicações de segurança

- **Privacidade**: nenhum valor sai do dispositivo nem é armazenado; não há dado pessoal.
- **Superfície de ataque**: só arquivos estáticos; nenhum endpoint. React escapa todo
  texto; não há `dangerouslySetInnerHTML`.
- **Supply chain**: 7 dependências de produção, versões exatas com mais de 24 h
  (ADR 0003); `pnpm audit --audit-level high` sem vulnerabilidades em 2026-12-03.
- **Telemetria**: o Next.js coleta telemetria anônima no desenvolvimento; opt-out
  documentado no README do app.
- **Pendente**: cabeçalhos de segurança (CSP, HSTS) ficam para a spec de publicação.

## Exceção à Constitution

- **Escopo**: Constitution V ("não confiar apenas em validação no cliente"), só para o
  Precifica enquanto ele não tiver componente de servidor.
- **Controle compensatório**: sem servidor de aplicação, nenhum dado recebido de outra
  pessoa; E2E de privacidade; gatilho de reavaliação do item 3.
- **Prazo**: até o primeiro componente de servidor do Precifica, quando um novo ADR
  substitui o item 3.
- **Aprovação**: responsável pela NativCode, 2026-12-03 (aceite deste ADR).

## Referências

- [Constitution](../../.specify/memory/constitution.md): I, V, VI, VII; "Stack tecnológica e
  arquitetura progressiva".
- [ADR 0003](0003-dependency-and-runtime-management.md): versões, TypeScript da raiz,
  `minimumReleaseAge`.
- Documentação empacotada do Next.js 16.4.6: `02-guides/static-exports.md`,
  `03-api-reference/05-config/01-next-config-js/useTypeScriptCli.md`.
- [validation.md](../../specs/002-precifica-mvp/validation.md): evidências de cada fase.
