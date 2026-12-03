# Research — 002 Precifica MVP

Pesquisa feita em 2026-12-02 com `npm view` (sem instalar nada), com a documentação
empacotada do Next.js 16.4.6 (tarball inspecionado no scratchpad da sessão, nada executado),
com a documentação do Turborepo instalada (`node_modules/turbo/docs`) e com a skill Google
**modern-web-guidance** (guias `forms`, `validate-input-after-interaction`,
`accessible-error-announcement`, `copy-button` e `respect-os-text-scale`, versão da skill
`2026_11_26-0b45137d`, consultada com telemetria desativada).

Regra de versão (ADR 0003): cada dependência é fixada na **versão estável mais recente
publicada há mais de 24 h no momento da instalação** (`minimumReleaseAge: 1440`). As
versões abaixo são as candidatas em 2026-12-02 e devem ser reconferidas na implementação.

## 1. Nível de arquitetura e modo de entrega

- **Decision**: Nível A (Micro App). Uma aplicação Next.js em `apps/precifica/web`, App
  Router, com **exportação estática** (`output: 'export'`): o build gera HTML, CSS e JS
  em `out/`, servidos por qualquer hospedagem estática. Uma única rota (`/`).
- **Rationale**: FR-018 e NFR-007/008/021 pedem cálculo local, sem backend e sem enviar
  valores. Sem servidor de aplicação não há onde os valores chegarem (exceto o próprio
  download da página), o que torna NFR-021 verificável por construção. A exportação
  estática é suportada oficialmente (`dist/docs/01-app/02-guides/static-exports.md`).
- **Alternatives considered**: Next.js com servidor Node (sem necessidade, e aumenta a
  superfície de ataque); Vite + React sem Next.js (fora do catálogo "Web" da
  Constitution); HTML/JS sem framework (menor, mas fora do padrão da fábrica e sem
  shadcn/ui).

## 2. Next.js e TypeScript 7

- **Decision**: `next` **16.4.6** (16.5.0 foi publicada há 3 h e é bloqueada pela
  `minimumReleaseAge`), `react` e `react-dom` **19.3.1**, `@types/react` **19.3.3**,
  `@types/react-dom` **19.3.0**, `@types/node` **24.19.4** (linha do Node 24, `.nvmrc`).
  TypeScript continua sendo o **7.0.2** da raiz.
- **Rationale**: o pacote `typescript@7` não expõe a API JavaScript clássica (só
  `./unstable/*`). O Next.js 16.4.6 roda por padrão o `tsc` do projeto no `next build`
  (`experimental.useTypeScriptCli`, ativo por padrão; `dist/lib/typescript/runTypeScriptCli.js`
  trata o bin ESM do TS 7). A documentação empacotada diz: "enables TypeScript 7 while
  its JavaScript API is unavailable". Exige `@types/react` e `@types/node`.
- **Risco**: o checker por CLI é marcado como _experimental_. Controle: a tarefa
  `typecheck` do pacote roda `tsc --noEmit` diretamente, independente do `next build`;
  se o `next build` falhar por causa do checker, a saída é registrada e decide-se em ADR
  (nunca `ignoreBuildErrors` silencioso).
- **Alternatives considered**: TypeScript 6 só no app (dois compiladores no monorepo,
  contra ADR 0003); `typescript.ignoreBuildErrors: true` (esconde erros do build);
  `@typescript/native-preview` (pré-lançamento).
- **Telemetria**: o Next.js coleta telemetria anônima. Opt-out documentado no README do
  app (`pnpm exec next telemetry disable` ou `NEXT_TELEMETRY_DISABLED=1`), como o
  Turborepo no ADR 0001.

## 3. Estilo e componentes

- **Decision**: Tailwind CSS **4.3.5** com `@tailwindcss/postcss` **4.3.5**. Componentes no
  padrão **shadcn/ui** (Button, Input, Label) **adaptados à mão** em
  `src/components/ui/`, usando os utilitários padrão do shadcn: `class-variance-authority`
  **0.7.1**, `clsx` **2.1.1** e `tailwind-merge` **3.7.2** (3.7.3 tem 21 h). Sem Radix: os
  três componentes usam `<button>`, `<input>` e `<label>` nativos.
- **Rationale**: a Constitution VI manda usar shadcn/ui como base de componentes, não
  como identidade. O shadcn copia o código-fonte para o projeto; o CLI (`npx shadcn`)
  baixaria o registro remoto e instalaria `radix-ui`, `lucide-react` e `tw-animate-css`,
  sem necessidade para três componentes. A adaptação manual mantém o padrão
  (`cn()`, variantes com `cva`) com 3 dependências pequenas e sem build scripts.
- **Alternatives considered**: CLI do shadcn (dependências e rede a mais); componentes
  sem shadcn (contra a Constitution VI); CSS Modules sem Tailwind (fora do catálogo).

## 4. Validação e estado do formulário

- **Decision**: `zod` **4.6.7**, importado de `zod/mini` (API funcional, menor no
  bundle). Estado com `useReducer`; **sem React Hook Form**.
- **Rationale**: a spec exige Zod para validar os dados. O formulário tem 6 campos, sem
  envio, e o resultado é uma função pura de todos os campos a cada mudança: o estado
  útil é "texto digitado por campo" + "campo já pode mostrar erro". `useReducer` cobre
  isso; a Constitution põe `useState/useReducer` como primeira escolha e React Hook
  Form só "quando estado/validação do formulário justificar". `zod/mini` reduz o JS
  entregue (NFR-011).
- **Alternatives considered**: React Hook Form + resolver (dependência a mais, modelo
  de "submit" que não existe aqui); validação manual sem Zod (contra a spec); `zod`
  clássico (mais pesado; aceitável se `zod/mini` não cobrir as mensagens, decidir na
  implementação).

## 5. Precisão monetária e arredondamento (FR-007 a FR-010, FR-021)

- **Decision**: aritmética inteira exata com `BigInt`:
  - dinheiro em **centavos**; percentuais em **centésimos de ponto percentual**
    (`30,00%` = 3000; faixa 0–9999);
  - `P = ceil(C × 10000 / (10000 − (M + T)))`, divisão inteira com teto: só arredonda para
    cima se houver resto (Cenários 1 e 4 dão exatamente 125,00);
  - `Taxas = round_half_up(P × T / 10000)`;
  - `Lucro = P − C − Taxas` (composição soma exatamente P; FR-009);
  - `Margem efetiva = round_half_up(Lucro × 10000 / P)` em centésimos de ponto
    percentual, exibida com 2 casas.
- **Rationale**: sem ponto flutuante não há erro de representação (por exemplo, 0,1 + 0,2)
  nem divergência entre motores. O único arredondamento do preço é o teto exigido pela
  RN-009; as taxas usam meio para cima (16,667 → 16,67, como no Cenário 2). Prova: o
  lucro nunca fica negativo, porque `P − C − P×T ≥ 0` e o arredondamento das taxas
  desloca no máximo meio centavo.
- **Conferência**: os 5 cenários com valores (1, 2, 3, 4 e 8) foram recalculados com
  aritmética decimal exata e batem com a tabela da spec (preço, taxas, lucro e margem
  efetiva). Os testes da implementação repetem essa conferência.
- **Alternatives considered**: `number` com `Math.ceil` (erro de representação: 100 /
  0,8 pode dar 125,00000000000001 e virar 125,01); biblioteca decimal (dependência sem
  necessidade); arredondar as taxas para cima (subestima o lucro em até 1 centavo sem
  ganho de clareza).

## 6. Entrada numérica (RN-015, FR-024) e limites (FR-022)

- **Decision**:
  - campos `type="text"` com `inputmode="decimal"`, `autocomplete="off"`, sem `maxlength`
    e sem máscara; o texto digitado nunca é reescrito;
  - interpretação após remover espaços nas pontas: vazio; negativo (`-` inicial); mais de
    um separador (`.` ou `,`); não numérico; mais de 2 casas; fora do limite; válido;
  - `1,` e `,5` são inválidos ("incompleto"), sem conversão silenciosa;
  - limites: cada custo ≤ **R$ 1.000.000,00**; margem e taxas < 100% (0,00–99,99); preço
    sugerido ≤ **R$ 100.000.000,00** (acima disso, mensagem e nenhum preço); texto com
    mais de 20 caracteres é inválido.
- **Rationale**: `type="number"` rejeita vírgula conforme o idioma, aceita `e`, mostra
  setas e não deixa ler o texto digitado (guia `forms`: preferir `type="text"` +
  `inputmode`). Os limites cobrem com folga produtos de pequenos negócios e mantêm os
  valores muito longe de qualquer limite numérico (`BigInt` não estoura, mas o limite
  evita resultados sem sentido como bilhões de reais quando M + T = 99,99%).
- **Alternatives considered**: `type="number"` (problemas acima); máscara monetária
  (rejeitada na clarificação Q1); limites maiores (sem caso de uso real).

## 7. Validação, mensagens e anúncios (FR-014, FR-026, NFR-013/016/017)

Fonte: modern-web-guidance (`validate-input-after-interaction`,
`accessible-error-announcement`, `forms`).

- **Decision**:
  - cada campo tem estado "pode mostrar erro", ligado ao sair do campo (`blur`) ou após
    **1.000 ms** sem digitação; a mensagem some na primeira digitação que torna o valor
    válido;
  - `aria-invalid="false"` até o erro aparecer; a mensagem entra no `aria-describedby`
    **só enquanto visível**, depois da dica do campo; dicas ficam **acima** do campo;
  - mensagens com ícone de texto alternativo "Erro" e redação que diz como corrigir; erro
    nunca só por cor (borda + ícone + texto);
  - **um único** `aria-live="polite"` para erros de campo, preenchido 500 ms depois do
    `blur` (não fala por cima do próximo campo);
  - a área de resultado tem um `role="status"` próprio que anuncia só o preço sugerido (ou
    o motivo de não haver preço), atualizado após **1.000 ms** sem mudança e somente se o
    texto mudou; a parte visual atualiza imediatamente.
- **Rationale**: cumpre a clarificação de validação (FR-014, FR-026) e evita anúncios a
  cada tecla (NFR-017). O guia recomenda `:user-invalid`, mas ele não conhece a "pausa
  curta" nem as regras de negócio (M + T < 100%); por isso o estado vem do React, seguindo
  as mesmas regras de ARIA do guia.
- **Alternatives considered**: `aria-live` em cada mensagem (anúncio não confiável, segundo
  o guia); anunciar todo o resultado a cada mudança (excesso de anúncios).

## 8. Copiar resultado (FR-012, FR-023, NFR-026)

Fonte: modern-web-guidance (`copy-button`).

- **Decision**: `navigator.clipboard.writeText` (Baseline amplamente disponível desde
  2020). Botão `type="button"` com texto visível "Copiar resultado", nunca desabilitado
  durante o feedback; confirmação em um `role="status"` fora do botão ("Resultado
  copiado." / "Não foi possível copiar."), limpo após 4 s, com ` ` quando a mensagem
  se repete (VoiceOver). Na falha, aparece um `<textarea readonly>` com o mesmo texto,
  selecionado e com foco, e a instrução "Copie o texto abaixo". Sem `execCommand`.
- **Rationale**: o guia indica Async Clipboard + feedback visível e anunciado no mesmo
  elemento; `execCommand('copy')` é obsoleto e só se justifica fora do nosso controle de
  protocolo (a publicação será em HTTPS). O `<textarea>` cumpre a "alternativa acessível"
  da US5.
- **Alternatives considered**: Invoker Commands (`command`/`commandfor`): Baseline só desde
  2025-12, sem ganho em React; `execCommand` (obsoleto).

## 9. Layout, tipografia e identidade (FR-016, FR-017, NFR-012/015)

Fonte: modern-web-guidance (`forms`, `respect-os-text-scale`).

- **Decision**:
  - coluna única mobile-first; em telas largas, duas colunas (dados | resultado) com
    `grid` e `minmax(min(100%, 20rem), 1fr)`, sem breakpoints em px fixos;
  - fonte do sistema (`system-ui, sans-serif`), sem fonte web: 0 downloads e 0 terceiros
    (NFR-039);
  - `<html lang="pt-BR">`, `<meta name="viewport" content="width=device-width">`,
    `<meta name="text-scale" content="scale">` (escala de texto do sistema; sem suporte,
    degrada sem prejuízo), tamanhos em `rem`, sem definir `font-size` na raiz;
  - campos com `font-size: max(1rem, 1em)` e altura mínima de 48 px; foco visível em todos
    os controles;
  - favicon em SVG (`src/app/icon.svg`); `metadata` com título e descrição.
- **Contraste da paleta proposta** (WCAG, calculado):

  | Par                                 | Razão       | Uso permitido                                                        |
  | ----------------------------------- | ----------- | -------------------------------------------------------------------- |
  | `#111827` sobre `#FFFFFF`/`#ECFDF5` | 17,7 / 16,8 | texto principal                                                      |
  | `#064E3B` sobre `#FFFFFF`/`#ECFDF5` | 9,7 / 9,2   | títulos, preço em destaque, texto                                    |
  | branco sobre `#064E3B`              | 9,7         | botão principal                                                      |
  | `#059669` sobre branco              | 3,77        | **só** elementos não textuais (bordas, barra, foco) ou texto ≥ 24 px |
  | branco sobre `#047857`              | 5,48        | alternativa para botão (ajuste da paleta)                            |
  | `#B91C1C` sobre branco              | 6,47        | mensagens de erro                                                    |
  | `#6B7280` sobre branco              | 4,83        | bordas de campo e texto secundário                                   |

  O verde de destaque `#059669` **não** atinge 4,5:1 para texto normal; o plano o restringe
  a usos não textuais (3:1) e usa `#064E3B`/`#047857` para texto e botões.

- **Alternatives considered**: fonte web via `next/font/google` (baixa do Google no build e
  adiciona arquivos; sem ganho de legibilidade que justifique); breakpoints em px (o guia
  recomenda layouts que respondam ao tamanho do texto).

## 10. Testes (NFR-031, SC-003/004/007/008/009/012/016)

- **Decision**:
  - **Vitest 5.1.2** (+ `vite` **8.4.0**, peer do Vitest; 8.4.1 tem 16 h) em ambiente Node
    para o domínio: parse, validação, cálculo, formatação e texto copiado. Cobre os 12
    cenários de cálculo, E1–E10 e os casos de borda;
  - **Playwright 1.65.2** (só Chromium, viewports de 320 px e de computador) +
    **@axe-core/playwright 4.14.1** para o fluxo principal no build estático: SC-002,
    004, 005, 006, 007, 008 (0 requisições após o carregamento), 009 (valores fora da URL
    e do armazenamento) e 016 (axe sem violações WCAG 2.x A/AA). Roda pela tarefa
    `test:e2e` do pacote, separada de `test` (exige build e navegador).
- **Rationale**: a Constitution VII pede testes proporcionais ao risco, cobrindo regras
  críticas e o fluxo principal, e cita Playwright para E2E web. Os critérios de rede,
  armazenamento, 320 px e acessibilidade só são verificáveis num navegador real. Só
  Chromium mantém o custo baixo; WebKit/Safari fica para verificação manual registrada.
- **Alternatives considered**: Testing Library + jsdom (não verifica rede, layout nem
  contraste reais); só verificação manual (sem evidência repetível); três navegadores no
  Playwright (custo de download sem necessidade agora).
- **Observação**: `pnpm exec playwright install chromium` baixa o navegador do CDN do
  Playwright (rede no desenvolvimento, não no app).

## 11. Lint

- **Decision**: `eslint.config.mjs` do app = `@nativcode/eslint-config/base` +
  `eslint-plugin-react-hooks` **7.1.1** (suporta ESLint 10). O parser Babel com
  `@babel/preset-typescript` já lê `.tsx` (o preset ativa JSX por extensão); **não** é
  preciso `@babel/preset-react`. Sem `@next/eslint-plugin-next` (regras voltadas a recursos
  que esta página não usa: links entre páginas, fontes do Google, imagens).
- **Rationale**: regras de hooks pegam bugs reais de efeitos e dependências; a config fica
  no app, não em preset compartilhado, até um segundo produto precisar (Constitution III,
  FR-016 da spec 001).
- **Alternatives considered**: preset `next` compartilhado (sem segundo consumidor);
  `@next/eslint-plugin-next` (pouco valor para uma página estática).

## 12. Build scripts de dependências (`strictDepBuilds`)

- **Fato**: `next` tem `sharp` como dependência opcional, e `sharp@0.34.5` tem script
  `install` (`node install/check.js || npm run build`). Com `strictDepBuilds: true`, o
  `pnpm install` falha enquanto o script não for liberado ou negado explicitamente.
- **Decision**: **negar** o build do `sharp` (a exportação estática usa imagens sem
  otimização: `images.unoptimized: true`; o app não tem imagens rasterizadas) via
  configuração de build scripts do pnpm 11 em `pnpm-workspace.yaml`, registrada no
  **ADR 0006**. Qualquer outro pacote que exija build script na instalação recebe a mesma
  análise (negar se o app funciona sem ele; liberar só com justificativa) no mesmo ADR.
  A chave exata é conferida na documentação do pnpm 11 na implementação.
- **Consequência**: é a primeira mudança em arquivo da raiz exigida por um produto; ela
  altera a política de supply chain da fábrica, por isso vai para ADR (ADR 0003, "exceções
  … registradas num ADR").
- **Revisão na implementação (2026-12-03)**: a premissa não se confirmou. O `next@16.4.6`
  declara `sharp` `^0.35.5`, resolvido para `sharp@0.35.6`, e a linha 0.35 **não tem**
  script `install`/`preinstall`/`postinstall`. A instalação completa terminou com código 0
  sob `strictDepBuilds: true`, sem pedido de build script. **Decisão do responsável**:
  descartar o ADR 0006 e não alterar `pnpm-workspace.yaml`. Para casos futuros, a chave do
  pnpm 11 é `allowBuilds` (mapa pacote → `true`/`false`), e usá-la exige ADR. Evidência em
  validation.md (T003/T004).

## 13. Segurança (Constitution V)

- **Referência adotada**: **OWASP Top 10:2025** (web). API Security e MASVS não se aplicam
  (sem API, sem app nativo). ASVS 5.0.0 como referência de verificação, sem declaração de
  conformidade.
- **Riscos e controles**:

  | Risco (OWASP 2025)                      | Controle                                                                                                  |
  | --------------------------------------- | --------------------------------------------------------------------------------------------------------- |
  | A03 Supply chain                        | Versões exatas, `minimumReleaseAge`, `trustPolicy`, `pnpm audit`, `strictDepBuilds` sem `allowBuilds`     |
  | A05 Injeção (XSS)                       | Só texto via React (escapado); sem `dangerouslySetInnerHTML`; texto copiado montado de valores formatados |
  | A02 Configuração insegura               | Sem servidor; cabeçalhos (CSP, HSTS etc.) ficam para a spec de publicação, registrados como pendência     |
  | A01/A07 Controle de acesso/autenticação | Não se aplicam: sem contas, sem dados de terceiros                                                        |
  | Privacidade (LGPD)                      | Nenhum dado pessoal; valores não saem do dispositivo nem são armazenados (NFR-020 a NFR-022)              |
  | A06 Design inseguro                     | Validação antes do cálculo; limites (FR-022); resultado só com entradas válidas (FR-020)                  |

- **Validação só no cliente** (Constitution V): não há servidor que receba os valores; o
  cálculo afeta apenas a própria pessoa. A fronteira de validação é o dispositivo. Se
  surgir qualquer componente de servidor, esta decisão é revista. Registrado no ADR 0005.
- **CSP**: a exportação estática do Next.js usa scripts inline de inicialização; uma CSP
  estrita exige hashes ou nonce. Definida na spec de publicação (hospedagem), não aqui.

## 14. Integração ao monorepo

- **Decision**: pacote `@nativcode/precifica-web` em `apps/precifica/web`, sem dependência
  de outros produtos; depende de `@nativcode/eslint-config` e
  `@nativcode/typescript-config` (`workspace:*`). `turbo.json` do pacote com
  `extends: ["//"]`, `outputs` do build = `$TURBO_EXTENDS$`, `.next/**`, `!.next/cache/**`,
  `out/**`, e a tarefa nova `test:e2e` (`dependsOn: ["build"]`, `cache: false`), permitida
  pelas configurações de pacote do Turborepo 2.11.13
  (`docs/reference/package-configurations.mdx`).
- **Raiz**: só `pnpm-lock.yaml` e `.gitignore` mudam (a mudança em `pnpm-workspace.yaml`
  foi descartada, §12). O README ("Adicionar um produto exige apenas criar os diretórios
  dele") continua correto e não precisa de ressalva.
